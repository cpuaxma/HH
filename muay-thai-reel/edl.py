"""Edit decision list for the Muay Thai pad-work reel.

Everything the renderer and the audio builder need lives here: shots, time
remaps (speed ramps), impacts, keywords, combo labels, arcs and text.

Time grid: 150 BPM, so one beat = 0.4 s = 12 frames at 30 fps. Every cut
falls on a beat; impacts land on a beat or an 8th (0.2 s) as noted.

Each shot is a list of anchors (source_time, local_out_time). Between anchors
the source plays at a constant rate (slope), so the slope IS the speed:
1.0 = real time, 0.33 = 33% slow motion, 0 = freeze frame. Anchors are joined
with a short eased blend (RAMP_EASE) so speed changes read as ramps, not jumps.

Clip A = outdoor ring, handheld, 720x1280 @ 60 fps (ac908166...mov)
Clip B = indoor gym, static wide, 478x850 @ 24 fps (42715fec...mov)
"""

FPS = 30
W, H = 1080, 1920
BEAT = 0.4
RAMP_EASE = 0.06  # seconds of easing either side of a speed change

# impact kinds: "kick"/"knee"/"teep" = heavy (shake + punch-in + bass hit),
# "punch" = light (small punch-in + crack only)

SHOTS = [
    # 1. HOOK: hardest kick, slow motion, sound hit, then smash cut
    dict(id="hook", clip="A", dur=2.0,
         anchors=[(9.17, 0.0), (9.30, 0.4), (9.56, 1.2), (9.80, 2.0)],
         impacts=[(9.30, "kick", None)],
         arc=dict(t0=9.02, t1=9.34), counter=False,
         hook_text=True),

    # 2. Smash cut to full speed: JAB - CROSS - BODY - RIGHT KICK
    dict(id="combo1", clip="A", dur=2.0,
         anchors=[(2.515, 0.0), (2.615, 0.1), (2.905, 0.4), (3.32, 0.8), (3.905, 1.4),
                  (4.03, 1.75), (4.18, 2.0)],
         impacts=[(2.615, "punch", "JAB"), (2.905, "punch", "CROSS"), (3.32, "punch", "BODY"),
                  (3.905, "kick", "RIGHT KICK")]),

    # 3. Hard cut to the indoor gym: KNEE keyword behind the fighter
    dict(id="b_knee", clip="B", dur=1.6,
         anchors=[(2.34, 0.0), (2.44, 0.1), (3.23, 0.8), (3.40, 1.25), (3.62, 1.6)],
         impacts=[(2.44, "punch", None), (3.23, "knee", None)],
         keyword=dict(text=["KNEE"], t_in=0.55, t_hit=0.8, color="accent")),

    # 4. JAB - CROSS - RIGHT KICK with a traced kick arc
    dict(id="combo2", clip="A", dur=2.4,
         anchors=[(13.40, 0.0), (13.58, 0.2), (14.295, 1.0), (14.88, 1.6), (15.02, 2.0), (15.26, 2.4)],
         impacts=[(13.58, "punch", "JAB"), (14.295, "punch", "CROSS"), (14.88, "kick", "RIGHT KICK")],
         arc=dict(t0=14.62, t1=14.92)),

    # 5. Indoor body kick, slow motion with arc
    dict(id="b_round", clip="B", dur=1.2,
         anchors=[(10.40, 0.0), (10.78, 0.4), (10.92, 0.8), (11.12, 1.2)],
         impacts=[(10.78, "kick", "BODY KICK")],
         arc=dict(t0=10.50, t1=10.82)),

    # 6. Best kick: ROUNDHOUSE keyword behind the fighter, 2-frame freeze at peak extension + white flash
    dict(id="freeze", clip="A", dur=1.6,
         anchors=[(11.95, 0.0), (12.22, 0.28), (12.32, 0.6), (12.32, 0.6667), (12.48, 1.1), (12.80, 1.6)],
         impacts=[(12.32, "kick", None)],
         freeze=(0.6, 0.6667),
         keyword=dict(text=["ROUND", "HOUSE"], t_in=0.05, t_hit=0.6)),

    # 7. Split screen: outdoor ring (top) vs indoor gym (bottom), impacts synced
    dict(id="split", clip="split", dur=2.4,
         top=dict(clip="A", parts=[
             [(20.42, 0.0), (20.82, 0.4), (20.95, 0.8), (21.20, 1.2)],
             [(6.59, 1.2), (6.99, 1.6), (7.12, 2.0), (7.36, 2.4)]]),
         bottom=dict(clip="B", parts=[
             [(16.00, 0.0), (16.385, 0.4), (16.52, 0.8), (16.75, 1.2)],
             [(37.64, 1.2), (38.025, 1.6), (38.16, 2.0), (38.40, 2.4)]]),
         impacts_local=[(0.4, "kick", None), (0.4, "kick", None), (1.6, "kick", None), (1.6, "kick", None)],
         labels=("OUTDOOR RING", "INDOOR GYM")),

    # 8. Body kick into the kick shield, slow at contact
    dict(id="bodykick", clip="A", dur=1.2,
         anchors=[(16.87, 0.0), (17.27, 0.4), (17.40, 0.75), (17.62, 1.2)],
         impacts=[(17.27, "kick", None)]),

    # 9. TEEP keyword behind the fighter (indoor)
    dict(id="teep", clip="B", dur=1.2,
         anchors=[(25.00, 0.0), (25.40, 0.4), (25.55, 0.8), (25.80, 1.2)],
         impacts=[(25.40, "teep", None)],
         keyword=dict(text=["TEEP"], t_in=0.1, t_hit=0.4, color="accent")),

    # 10-19. Montage: full speed, cut on the beat, alternating gyms
    dict(id="m_a_kick", clip="A", dur=0.8,
         anchors=[(0.79, 0.0), (1.19, 0.4), (1.59, 0.8)],
         impacts=[(1.19, "kick", None)]),
    dict(id="m_b_kick", clip="B", dur=0.8,
         anchors=[(13.36, 0.0), (13.76, 0.4), (14.16, 0.8)],
         impacts=[(13.76, "kick", None)]),
    dict(id="m_a_punch", clip="A", dur=1.2,
         anchors=[(18.66, 0.0), (18.86, 0.2), (19.395, 0.8), (19.80, 1.2)],
         impacts=[(18.86, "punch", None), (19.395, "punch", None)]),
    dict(id="m_b_cross", clip="B", dur=0.8,
         anchors=[(15.04, 0.0), (15.34, 0.4), (15.74, 0.8)],
         impacts=[(15.34, "punch", None)]),
    dict(id="m_b_punch2", clip="B", dur=1.0,
         anchors=[(21.455, 0.0), (21.655, 0.2), (22.34, 0.8), (22.54, 1.0)],
         impacts=[(21.655, "punch", None), (22.34, "punch", None)]),
    dict(id="m_a_knee", clip="A", dur=0.8,
         anchors=[(23.515, 0.0), (23.915, 0.4), (24.30, 0.8)],
         impacts=[(23.915, "knee", None)]),
    dict(id="m_b_punch", clip="B", dur=1.4,
         anchors=[(40.43, 0.0), (40.63, 0.2), (41.185, 0.8), (41.52, 1.2), (41.70, 1.4)],
         impacts=[(40.63, "punch", None), (41.185, "punch", None), (41.52, "punch", None)]),
    dict(id="m_a_combo", clip="A", dur=1.4,
         anchors=[(7.49, 0.0), (7.69, 0.2), (8.385, 0.8), (8.745, 1.2), (8.95, 1.4)],
         impacts=[(7.69, "punch", None), (8.385, "punch", None), (8.745, "punch", None)]),
    dict(id="m_b_kick2", clip="B", dur=0.8,
         anchors=[(28.825, 0.0), (29.225, 0.4), (29.62, 0.8)],
         impacts=[(29.225, "kick", None)]),
    dict(id="m_b_kick3", clip="B", dur=1.0,
         anchors=[(30.53, 0.0), (30.93, 0.4), (31.07, 0.8), (31.25, 1.0)],
         impacts=[(30.93, "kick", None)]),

    # 20. Finale: spinning backfist, slow motion, music drops out
    dict(id="spin", clip="A", dur=2.4,
         anchors=[(24.92, 0.0), (25.30, 0.4), (25.52, 0.8), (25.70, 1.3), (26.10, 2.0), (26.30, 2.4)],
         impacts=[(25.52, "kick", "SPINNING BACKFIST"), (26.10, "punch", None)]),

    # 21. Closer: trainer's grin to camera, slow then freeze with a gentle push-in, line + CTA
    dict(id="grin", clip="A", dur=5.2,
         anchors=[(26.80, 0.0), (26.98, 1.0), (26.98, 5.2)],
         impacts=[], counter_final=True, ending=True),
]


