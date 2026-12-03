"""Writes TIMELINE.md, the shot-by-shot editing timeline, straight from edl.py so the doc never drifts from the render."""
import edl

SHOTS, IMPACTS, TOTAL = edl.timeline()

CLIPNAME = {"A": "Clip A (outdoor ring)", "B": "Clip B (indoor gym)"}

NOTES = {
    "hook": ("Slow motion (about 32%) from the chamber into one of the two hardest kicks in the footage (Clip A 9.30). "
             "A thin white arc, tracked from the kicking ankle's pose keypoints, traces the foot's path and fades through the slow motion. "
             "Shake and 6.5% punch-in on contact at 0.40. Sound: air swell from frame 1, sub drone, pad crack + sub hit + low boom on 0.40."),
    "a_combo1": "Smash cut to full speed on the beat drop (2.00). Three punches at full speed, then the kick ramps to 36% at contact and eases back.",
    "b_strike": ("Hard cut to the indoor gym. AI-upscaled (Real-ESRGAN x4) and reframed to a 9:16 window that tracks both fighters, "
                 "cropping away the empty ceiling and floor. 38% at contact."),
    "a_combo2": "Punch, then a kick at 35% with a pose-tracked arc on the kicking ankle.",
    "b_kick_slow": "Indoor kick at 35% at contact, with an arc traced from pose run on the upscaled frames.",
    "freeze": ("The cleanest kick: slow-in to contact, a 2-frame freeze at full extension (9.80-9.87) with one white-frame flash "
               "(82% > 45% > 18% > 6%), then 37% slow-out. The music goes muffled for the hold."),
    "split": ("Split screen, outdoor ring on top and indoor gym below, divided by a 4 px red line. Two kicks land on the same frame "
              "in both gyms, at 11.20 (A 20.82 + B 16.385) and 12.40 (A 6.99 + B 38.025), each slowed to about 33% after contact."),
    "a_kick_slow": "Kick into the kick shield, 37% after contact.",
    "b_kick_slow2": "Indoor kick, 38% at contact.",
    "m_a_kick": "Montage starts: full speed, one cut per beat, switching gyms. Hats go to 16ths.",
    "finale": ("The music cuts out (26.00-26.40) under a riser, then a boom, a sub hit and the pad crack land on the low kick toward "
               "the camera (26.40), slowed to 36%."),
    "grin": "Closer: the trainer grins into the lens at 19-27% speed with a slow 6% push-in. The beat fades out, then picture fades to black over the last 8 frames.",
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

lines += ["## Shot list", "", "| Out | Shot | Source in > out | Speed | Strikes on frame (out time: source time, weight) |", "|---|---|---|---|---|"]
for s in SHOTS:
    imps = [i for i in IMPACTS if i["shot"] == s["id"]]
    istr = "; ".join(f"{fmt(i['t'])}: {i['src']:.3f} {i['kind']}" + (f"") for i in imps if "src" in i)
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
lines.append("* **15.60-25.60 montage**: every strike is cut on its frame with a punch-in (6.5% on heavy strikes, 2.2% on punches) and a camera "
             "shake on the heavy ones (about 15 px and 0.45 degrees, decaying in roughly 75 ms). No slow motion, so the pace builds into the finale.")

lines += ["", "## Every strike (sync points for cuts, zooms and sound)", "", "Heavy = kicks and knees (shake, punch-in, sub hit); light = punches.", "",
          "| Out time | Shot | Weight | Source |", "|---|---|---|---|"]
for i in IMPACTS:
    src = f"{i['clip']} {i['src']:.3f}" if "src" in i else "A + B"
    lines.append(f"| {fmt(i['t'])} | {i['shot']} | {i['kind']} | {src} |")

lines += ["", "No text, labels or graphics are on screen: the reel is carried by the cutting, ramps, freeze, arcs and sound.", "",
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
          "* **Finish:** soft vignette and fine grain over everything, so both cameras sit in one look.", "",
          "## Sound", "",
          "* **Music:** an original phonk / Thai-percussion beat synthesized in `audio.py` at 150 BPM in E minor. 808 sub-bass with glides, an "
          "808-style cowbell riff, half-time clap, hats with 16th rolls, Thai *ching/chap* finger cymbals on 2 and 4 and *klong* drum slaps. "
          "It drops on the smash cut at 2.00, goes muffled over the freeze, doubles the hats in the montage, cuts out before the finale kick and fades over the closer.",
          "* **Pad cracks:** the real crack is lifted from the clip at each strike's transient, run through a transient shaper, a 1.8-5.5 kHz "
          "presence boost and saturation, and layered with a short synthetic snap. Heavy strikes add a sub hit (120 > 42 Hz). Slow-motion "
          "heavies add a whoosh into contact and a short reverb tail; the hook, freeze and finale add a low boom.",
          "* **Ambience:** the real gym sound follows the picture's time remap, so it is pitched down and pulled back in slow motion. It has "
          "a 6 ms fade at every splice.",
          "* **Ducking:** the music dips 55% under heavy strikes and 32% under punches (8 ms attack, 160-260 ms release).",
          ""]

open("TIMELINE.md", "w").write("\n".join(lines))
print("wrote TIMELINE.md")
