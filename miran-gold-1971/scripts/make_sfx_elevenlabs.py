"""Optional upgrade: replaces the synthesised SFX with ElevenLabs sound-generation takes of the same names.
  python3 scripts/make_sfx_elevenlabs.py --dry-run | [ids...]
Key: ELEVENLABS_API_KEY. Prompts say "no music" explicitly."""
import json, pathlib, subprocess, sys
import requests

ROOT = pathlib.Path(__file__).resolve().parent.parent
SFX = {
    'vault-clunk': ('Heavy steel bank vault door closing with a deep metallic clunk and latch, small room reverb', 2.0),
    'coin-clink': ('Two or three gold coins clinking together on a wooden counter, close up', 1.0),
    'coin-ring': ('A single gold coin spinning and ringing to a stop on a table', 2.2),
    'cha-ching': ('Vintage mechanical cash register cha-ching: key press, bell ding, drawer opening', 1.8),
    'coin-cascade': ('A pile of gold coins cascading and spilling onto a heap of coins', 2.0),
    'paper-rustle': ('Old newspaper pages rustling and flapping', 1.0),
    'whoosh': ('Soft fast airy whoosh transition, rising', 0.6),
    'whoosh-down': ('Soft airy whoosh transition, falling in pitch', 0.7),
    'scale-tick': ('Small brass balance scale settling with a light metallic tick', 0.8),
    'clock-tick': ('Old wall clock ticking slowly in a quiet room', 6.0),
    'cup-clink': ('Porcelain coffee cup set down gently on a saucer', 0.9),
    'rain': ('Steady rain on a tall old office window, indoors', 6.5),
    'wind': ('Gentle outdoor breeze on a city terrace', 5.0),
    'gold-thud': ('A heavy gold bar dropped onto a velvet-covered wooden table, deep solid thud', 1.6),
}
ids = [a for a in sys.argv[1:] if not a.startswith('--')] or list(SFX)
if '--dry-run' in sys.argv:
    for k in ids: print(f'{k:13s} {SFX[k][1]:>4}s  {SFX[k][0]}. No music.')
    print(f'{len(ids)} generations, {sum(SFX[k][1] for k in ids):.1f}s of audio in total.'); raise SystemExit
from keys import key
H = {'xi-api-key': key('ELEVENLABS_API_KEY')}
for k in ids:
    text, dur = SFX[k]
    r = requests.post('https://api.elevenlabs.io/v1/sound-generation', headers=H, timeout=180,
                      json={'text': f'{text}. Sound effect only, no music.', 'duration_seconds': max(0.5, dur), 'prompt_influence': 0.6})
    if r.status_code != 200: raise SystemExit(f'{k}: HTTP {r.status_code} {r.text[:300]}')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '-', '-ac', '1', '-ar', '48000', str(ROOT / f'public/sfx/{k}.wav')], input=r.content, check=True)
    print('wrote', k)