def timeline():
    """Return shots with absolute start times and every impact in output time."""
    t, out, impacts = 0.0, [], []
    for s in SHOTS:
        s = dict(s, start=round(t, 4))
        if s["clip"] == "split":
            for lt, kind, label in s["impacts_local"]:
                impacts.append(dict(t=t + lt, kind=kind, label=label, shot=s["id"], clip="split"))
        else:
            src = [a[0] for a in s["anchors"]]
            loc = [a[1] for a in s["anchors"]]
            for st, kind, label in s["impacts"]:
                # map source impact time -> local out time via anchors (piecewise linear)
                for i in range(len(src) - 1):
                    if src[i] <= st <= src[i + 1] and src[i + 1] > src[i]:
                        lt = loc[i] + (st - src[i]) / (src[i + 1] - src[i]) * (loc[i + 1] - loc[i])
                        break
                impacts.append(dict(t=t + lt, kind=kind, label=label, shot=s["id"], clip=s["clip"], src=st))
        out.append(s)
        t += s["dur"]
    return out, impacts, t


if __name__ == "__main__":
    shots, impacts, total = timeline()
    for s in shots:
        print(f"{s['start']:6.2f}  {s['id']:<12} {s['clip']:<6} {s['dur']:.1f}s")
    print("impacts:")
    for i in impacts:
        print(f"  {i['t']:6.3f} {i['kind']:<6} {i['shot']:<12} {i['label'] or ''}")
    print("total", total)
