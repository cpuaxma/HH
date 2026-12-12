#!/usr/bin/env python3
"""Prints every voice-over line with its start/end time in the video (from src/timeline.json + src/vo.json)."""
import json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
tl = json.load(open(os.path.join(ROOT, 'src', 'timeline.json'), encoding='utf-8'))
vo = json.load(open(os.path.join(ROOT, 'src', 'vo.json'), encoding='utf-8'))
names = {'s1': 'Hook', 's2': 'Countdown', 's3': 'Burst', 's4': 'Celebration', 's5': 'Wishes', 's6': 'Comedy beat', 's7': 'Close'}
def scene(t):
    return next(k for k, (a, b) in tl['scenes'].items() if a <= t < b)
def ts(t):
    return f"00:{int(t // 1):02d}.{int(round((t % 1) * 100)):02d}" if t < 60 else f"{t:.2f}s"
print('Miran Gold New Year reel: voice-over lines and subtitle timings (MSA, edge-tts ar-SA-HamedNeural, rate +16%)')
if not tl.get('voiceOver', True):
    print('NOTE: the voice-over is muted in the final video (sound effects only). The on-screen subtitles still use these timings.')
print(f"Video length: {tl['duration']:.1f} s. Times are mm:ss.cc from the start of the video.\n")
count = [v for v in tl['vo'] if v['key'].startswith('n')]
done = False
for v in tl['vo']:
    k, at = v['key'], v['at']
    if k.startswith('n'):
        if done:
            continue
        done = True
        end = count[-1]['at'] + vo[count[-1]['key']]['duration']
        cues = ', '.join(f"{c['key'][1]} @ {ts(c['at'])}" for c in count)
        print(f"[{ts(count[0]['at'])} - {ts(end)}]  Scene 2 ({names['s2']})\n  5... 4... 3... 2... 1...\n  (one number per second: {cues})\n")
        continue
    end = at + vo[k]['duration']
    s = scene(at)
    print(f"[{ts(at)} - {ts(end)}]  Scene {s[1]} ({names[s]})\n  {vo[k]['text']}\n")
