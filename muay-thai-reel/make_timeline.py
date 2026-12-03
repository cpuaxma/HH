"""Writes TIMELINE.md, the shot-by-shot editing timeline, straight from edl.py so the doc never drifts from the render."""
import edl

SHOTS, IMPACTS, TOTAL = edl.timeline()

CLIPNAME = {"A": "Clip A (outdoor ring)", "B": "Clip B (indoor gym)"}

NOTES = {
    "hook": ("Hook. Slow motion from the chamber into the hardest kick in the footage (Clip A 9.30, the cleanest of the two loudest pad cracks). "
             "\"THIS IS WHAT\" is on screen from frame 1; \"1 ROUND\" slams in on the contact frame (0.40) with a shake and a 7% punch-in; "
             "\"LOOKS LIKE\" lands on the next beat (0.80). A pose-tracked white arc traces the foot's path from the chamber to the pad and "
             "fades through the slow motion. Sound: reverse-cymbal swell, sub drone, pad crack + sub hit + low boom on 0.40."),
    "combo1": ("Smash cut to full speed on the drop (2.00). Combo label builds one word per strike: JAB (2.10) - CROSS (2.40) - BODY (2.80) - "
               "RIGHT KICK (3.40). The kick ramps to 36% at contact and eases back. The strike counter starts at 2.00."),
    "b_knee": ("Hard cut to the indoor gym (contrast in setting). AI-upscaled (Real-ESRGAN x4) and reframed to a 9:16 window that tracks both "
               "fighters; ceiling and floor are cropped away. \"KNEE\" (red, outlined) rises behind the fighter at 4.55 and fills solid on "
               "the knee at 4.80; the fighter and trainer are rotoscoped in front of it."),
    "combo2": ("JAB (5.80) - CROSS (6.60) - RIGHT KICK (7.20). The kick ramps to 35%, with a pose-tracked arc on the kicking ankle."),
    "b_round": ("Indoor body kick, 35% at contact, with an arc traced from pose run on the upscaled frames. Label: BODY KICK."),
    "freeze": ("The best kick (peak extension at Clip A 12.32). \"ROUND / HOUSE\" sits behind the fighter as an outline, and fills on contact. "
               "Slow-in to the contact, then a 2-frame freeze at peak extension (9.80-9.87) with a single white-frame flash "
               "(82% > 45% > 18% > 6%), then 37% slow-out. The music drops to a muffled low-pass for the hold."),
    "split": ("Split screen, top OUTDOOR RING / bottom INDOOR GYM, with a 4 px red divider. Two kicks land on the same frame in both gyms: "
              "11.20 (A 20.82 + B 16.385) and 12.40 (A 6.99 + B 38.025), each slowed to ~33% after contact. Both halves shake on the hit."),
    "bodykick": "Body kick into the kick shield, 37% after contact.",
    "teep": "\"TEEP\" (red) behind the fighter, fills on the teep at 14.80. 37% at contact.",
    "m_a_kick": "Montage starts: full speed, one cut per beat, alternating gyms where the footage allows. Hats go to 16ths.",
    "spin": ("Finale. The music cuts out for the spin (26.00-26.40) under a riser, then a boom, a sub hit and the pad crack land on the backfist "
             "(26.40), slowed to 36%. Label: SPINNING BACKFIST."),
    "grin": ("Closer. The trainer grins into the lens. 18% slow motion into the grin, then a freeze with a 6% push-in. "
             "Text: \"1 ROUND.\" (28.40) / \"35 STRIKES.\" (28.80) top-left; \"STILL SMILING.\" in red under the chin (29.20); CTA pill "
             "\"FOLLOW FOR ROUND 2 ->\" wipes on at 30.40. The beat thins out and fades from 30.6; room tone under the freeze."),
}


def fmt(t):
    return f"{t:05.2f}"


def speed_desc(anchors):
    segs = []
    for (s0, l0), (s1, l1) in zip(anchors, anchors[1:]):
        if l1 - l0 < 1e-6:
            continue
        sp = (s1 - s0) / (l1 - l0)
        segs.append("freeze" if sp < 0.01 else f"{sp * 100:.0f}%")
    return " > ".join(segs)


lines = ["# Muay Thai pad-work reel: editing timeline", "",
         f"Generated from `edl.py` by `make_timeline.py`. 9:16, 1080x1920, 30 fps, {TOTAL:.1f} s. Grid: 150 BPM, so one beat = 0.4 s "
         "and every cut lands on a beat. Times are output (reel) seconds; source times are seconds into each clip.", "",
         "* **Clip A**: `ac908166-5598cb8d-b4ad-43ad-b96e-10f4bd03a640.mov`, outdoor ring, handheld, 720x1280 at 60 fps.",
         "* **Clip B**: `42715fec-7551be1b-787b-46a8-b8d2-bf923bc1b406.mov`, indoor gym, static wide shot, 478x850 at 24 fps.", "",
         "Speed is the playback rate between anchors (100% = real time). Every change is eased over about 60 ms, so it reads as a ramp.", ""]

