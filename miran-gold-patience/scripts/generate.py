#!/usr/bin/env python3
"""Generates the film's footage with Google's Gemini API (image model + Veo).

  1. refs    character reference sheets          -> public/refs/<name>.png
  2. frames  one locked 9:16 reference frame/shot -> public/frames/shot<N>.png
             (made from the reference sheets, so faces match from shot to shot)
  3. videos  image-to-video from each frame       -> public/plates/shot<N>.mp4
             and src/plates.json is updated to use them

DRY RUN BY DEFAULT: without --spend it calls nothing, only prints what it would
make and the estimated cost. With --spend it stops before a step would push the
total past --max-usd.

Key: GEMINI_API_KEY (or GOOGLE_API_KEY) from the environment or a .env file in
this folder or the repo root. Kling and Runway are not wired in: their API hosts
are not reachable from the build machine's network.

Usage:
  python3 scripts/generate.py all                     # dry run: plan + cost
  python3 scripts/generate.py refs --spend --max-usd 2
  python3 scripts/generate.py frames --spend --takes 2
  python3 scripts/generate.py videos --spend --shots 1,2 --max-usd 20
"""
import argparse
import base64
import json
import os
import sys
import time

import requests

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
API = 'https://generativelanguage.googleapis.com/v1beta'
PACK = json.load(open(os.path.join(ROOT, 'prompts', 'shots.json')))

# Model ids and list prices (USD). These are the values known at the time of writing:
# check https://ai.google.dev/gemini-api/docs/pricing before spending and edit here.
IMAGE_MODEL = os.environ.get('IMAGE_MODEL', 'gemini-2.5-flash-image')
VIDEO_MODEL = os.environ.get('VIDEO_MODEL', 'veo-3.1-generate-preview')  # or veo-3.1-fast-generate-preview
PRICE_IMAGE = float(os.environ.get('PRICE_IMAGE', '0.04'))             # per image
PRICE_VIDEO_S = float(os.environ.get('PRICE_VIDEO_S', '0.40'))         # per generated second (fast: ~0.15)
VEO_SECONDS = 8                                                        # Veo clip length requested
RESOLUTION = os.environ.get('VEO_RESOLUTION', '1080p')


def load_key():
    for k in ('GEMINI_API_KEY', 'GOOGLE_API_KEY'):
        if os.environ.get(k):
            return os.environ[k]
    for p in (os.path.join(ROOT, '.env'), os.path.join(ROOT, '..', '.env')):
        if os.path.exists(p):
            for line in open(p):
                line = line.strip()
                if '=' in line and not line.startswith('#'):
                    k, v = line.split('=', 1)
                    if k.strip() in ('GEMINI_API_KEY', 'GOOGLE_API_KEY'):
                        return v.strip().strip('"\'')
    return None


class Budget:
    def __init__(self, cap, spend):
        self.cap, self.spend, self.total = cap, spend, 0.0

    def charge(self, usd, what):
        if self.total + usd > self.cap:
            sys.exit(f'STOP: {what} would bring the total to ${self.total + usd:.2f}, over --max-usd ${self.cap:.2f}.')
        self.total += usd
        print(f'  {"spend" if self.spend else "would spend"} ${usd:.2f} on {what} (running total ${self.total:.2f})')


def b64file(path):
    return base64.b64encode(open(path, 'rb').read()).decode()


def gen_image(key, prompt, refs, out_path, aspect):
    parts = [{'text': prompt}]
    for r in refs:
        parts.append({'inline_data': {'mime_type': 'image/png', 'data': b64file(r)}})
    body = {'contents': [{'parts': parts}],
            'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': aspect}}}
    r = requests.post(f'{API}/models/{IMAGE_MODEL}:generateContent', json=body,
                      headers={'x-goog-api-key': key}, timeout=300)
    r.raise_for_status()
    for cand in r.json().get('candidates', []):
        for p in cand.get('content', {}).get('parts', []):
            data = p.get('inlineData') or p.get('inline_data')
            if data:
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                open(out_path, 'wb').write(base64.b64decode(data['data']))
                return out_path
    raise RuntimeError(f'No image returned: {r.text[:500]}')


