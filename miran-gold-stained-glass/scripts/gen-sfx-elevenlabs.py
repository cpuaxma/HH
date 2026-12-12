"""OPTIONAL paid path: generates the SFX with the ElevenLabs sound-effects API instead of the synthesized ones.
Reads ELEVENLABS_API_KEY and MAX_SFX_GENERATIONS from .env; does nothing while the cap is 0.
Each result is saved to public/sfx/elevenlabs/<name>.wav, which scripts/mix-sfx.py then prefers over the synthesized file."""
import json, os, subprocess, sys, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
env = {}
if (ROOT / '.env').exists():
    for line in (ROOT / '.env').read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=', 1); env[k.strip()] = v.strip()
KEY, CAP = env.get('ELEVENLABS_API_KEY', ''), int(env.get('MAX_SFX_GENERATIONS', '0') or 0)
PROMPTS = {  # no musical or melodic sounds
    'tinkle': ('delicate glass wind-chime tinkle, a few small glass pieces touching, no melody', 1.0),
    'tinkle_small': ('two tiny glass clinks, very short', 0.6),
    'coin': ('single gold coin dropped on a metal plate, clink and small bounce', 0.8),
    'coins_pour': ('handful of gold coins poured onto a pile', 1.5),
    'chaching': ('vintage cash register cha-ching, drawer opening with coins', 1.3),
    'crack': ('sharp glass window cracking, single crack spreading', 0.6),
    'shatter': ('stained glass pane shattering, shards falling on stone', 1.8),
    'wind': ('cold dusty wind howling through an empty cathedral, no music', 5.0),
    'tick': ('single mechanical clock tick', 0.5), 'tock': ('single mechanical clock tock, slightly lower', 0.5),
    'rumble': ('deep dragon rumble waking up inside a cave, low growl', 2.2),
    'breath': ('large dragon exhaling, heavy breath', 1.4),
    'roar': ('huge dragon roar, powerful, reverberant', 1.7),
    'fire': ('dragon breathing a stream of fire, whooshing flames', 3.1),
    'whoosh': ('fast air whoosh transition', 0.5),
    'thud': ('heavy gold bar dropped on a wooden table, deep thud', 0.9),
    'body_thud': ('person fainting and falling onto a soft floor, soft thud', 0.4),
    'scroll': ('parchment scroll unrolling, paper rustle', 0.8),
    'cup': ('porcelain teacup placed on a saucer, gentle clink', 0.4),
}
if CAP <= 0 or not KEY:
    sys.exit('Paid SFX disabled: set ELEVENLABS_API_KEY and MAX_SFX_GENERATIONS > 0 in .env')
out = ROOT / 'public' / 'sfx' / 'elevenlabs'; out.mkdir(parents=True, exist_ok=True)
for n, (name, (prompt, dur)) in enumerate(PROMPTS.items()):
    if n >= CAP: print('cap reached'); break
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', method='POST',
        data=json.dumps({'text': prompt, 'duration_seconds': dur, 'prompt_influence': 0.5}).encode(),
        headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    mp3 = out / f'{name}.mp3'
    mp3.write_bytes(urllib.request.urlopen(req).read())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(mp3), '-ac', '1', '-ar', '48000', str(out / f'{name}.wav')], check=True)
    print('ok', name)