lines += ["## Shot list", "", "| Out | Shot | Source in > out | Speed | Strikes on frame (out time: source time, type) |", "|---|---|---|---|---|"]
for s in SHOTS:
    imps = [i for i in IMPACTS if i["shot"] == s["id"]]
    istr = "; ".join(f"{fmt(i['t'])}: {i['src']:.3f} {i['kind']}" + (f" **{i['label']}**" if i["label"] else "") for i in imps if "src" in i)
    if s["clip"] == "split":
        src = "A " + ", ".join(f"{p[0][0]:.2f}>{p[-1][0]:.2f}" for p in s["top"]["parts"]) + "<br>B " + \
              ", ".join(f"{p[0][0]:.2f}>{p[-1][0]:.2f}" for p in s["bottom"]["parts"])
        sp = "A: " + " / ".join(speed_desc(p) for p in s["top"]["parts"]) + "<br>B: " + " / ".join(speed_desc(p) for p in s["bottom"]["parts"])
        istr = "; ".join(sorted({f"{fmt(i['t'])}: kick in both gyms" for i in imps}))
    else:
        src = f"{s['clip']} {s['anchors'][0][0]:.3f} > {s['anchors'][-1][0]:.3f}"
        sp = speed_desc(s["anchors"])
    lines.append(f"| {fmt(s['start'])}-{fmt(s['start'] + s['dur'])} | {s['id']} | {src} | {sp} | {istr} |")

lines += ["", "## Shot notes", ""]
for s in SHOTS:
    if s["id"] in NOTES:
        lines.append(f"* **{fmt(s['start'])} {s['id']}**: {NOTES[s['id']]}")
lines.append("* **15.60-25.60 montage**: every strike is cut on its frame with a punch-in (6.5% on kicks and knees, 2.2% on punches) and a camera "
             "shake on the heavy ones (about 15 px and 0.45 degrees, decaying in roughly 75 ms). No slow motion, so the pace builds into the finale.")

lines += ["", "## Every strike (sync points for cuts, zooms, text and sound)", "", "| Out time | Shot | Type | Source | On-screen |", "|---|---|---|---|---|"]
for i in IMPACTS:
    src = f"{i['clip']} {i['src']:.3f}" if "src" in i else "A + B"
    lines.append(f"| {fmt(i['t'])} | {i['shot']} | {i['kind']} | {src} | {i['label'] or ''} |")

lines += ["", "## Always-on graphics", "",
          "* **Strike counter** (top right, 2.00-28.25): \"STRIKES\" with a two-digit count that pops red and scales 1.22x on every strike, "
          "plus a thin \"RD 1\" bar that fills across the reel. The hook kick isn't counted; it reaches 35 at the backfist follow-up.",
          "* **Type:** Anton (OFL, `fonts/`) for keywords, hook and closer; Inter Display Black/SemiBold for labels. "
          "One accent colour, #E8261C, pulled from the red pads and the indoor LED strips.", "",
          "## Picture", "",
          "* **Clip A:** light stabilisation. Camera motion is tracked on background features with the people masked out, and 60% of the jitter "
          "is removed (capped at 24 px and 0.7 degrees), so the handheld energy stays. A 1.10x reframe follows both fighters. Grade: warm daylight "
          "(B -6%, R +5.5%), an S-curve for contrast, 107% saturation.",
          "* **Clip B:** each used frame's action band (rows 170-710) is upscaled 4x with Real-ESRGAN (realesr-general-x4v3). A virtual camera "
          "follows both fighters' pose boxes (window 250-300 source px wide). Grade: the red cast is cancelled (R -8.5%, B +10%), then the "
          "same warm S-curve as A so the skin tones match. Strongly saturated reds (LED strips, ropes) are masked and kept, even boosted, as "
          "the mood accent.",
          "* **Slow motion:** optical-flow frame interpolation (DIS) whenever the playback rate is below 90%, and on every Clip B frame "
          "(24 > 30 fps).",
          "* **Rotoscoping:** U2-Net human segmentation per frame, edge-refined with a guided filter. The keyword is composited behind the matte.",
          "* **Finish:** soft vignette and fine grain over everything, so both cameras sit in one look.", "",
          "## Sound", "",
          "* **Music:** an original phonk / Thai-percussion beat synthesized in `audio.py` at 150 BPM in E minor. 808 sub-bass with glides, an "
          "808-style cowbell riff, half-time clap, hats with 16th rolls, Thai *ching/chap* finger cymbals on 2 and 4 and *klong* drum slaps. "
          "It drops on the smash cut at 2.00, goes muffled over the freeze, doubles the hats in the montage, cuts out for the spin and thins out under the closer.",
          "* **Pad cracks:** the real crack is lifted from the clip at each strike's transient, run through a transient shaper, a 1.8-5.5 kHz "
          "presence boost and saturation, and layered with a short synthetic snap. Heavy strikes add a sub hit (120 > 42 Hz). Slow-motion "
          "heavies add a whoosh into contact and a short reverb tail; the hook, freeze and spin add a low boom.",
          "* **Ambience:** the real gym sound follows the picture's time remap, so it is pitched down and pulled back in slow motion. It has "
          "a 6 ms fade at every splice and room tone under the freeze.",
          "* **Ducking:** the music dips 55% under heavy strikes and 32% under punches (8 ms attack, 160-260 ms release).",
          ""]

open("TIMELINE.md", "w").write("\n".join(lines))
print("wrote TIMELINE.md")
