"""Writes TIMELINE.md, the shot-by-shot editing timeline, straight from edl.py so the doc never drifts from the render."""
import edl

SHOTS, IMPACTS, TOTAL = edl.timeline()

CLIPNAME = {"A": "Clip A (outdoor ring)", "B": "Clip B (indoor gym)"}

NOTES = {
    "hook": ("Slow motion (35% into contact, 17% after) on one of the hardest kicks in the footage (Clip A 9.30). The title builds word by word: "
             "POV: (0.05), boxers (0.25), biggest (0.45), and fear slams in on the contact at 0.80. The first kick trail, leg afterimages, "
             "a shockwave ripple and a sub boom land on the same frame."),
    "k_b1": "Showcase section starts on the beat drop (2.40): one slow-motion kick per shot, alternating gyms. Each runs at 70% into the "
            "chamber, 30% through contact (contact on the second beat), then eases out.",
    "freeze": ("The cleanest kick: slow-in to contact, a 2-frame freeze at full extension with one white-frame flash "
               "(82% > 45% > 18% > 6%), then 30% slow-out. The music goes muffled for the hold."),
    "split": ("Split screen, outdoor ring on top and indoor gym below, divided by a 4 px red line. Kicks land on the same frame in both gyms, "
              "each with its own trail and shockwave."),
    "m_b1": "Montage: full speed, a kick every 0.8 s, mostly switching gyms. Trails stay on at full speed; hats go to 16ths.",
    "fin1": ("Finale: the beat cuts out. The low kick at the camera (the boxer's point of view) hits twice as a stutter (fin1 wide, "
             "fin2 at a 1.32x punch-in), each cut 0.2 s after contact."),
    "fin3": ("The full kick at 18% under a riser in silence, with afterimages and the trail sweeping past the lens; contact at 21.60 "
             "brings the beat back with a boom, sub hit and the pad crack."),
    "grin": "Closer: the fighter grins into the lens at 19-27% speed with a slow 6% push-in. The beat fades out, then picture and title fade to black over the last 8 frames.",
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


lines = ["# POV: boxers biggest fear (Muay Thai kicks reel): editing timeline", "",
         f"Generated from `edl.py` by `make_timeline.py`. 9:16, 1080x1920, 30 fps, {TOTAL:.1f} s. Grid: 150 BPM, so one beat = 0.4 s "
         "and every cut lands on a beat. Times are output (reel) seconds; source times are seconds into each clip.", "",
         "* **Clip A**: `ac908166-5598cb8d-b4ad-43ad-b96e-10f4bd03a640.mov`, outdoor ring, handheld, 720x1280 at 60 fps.",
         "* **Clip B**: `42715fec-7551be1b-787b-46a8-b8d2-bf923bc1b406.mov`, indoor gym, static wide shot, 478x850 at 24 fps.", "",
         "Speed is the playback rate between anchors (100% = real time). Every change is eased over about 60 ms, so it reads as a ramp.", ""]

lines += ["## Shot list", "", "| Out | Shot | Source in > out | Speed | Kick contact (out time: source time) |", "|---|---|---|---|---|"]
for s in SHOTS:
    imps = [i for i in IMPACTS if i["shot"] == s["id"]]
    istr = "; ".join(f"{fmt(i['t'])}: {i['src']:.3f}" for i in imps if "src" in i)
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

lines += ["", "## Every kick (sync points for cuts, effects and sound)", "",
          "Kicks and teeps only, each checked frame by frame; punches and knees are cut out.", "",
          "| Out time | Shot | Source |", "|---|---|---|"]
for i in IMPACTS:
    src = f"{i['clip']} {i['src']:.3f}" if "src" in i else "A + B"
    lines.append(f"| {fmt(i['t'])} | {i['shot']} | {src} |")

lines += ["", "## On screen", "",
          f"* **Title:** \"{edl.TITLE}\" (the only words in the reel), Inter Display ExtraBold, sized to 880 px wide and centred at y = 330, "
          "clear of the Reels header and caption area. POV: is in the accent red, the rest in warm white, with a soft drop shadow. It builds "
          "word by word in the hook, stays on for the whole reel, moves with 35% of the impact shake and fades out with the last frames.",
          "* **Kick trails:** every kick gets a ribbon trail from the front of the foot: tapered from tail to head, with a white-hot core, a "
          "hot-red edge and a soft red glow, over a translucent sweep of the shin (the area the shin cuts through). It shows the last 0.24 s "
          "of the foot's path, holds at contact and fades over about 0.4 s. Paths come from pose estimation (YOLOv8-pose on Clip A, and on "
          "the Real-ESRGAN frames for Clip B), fitted with a robust cubic so jitter and left/right ankle swaps don't kink the line. Seven "
          "kicks the tracker can't follow are placed by hand in `edl.MANUAL_TRACKS`: the finale and six fast Clip B kicks.",
          "* **Afterimages:** in slow motion around contact, four earlier frames of the kicking leg trail behind it, tinted red and fading. "
          "They're masked to the leg's path and to pixels that actually changed, so the background never doubles.",
          "* **Contact:** a shockwave ripple pushes the picture outward from the point of contact, with a thin ring on its crest (0.42 s); "
          "two frames of zoom blur out of that point; a red/blue chromatic split of up to 9 px that settles in about 6 frames; and a "
          "6.5% punch-in and about 15 px of shake.",
          "* **Flash:** a single white flash, on the freeze only.", "",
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
          "It drops on the cut out of the hook (2.40), goes muffled over the freeze, doubles the hats in the montage, cuts out for the finale "
          "stutter and slow approach, comes back on the kick at the lens and fades over the closer.",
          "* **Pad cracks:** the real crack is lifted from the clip at each strike's transient, run through a transient shaper, a 1.8-5.5 kHz "
          "presence boost and saturation, and layered with a short synthetic snap. Heavy strikes add a sub hit (120 > 42 Hz). Slow-motion "
          "kicks add a whoosh into contact and a short reverb tail, and full-speed kicks a short whoosh under the trail. The hook, freeze and finale add a low boom.",
          "* **Ambience:** the real gym sound follows the picture's time remap, so it is pitched down and pulled back in slow motion. It has "
          "a 6 ms fade at every splice.",
          "* **Ducking:** the music dips 55% under every kick (8 ms attack, 260 ms release).",
          ""]

open("TIMELINE.md", "w").write("\n".join(lines))
print("wrote TIMELINE.md")
