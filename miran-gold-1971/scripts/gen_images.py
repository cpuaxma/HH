"""Generates the scene stills with the Gemini API image model, reusing one character/style reference.

  python3 scripts/gen_images.py --dry-run                 # prints prompts + cost estimate, calls nothing
  python3 scripts/gen_images.py ref                       # 1) the character reference sheet
  python3 scripts/gen_images.py s1 s2 ... [--takes 2]     # 2) scenes, each conditioned on assets/gen/ref.png
  python3 scripts/gen_images.py --promote s1=2 s4=1       # 3) after review, copy a take into public/scenes/

Every image is reviewed for stray text/numbers before promotion; the prompts forbid them.
Key: GEMINI_API_KEY. Model: IMAGE_MODEL (default gemini-3-pro-image-preview, 2K 9:16).
"""
import base64, json, os, pathlib, shutil, sys, time
import requests

ROOT = pathlib.Path(__file__).resolve().parent.parent
P = json.loads((ROOT / 'data/scene-prompts.json').read_text())
GEN = ROOT / 'assets/gen'; GEN.mkdir(parents=True, exist_ok=True)
MODEL = os.environ.get('IMAGE_MODEL', 'gemini-3-pro-image-preview')
PRICE = {'gemini-3-pro-image-preview': 0.134, 'gemini-2.5-flash-image': 0.039}.get(MODEL, 0.15)  # USD per image, est.
args = [a for a in sys.argv[1:] if not a.startswith('--')]
flags = {a.split('=')[0]: (a.split('=')[1] if '=' in a else True) for a in sys.argv[1:] if a.startswith('--')}
takes = int(flags.get('--takes', 1))

if '--promote' in flags:
    for a in args:
        sid, n = a.split('=')
        shutil.copyfile(GEN / f'{sid}-v{n}.png', ROOT / f'public/scenes/{sid}.png'); print('promoted', sid, 'take', n)
    m = json.loads((ROOT / 'data/media.json').read_text())
    if all((GEN / f'{s["id"]}-v1.png').exists() for s in P['scenes']) and '--final' in flags:
        m['art'] = 'generated'; (ROOT / 'data/media.json').write_text(json.dumps(m))
    raise SystemExit

chars = ' '.join(P['characters'].values())
def prompt_for(item):
    who = chars if ('INVESTOR' in item['prompt'] or 'BANKER' in item['prompt']) else ''
    lead = 'Use the attached character reference sheet for the exact look of both gentlemen and for the painting style. ' if item['id'] != 'ref' else ''
    return f"{lead}{P['style']} {who} Scene: {item['prompt']} {P['negative']}"

items = {'ref': P['reference'], **{s['id']: s for s in P['scenes']}}
todo = args or []
if '--dry-run' in flags or not todo:
    for k, it in items.items(): print(f'--- {k}\n{prompt_for(it)}\n')
    n = len(items) * max(takes, 1)
    print(f'Model {MODEL}: {len(items)} images x {takes} take(s) = {n} calls, about ${n * PRICE:.2f} (est. ${PRICE}/image); retries extra.')
    raise SystemExit

from keys import key
K = key('GEMINI_API_KEY')
for sid in todo:
    it = items[sid]
    parts = [{'text': prompt_for(it)}]
    if sid != 'ref':
        parts.append({'inline_data': {'mime_type': 'image/png', 'data': base64.b64encode((GEN / 'ref.png').read_bytes()).decode()}})
    cfg = {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '3:4' if sid == 'ref' else '9:16'}}
    if 'pro' in MODEL: cfg['imageConfig']['imageSize'] = '2K'
    for n in range(1, takes + 1):
        r = requests.post(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
                          headers={'x-goog-api-key': K, 'content-type': 'application/json'},
                          json={'contents': [{'parts': parts}], 'generationConfig': cfg}, timeout=300)
        if r.status_code != 200: raise SystemExit(f'{sid}: HTTP {r.status_code} {r.text[:400]}')
        imgs = [p['inlineData']['data'] for c in r.json().get('candidates', []) for p in c['content']['parts'] if 'inlineData' in p]
        if not imgs: raise SystemExit(f'{sid}: no image returned: {r.text[:400]}')
        v = 1 + len(list(GEN.glob(f'{sid}-v*.png')))
        out = GEN / ('ref.png' if sid == 'ref' else f'{sid}-v{v}.png')
        out.write_bytes(base64.b64decode(imgs[0])); print('wrote', out.relative_to(ROOT)); time.sleep(1)
