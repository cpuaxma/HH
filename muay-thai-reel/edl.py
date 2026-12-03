"""Edit decision list for "POV: boxers biggest fear": kicks and teeps only.

Every strike in this cut is a kick or a teep, verified frame by frame. No punches, no knees.
The only words on screen are the title, "POV: boxers biggest fear".

Time grid: 150 BPM, so one beat = 0.4 s = 12 frames at 30 fps. Every cut falls on a
beat; contacts land on a beat or an 8th (0.2 s).

Each shot is a list of anchors (source_time, local_out_time). Between anchors the source
plays at a constant rate (slope), so the slope IS the speed: 1.0 = real time,
0.3 = 30% slow motion, 0 = freeze frame. Anchors are joined with a short eased blend
(RAMP_EASE) so speed changes read as ramps, not jumps.

Every impact gets a pose-tracked kick trail (ribbon from the foot plus the shin's sweep),
a shockwave ripple at the contact point, a zoom blur and a short chromatic split. Slow-motion
stretches around contact also get leg afterimages (ghost echoes).

Clip A = outdoor ring, handheld, 720x1280 @ 60 fps (ac908166...mov)
Clip B = indoor gym, static wide, 478x850 @ 24 fps (42715fec...mov)
"""

FPS = 30
W, H = 1080, 1920
BEAT = 0.4
RAMP_EASE = 0.06    # seconds of easing either side of a speed change
TITLE = "POV: boxers biggest fear"


def showcase(id, clip, c, **kw):
    """1.6 s slow-motion kick: full speed into the chamber, 30% through contact, easing back out.
    Contact lands on the second beat (local 0.8)."""
    return dict(id=id, clip=clip, dur=1.6,
                anchors=[(c - 0.40, 0.0), (c - 0.12, 0.4), (c, 0.8), (c + 0.12, 1.2), (c + 0.30, 1.6)],
                impacts=[(c, "heavy")], **kw)


def montage(id, clip, c, start=None):
    """0.8 s full-speed kick, contact on the first beat. `start` trims a lead-in that would show a punch."""
    s = c - 0.40 if start is None else start
    return dict(id=id, clip=clip, dur=0.8, anchors=[(s, 0.0), (c, 0.4), (c + 0.40, 0.8)], impacts=[(c, "heavy")])


SHOTS = [
    # Hook: the hardest kick in slow motion. The title builds word by word and "fear" lands on contact.
    dict(id="hook", clip="A", dur=2.4,
         anchors=[(9.02, 0.0), (9.30, 0.8), (9.50, 2.0), (9.62, 2.4)],
         impacts=[(9.30, "heavy")]),

    # Showcase: one slow-motion kick per shot, alternating gyms
    showcase("k_b1", "B", 3.23),
    showcase("k_a1", "A", 3.905),
    showcase("k_b2", "B", 10.78),
    showcase("k_a2", "A", 14.88),
    showcase("k_b3", "B", 25.40),

    # The cleanest kick: 2-frame freeze at full extension with one white flash
    dict(id="freeze", clip="A", dur=2.0,
         anchors=[(11.95, 0.0), (12.22, 0.28), (12.32, 0.6), (12.32, 0.6667), (12.48, 1.2), (12.80, 2.0)],
         impacts=[(12.32, "heavy")],
         freeze=(0.6, 0.6667)),

    # Split screen: outdoor ring (top) and indoor gym (bottom) land kicks on the same frame
    dict(id="split", clip="split", dur=2.4,
         top=dict(clip="A", parts=[
             [(20.42, 0.0), (20.82, 0.4), (20.95, 0.8), (21.20, 1.2)],
             [(6.59, 1.2), (6.99, 1.6), (7.12, 2.0), (7.36, 2.4)]]),
         bottom=dict(clip="B", parts=[
             [(16.00, 0.0), (16.385, 0.4), (16.52, 0.8), (16.75, 1.2)],
             [(37.64, 1.2), (38.025, 1.6), (38.16, 2.0), (38.40, 2.4)]]),
         impacts_local=[(0.4, "heavy"), (1.6, "heavy")]),

    # Montage: full speed, one kick per beat-pair, switching gyms
    montage("m_b1", "B", 13.76, start=13.50),   # starts after the punch at 13.43
    montage("m_a1", "A", 17.27),
    montage("m_b2", "B", 29.225),
    montage("m_a2", "A", 1.19),
    montage("m_b3", "B", 30.93),
    montage("m_b4", "B", 32.28, start=31.98),   # starts after the knee at 31.86

    # Finale: the low kick at the camera (the boxer's POV). Two stutter hits, then the full kick at 18%.
    dict(id="fin1", clip="A", dur=0.4, zoom=1.10,
         anchors=[(25.40, 0.0), (25.52, 0.2), (25.58, 0.4)], impacts=[(25.52, "heavy")]),
    dict(id="fin2", clip="A", dur=0.4, zoom=1.32,
         anchors=[(25.40, 0.0), (25.52, 0.2), (25.58, 0.4)], impacts=[(25.52, "heavy")]),
    dict(id="fin3", clip="A", dur=2.4,
         anchors=[(25.30, 0.0), (25.52, 1.2), (25.62, 1.8), (25.80, 2.4)],
         impacts=[(25.52, "heavy")]),

    # Closer: the trainer grins into the lens in slow motion
    dict(id="grin", clip="A", dur=2.4,
         anchors=[(26.80, 0.0), (27.10, 1.6), (27.32, 2.4)],
         impacts=[], ending=True),
]


