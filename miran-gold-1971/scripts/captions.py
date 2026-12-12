"""Caption timing -> data/captions.json (for Remotion) and deliverables/captions.srt.

Before the voiceover exists, chunks are spread over each scene's planned VO window by character count.
After scripts/make_vo.py has run, data/vo/timing.json holds each line's real placement and the
ElevenLabs character alignment, and chunks are timed from that (start of first char, end of last char).
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
tl = json.loads((ROOT / 'data/timeline.json').read_text())
times = json.loads((ROOT / 'data/scene-times.json').read_text())['scenes']
for sc in tl['scenes']:
    sc.update(start=times[sc['id']]['start'], end=times[sc['id']]['end'])
    if 'endcard' in times[sc['id']]: sc['endcard'] = times[sc['id']]['endcard']
vo_path = ROOT / 'data/vo/timing.json'
vo = json.loads(vo_path.read_text()) if vo_path.exists() else None
LEAD, TAIL, MIN_GAP = 0.25, 0.35, 0.04

def norm(s):  # compare captions to the spoken text ignoring punctuation/diacritics
    return [c for c in s if c.isalnum()]

out = []
for sc in tl['scenes']:
    chunks = sc['captions']
    if vo and sc['id'] in vo:
        v = vo[sc['id']]
        # alignment is over the TTS text, whose numbers are spelled out, so map chunks by proportional
        # position in the spoken text: chunk k covers the same share of TTS characters as of display chars,
        # snapped to the nearest word boundary in the TTS text.
        chars, starts, ends = v['chars'], v['starts'], v['ends']
        tts_words = [i for i, c in enumerate(chars) if c == ' ' or i == 0]
        disp_len = sum(len(norm(c)) for c in chunks)
        times, acc = [], 0
        bounds = [0]
        for c in chunks[:-1]:
            acc += len(norm(c))
            target = acc / disp_len * len(chars)
            # explicit split markers (sentence punctuation) win over proportional guesses
            cands = [i for i, ch in enumerate(chars) if ch in '.,،:!؟?…' and i > bounds[-1]]
            best = min(cands, key=lambda i: abs(i - target)) + 1 if cands else min(tts_words, key=lambda i: abs(i - target))
            bounds.append(best)
        bounds.append(len(chars))
        for a, b in zip(bounds, bounds[1:]):
            idx = [i for i in range(a, b) if chars[i].strip()]
            times.append((v['offset'] + starts[idx[0]], v['offset'] + ends[idx[-1]]))
    else:
        t0, t1 = sc['start'] + LEAD, sc['end'] - TAIL
        if 'endcard' in sc: t1 = min(t1, sc['endcard'] + 1.2)
        w = [len(norm(c)) + 6 for c in chunks]
        times, acc = [], t0
        for x in w:
            d = (t1 - t0) * x / sum(w)
            times.append((acc, acc + d)); acc += d
    for i, (c, (a, b)) in enumerate(zip(chunks, times)):
        nxt = times[i + 1][0] if i + 1 < len(times) else None
        # hold each caption until the next one (or a short tail), never into the next scene
        end = nxt - MIN_GAP if nxt else min(b + 0.5, sc['end'] - 0.05)
        out.append(dict(scene=sc["id"], text=c, start=round(a, 3), end=round(end if nxt else max(end, b), 3)))

(ROOT / 'data/captions.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
ts = lambda t: f"{int(t // 3600):02}:{int(t % 3600 // 60):02}:{int(t % 60):02},{int(round(t % 1 * 1000)) % 1000:03}"
srt = '\n'.join(f"{i}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n" for i, c in enumerate(out, 1))
(ROOT / 'deliverables/captions.srt').write_text(srt)
print(f"{'VO-synced' if vo else 'PLANNED (no VO yet)'}: {len(out)} captions")
for c in out: print(f"{c['start']:6.2f}-{c['end']:6.2f} {c['text']}")