def gen_video(key, prompt, frame_path, out_path):
    body = {
        'instances': [{'prompt': prompt, 'image': {'bytesBase64Encoded': b64file(frame_path), 'mimeType': 'image/png'}}],
        'parameters': {'aspectRatio': '9:16', 'durationSeconds': VEO_SECONDS, 'resolution': RESOLUTION,
                       'negativePrompt': PACK['negative'], 'personGeneration': 'allow_adult'},
    }
    r = requests.post(f'{API}/models/{VIDEO_MODEL}:predictLongRunning', json=body,
                      headers={'x-goog-api-key': key}, timeout=120)
    r.raise_for_status()
    op = r.json()['name']
    print(f'    operation {op}')
    while True:
        time.sleep(10)
        s = requests.get(f'{API}/{op}', headers={'x-goog-api-key': key}, timeout=60)
        s.raise_for_status()
        j = s.json()
        if j.get('done'):
            break
    if 'error' in j:
        raise RuntimeError(f'Veo error: {j["error"]}')
    samples = j['response']['generateVideoResponse']['generatedSamples']
    uri = samples[0]['video']['uri']
    v = requests.get(uri, headers={'x-goog-api-key': key}, timeout=300, allow_redirects=True)
    v.raise_for_status()
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    open(out_path, 'wb').write(v.content)
    return out_path


def shot_prompt(shot, kind):
    cast = []
    for c in shot['cast']:
        ch = PACK['characters'][c]
        era = ch.get('eras', {}).get(shot['era'])
        cast.append(f'{c.upper()}: {era}' if era else c.upper())
    look = f' Wardrobe and age for this era: {"; ".join(cast)}.' if cast else ''
    if kind == 'frame':
        same = ' Use the attached reference sheets: the same faces exactly.' if shot['cast'] else ''
        return f'{PACK["style"]} {shot["frame"]}{look}{same} A single still frame, 9:16. No text of any kind.'
    return f'{PACK["style"]} {shot["frame"]} ACTION: {shot["motion"]}{look} No text, numbers or logos anywhere.'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['refs', 'frames', 'videos', 'all'])
    ap.add_argument('--spend', action='store_true', help='actually call the paid APIs')
    ap.add_argument('--max-usd', type=float, default=0.0)
    ap.add_argument('--takes', type=int, default=1, help='variants per frame / video')
    ap.add_argument('--shots', default='', help='comma list, e.g. 1,3,7b (default: all non-optional)')
    a = ap.parse_args()

    key = load_key()
    if a.spend and not key:
        sys.exit('No GEMINI_API_KEY / GOOGLE_API_KEY found in the environment or a .env file.')
    budget = Budget(a.max_usd if a.spend else 1e9, a.spend)
    want = set(a.shots.split(',')) if a.shots else None
    shots = [s for s in PACK['shots'] if (want and str(s['id']) in want) or (not want and not s.get('optional'))]
    steps = ['refs', 'frames', 'videos'] if a.step == 'all' else [a.step]
    print(f'{"SPENDING" if a.spend else "DRY RUN"}: steps {steps}, shots {[s["id"] for s in shots]}, '
          f'{a.takes} take(s), image {IMAGE_MODEL}, video {VIDEO_MODEL} @ {RESOLUTION}')

    if 'refs' in steps:
        for name, ch in PACK['characters'].items():
            budget.charge(PRICE_IMAGE, f'reference sheet: {name}')
            if a.spend:
                gen_image(key, PACK['style'] + ' ' + ch['sheet'], [], os.path.join(ROOT, 'public', 'refs', f'{name}.png'), '16:9')
    if 'frames' in steps:
        for s in shots:
            refs = [os.path.join(ROOT, 'public', 'refs', f'{c}.png') for c in s['cast']]
            for t in range(a.takes):
                budget.charge(PRICE_IMAGE, f'reference frame shot {s["id"]} take {t + 1}')
                if a.spend:
                    missing = [r for r in refs if not os.path.exists(r)]
                    if missing:
                        sys.exit(f'Make the reference sheets first (missing {missing}).')
                    gen_image(key, shot_prompt(s, 'frame'), refs,
                              os.path.join(ROOT, 'public', 'frames', f'shot{s["id"]}_t{t + 1}.png'), '9:16')
    if 'videos' in steps:
        plates_path = os.path.join(ROOT, 'src', 'plates.json')
        plates = json.load(open(plates_path))
        for s in shots:
            frame = os.path.join(ROOT, 'public', 'frames', f'shot{s["id"]}.png')
            for t in range(a.takes):
                budget.charge(PRICE_VIDEO_S * VEO_SECONDS, f'{VEO_SECONDS}s video shot {s["id"]} take {t + 1}')
                if a.spend:
                    if not os.path.exists(frame):
                        sys.exit(f'Pick a reference frame first: copy the chosen take to {frame}.')
                    out = os.path.join(ROOT, 'public', 'plates', f'shot{s["id"]}_t{t + 1}.mp4')
                    gen_video(key, shot_prompt(s, 'video'), frame, out)
                    if t == 0 and str(s['id']) in plates:
                        plates[str(s['id'])]['file'] = f'plates/shot{s["id"]}_t1.mp4'
        if a.spend:
            json.dump(plates, open(plates_path, 'w'), indent=2)
    print(f'Total {"spent" if a.spend else "estimated"}: ${budget.total:.2f}')


if __name__ == '__main__':
    main()