# Kicks pose estimation can't follow are placed by hand: source-pixel positions of the knee and
# the front of the foot, read off the frames. The finale swings past the lens too blurred to track;
# on Clip B (478 px wide, 24 fps) fast kicks smear across 1-2 frames and the tracker locks onto the
# standing leg instead.
MANUAL_TRACKS = {
    ("A", 25.52): dict(t=[25.30, 25.34, 25.38, 25.42, 25.46, 25.50, 25.56],
                       knee=[(480, 820), (470, 830), (452, 858), (440, 880), (420, 900), (380, 940), (340, 980)],
                       toe=[(400, 1060), (360, 1030), (300, 930), (225, 845), (140, 860), (60, 960), (0, 1060)]),
    ("B", 13.76): dict(t=[13.50, 13.583, 13.625, 13.667, 13.708, 13.75, 13.792],
                       knee=[(252, 464), (279, 440), (258, 432), (264, 429), (261, 428), (264, 432), (264, 432)],
                       toe=[(239, 500), (284, 474), (310, 452), (335, 426), (342, 445), (342, 452), (335, 466)]),
    ("B", 16.385): dict(t=[16.125, 16.208, 16.25, 16.292, 16.333, 16.375, 16.417],
                        knee=[(298, 483), (329, 478), (337, 469), (340, 455), (342, 440), (339, 432), (346, 432)],
                        toe=[(271, 527), (281, 515), (300, 511), (373, 483), (377, 425), (380, 428), (383, 423)]),
    ("B", 38.025): dict(t=[37.792, 37.833, 37.875, 37.917, 37.958, 38.0, 38.042],
                        knee=[(329, 457), (333, 440), (334, 428), (337, 431), (345, 433), (338, 435), (339, 440)],
                        toe=[(304, 493), (335, 455), (365, 425), (373, 422), (376, 424), (371, 431), (374, 444)]),
    ("B", 29.225): dict(t=[28.958, 29.042, 29.083, 29.125, 29.167, 29.208, 29.25],
                        knee=[(285, 518), (275, 490), (293, 468), (268, 455), (273, 456), (275, 451), (273, 456)],
                        toe=[(279, 586), (289, 530), (309, 490), (300, 440), (287, 417), (286, 417), (287, 423)]),
    ("B", 30.93): dict(t=[30.667, 30.75, 30.792, 30.833, 30.875, 30.917, 30.958],
                       knee=[(316, 507), (309, 502), (322, 482), (315, 462), (311, 436), (304, 446), (302, 451)],
                       toe=[(321, 558), (319, 553), (325, 538), (341, 502), (332, 431), (330, 421), (333, 426)]),
    ("B", 32.28): dict(t=[32.042, 32.125, 32.167, 32.208, 32.25, 32.292, 32.333],
                       knee=[(282, 503), (306, 481), (309, 467), (308, 449), (305, 435), (306, 440), (316, 440)],
                       toe=[(273, 558), (301, 544), (329, 503), (362, 476), (337, 413), (342, 413), (347, 427)]),
}


def src_to_local(anchors, st):
    """Source time -> local output time (piecewise linear through the anchors)."""
    for (s0, l0), (s1, l1) in zip(anchors, anchors[1:]):
        if s0 <= st <= s1 and s1 > s0:
            return l0 + (st - s0) / (s1 - s0) * (l1 - l0)
    raise ValueError(f"{st} not inside anchors")


def split_kicks(shot):
    """Per split half: list of (clip, source contact time, local out time)."""
    out = {}
    for key in ("top", "bottom"):
        half = shot[key]; ks = []
        for lt, _ in shot["impacts_local"]:
            part = next(p for p in half["parts"] if p[0][1] - 1e-6 <= lt <= p[-1][1] + 1e-6)
            ks.append((half["clip"], next(a[0] for a in part if abs(a[1] - lt) < 1e-6), lt))
        out[key] = ks
    return out


def timeline():
    """Return shots with absolute start times and every impact in output time."""
    t, out, impacts = 0.0, [], []
    for s in SHOTS:
        s = dict(s, start=round(t, 4))
        if s["clip"] == "split":
            for lt, kind in s["impacts_local"]:
                impacts.append(dict(t=t + lt, kind=kind, shot=s["id"], clip="split"))
        else:
            for st, kind in s["impacts"]:
                impacts.append(dict(t=t + src_to_local(s["anchors"], st), kind=kind, shot=s["id"], clip=s["clip"], src=st))
        out.append(s)
        t += s["dur"]
    return out, impacts, round(t, 4)


if __name__ == "__main__":
    shots, impacts, total = timeline()
    for s in shots:
        print(f"{s['start']:6.2f}  {s['id']:<8} {s['clip']:<6} {s['dur']:.1f}s")
    print("impacts:")
    for i in impacts:
        print(f"  {i['t']:6.3f} {i['shot']:<8} {i.get('src', '')}")
    print("total", total)
