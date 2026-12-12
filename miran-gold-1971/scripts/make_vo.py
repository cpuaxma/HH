"""Arabic voiceover with ElevenLabs (eleven_multilingual_v2), one call per scene with character timestamps,
placed on the timeline and checked against each scene's slot. Then re-times the captions to the voice.

  python3 scripts/make_vo.py --dry-run           # text, character count, cost estimate; calls nothing
  python3 scripts/make_vo.py --list-voices       # your voices (free call), to pick a warm male storyteller
  python3 scripts/make_vo.py --voice VOICE_ID    # generate, place, write public/vo/vo.wav + data/vo/timing.json
Key: ELEVENLABS_API_KEY. Numbers are spelled out in Arabic in the "tts" field so they are read correctly;
"Miran Gold" stays in Latin script so it is said in English.
"""
import base64, io, json, pathlib, subprocess, sys, wave
import numpy as np, requests

ROOT = pathlib.Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / 'data/timeline.json').read_text())
flags = {a.split('=')[0]: (a.split('=')[1] if '=' in a else True) for a in sys.argv[1:] if a.startswith('--')}
args = [a for a in sys.argv[1:] if not a.startswith('--')]
SR, LEAD, GUARD = 48000, 0.22, 0.12
API = 'https://api.elevenlabs.io/v1'
scenes = TL['scenes']
total_chars = sum(len(s['tts']) for s in scenes)

if '--dry-run' in flags:
    for s in scenes: print(f"{s['id']} [{s['start']:.1f}-{s['end']:.1f}s] {len(s['tts']):3d} chars: {s['tts']}")
    print(f'\n{total_chars} characters per full take (multilingual v2: ~1 credit/char). Budget ~3 takes = ~{total_chars * 3} credits.')
    raise SystemExit

from keys import key
H = {'xi-api-key': key('ELEVENLABS_API_KEY')}
if '--list-voices' in flags:
    r = requests.get(f'{API}/voices', headers=H, timeout=60); r.raise_for_status()
    for v in r.json()['voices']:
        l = v.get('labels', {}); print(v['voice_id'], '|', v['name'], '|', l.get('gender'), l.get('age'), l.get('accent'), l.get('description') or l.get('use_case'))
    raise SystemExit

voice = flags.get('--voice')
if not voice: raise SystemExit('pass --voice VOICE_ID (see --list-voices)')
GAP = {'s1': 0.35, 's2': 0.3, 's3': 0.55, 's4': 0.4, 's5': 0.35, 's6': 0.45, 's7': 0.55}  # breath after each line
MAX_TEMPO, END_HOLD, DUR = 1.12, 1.6, min(TL['duration'], 39.5)

def decode(mp3, tempo=1.0):
    af = ['-af', f'atempo={tempo:.4f}'] if abs(tempo - 1) > 1e-3 else []
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', *af, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], input=mp3, capture_output=True, check=True).stdout
    return np.frombuffer(pcm, '<i2').astype(np.float32) / 32768

# 1) one take per line (cached in data/vo/sN.json; pass scene ids to redo only those)
takes = {}
for i, s in enumerate(scenes):
    cache = ROOT / f"data/vo/{s['id']}.json"
    if cache.exists() and s['id'] not in args:
        takes[s['id']] = json.loads(cache.read_text()); continue
    body = {'text': s['tts'], 'model_id': 'eleven_multilingual_v2',
            'voice_settings': {'stability': 0.5, 'similarity_boost': 0.8, 'style': 0.25, 'use_speaker_boost': True, 'speed': float(flags.get('--speed', 1.0))},
            'previous_text': scenes[i - 1]['tts'] if i else None, 'next_text': scenes[i + 1]['tts'] if i + 1 < len(scenes) else None}
    r = requests.post(f'{API}/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128', headers=H, json=body, timeout=180)
    if r.status_code != 200: raise SystemExit(f"{s['id']}: HTTP {r.status_code} {r.text[:300]}")
    takes[s['id']] = r.json(); cache.write_text(json.dumps(takes[s['id']])); print('voiced', s['id'])

# 2) speech span of each line, then the tempo needed to fit everything back to back in DUR
span = {}
for s in scenes:
    a = takes[s['id']]['alignment']; c, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
    idx = [k for k, ch in enumerate(c) if ch.strip()]
    span[s['id']] = (st[idx[0]], en[idx[-1]])
need = LEAD + sum(span[s['id']][1] - span[s['id']][0] for s in scenes) + sum(GAP.values()) + END_HOLD
tempo = max(1.0, need / DUR)
print(f'natural length {need:.2f}s for {DUR}s -> tempo {tempo:.3f}')
if tempo > MAX_TEMPO:
    raise SystemExit(f'VO needs {tempo:.2f}x to fit, above the {MAX_TEMPO}x limit. Trim the script (see deliverables/script.md) and re-run.')

# 3) place lines; each scene starts just before its line, ends where the next starts
track = np.zeros(int(DUR * SR), np.float32); timing, times, cur = {}, {}, LEAD
for i, s in enumerate(scenes):
    d = takes[s['id']]; a = d['alignment']; t0, t1 = (x / tempo for x in span[s['id']])
    offset = cur - t0
    audio = decode(base64.b64decode(d['audio_base64']), tempo)
    at = int(max(0, offset) * SR); skip = int(max(0, -offset) * SR); n = min(len(audio) - skip, len(track) - at)
    track[at:at + n] += audio[skip:skip + n]
    timing[s['id']] = {'offset': offset, 'chars': a['characters'], 'starts': [x / tempo for x in a['character_start_times_seconds']],
                       'ends': [x / tempo for x in a['character_end_times_seconds']]}
    times[s['id']] = {'start': 0.0 if i == 0 else round(cur - LEAD, 3)}
    if s['id'] == 's8':  # end card comes up just before "Miran Gold" is said
        m = ''.join(a['characters']).find('Miran')
        times['s8']['endcard'] = round(offset + a['character_start_times_seconds'][m] / tempo - 0.35, 3) if m >= 0 else round(cur + 1.4, 3)
    cur = offset + t1 + GAP.get(s['id'], 0)
for i, s in enumerate(scenes):
    times[s['id']]['end'] = times[scenes[i + 1]['id']]['start'] if i + 1 < len(scenes) else DUR
    print(f"{s['id']}: scene {times[s['id']]['start']:5.2f}-{times[s['id']]['end']:5.2f}s  (planned {s['start']:.1f}-{s['end']:.1f})")
last_end = timing['s8']['offset'] + span['s8'][1] / tempo
print(f'voice ends {last_end:.2f}s, video ends {DUR}s')

(ROOT / 'public/vo').mkdir(exist_ok=True)
pk = np.abs(track).max(); track = track / pk * 0.89 if pk else track
with wave.open(str(ROOT / 'public/vo/vo.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((track * 32767).astype('<i2').tobytes())
(ROOT / 'data/vo/timing.json').write_text(json.dumps(timing, ensure_ascii=False))
(ROOT / 'data/scene-times.json').write_text(json.dumps({'source': f'voice (tempo {tempo:.3f})', 'scenes': times}, indent=1))
m = json.loads((ROOT / 'data/media.json').read_text()); m['vo'] = True; (ROOT / 'data/media.json').write_text(json.dumps(m))
subprocess.run([sys.executable, str(ROOT / 'scripts/captions.py')], check=True)
