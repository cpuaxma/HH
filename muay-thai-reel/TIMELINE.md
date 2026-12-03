# Muay Thai pad-work reel: editing timeline

Generated from `edl.py` by `make_timeline.py`. 9:16, 1080x1920, 30 fps, 33.2 s. Grid: 150 BPM, so one beat = 0.4 s and every cut lands on a beat. Times are output (reel) seconds; source times are seconds into each clip.

* **Clip A**: `ac908166-5598cb8d-b4ad-43ad-b96e-10f4bd03a640.mov`, outdoor ring, handheld, 720x1280 at 60 fps.
* **Clip B**: `42715fec-7551be1b-787b-46a8-b8d2-bf923bc1b406.mov`, indoor gym, static wide shot, 478x850 at 24 fps.

Speed is the playback rate between anchors (100% = real time). Every change is eased over about 60 ms, so it reads as a ramp.

## Shot list

| Out | Shot | Source in > out | Speed | Strikes on frame (out time: source time, type) |
|---|---|---|---|---|
| 00.00-02.00 | hook | A 9.170 > 9.800 | 33% > 32% > 30% | 00.40: 9.300 kick |
| 02.00-04.00 | combo1 | A 2.515 > 4.180 | 100% > 97% > 104% > 98% > 36% > 60% | 02.10: 2.615 punch **JAB**; 02.40: 2.905 punch **CROSS**; 02.80: 3.320 punch **BODY**; 03.40: 3.905 kick **RIGHT KICK** |
| 04.00-05.60 | b_knee | B 2.340 > 3.620 | 100% > 113% > 38% > 63% | 04.10: 2.440 punch; 04.80: 3.230 knee |
| 05.60-08.00 | combo2 | A 13.400 > 15.260 | 90% > 89% > 98% > 35% > 60% | 05.80: 13.580 punch **JAB**; 06.60: 14.295 punch **CROSS**; 07.20: 14.880 kick **RIGHT KICK** |
| 08.00-09.20 | b_round | B 10.400 > 11.120 | 95% > 35% > 50% | 08.40: 10.780 kick **BODY KICK** |
| 09.20-10.80 | freeze | A 11.950 > 12.800 | 96% > 31% > freeze > 37% > 64% | 09.80: 12.320 kick |
| 10.80-13.20 | split | A 20.42>21.20, 6.59>7.36<br>B 16.00>16.75, 37.64>38.40 | A: 100% > 32% > 63% / 100% > 32% > 60%<br>B: 96% > 34% > 58% / 96% > 34% > 60% | 11.20: kick in both gyms; 12.40: kick in both gyms |
| 13.20-14.40 | bodykick | A 16.870 > 17.620 | 100% > 37% > 49% | 13.60: 17.270 kick |
| 14.40-15.60 | teep | B 25.000 > 25.800 | 100% > 38% > 63% | 14.80: 25.400 teep |
| 15.60-16.40 | m_a_kick | A 0.790 > 1.590 | 100% > 100% | 16.00: 1.190 kick |
| 16.40-17.20 | m_b_kick | B 13.360 > 14.160 | 100% > 100% | 16.80: 13.760 kick |
| 17.20-18.40 | m_a_punch | A 18.660 > 19.800 | 100% > 89% > 101% | 17.40: 18.860 punch; 18.00: 19.395 punch |
| 18.40-19.20 | m_b_cross | B 14.940 > 15.740 | 100% > 100% | 18.80: 15.340 punch |
| 19.20-20.20 | m_b_punch2 | B 21.455 > 22.540 | 100% > 114% > 100% | 19.40: 21.655 punch; 20.00: 22.340 punch |
| 20.20-21.00 | m_a_knee | A 23.515 > 24.300 | 100% > 96% | 20.60: 23.915 knee |
| 21.00-22.40 | m_b_punch | B 40.430 > 41.700 | 100% > 92% > 84% > 90% | 21.20: 40.630 punch; 21.80: 41.185 punch; 22.20: 41.520 punch |
| 22.40-23.80 | m_a_combo | A 7.490 > 8.950 | 100% > 116% > 90% > 103% | 22.60: 7.690 punch; 23.20: 8.385 punch; 23.60: 8.745 punch |
| 23.80-24.60 | m_b_kick2 | B 28.825 > 29.620 | 100% > 99% | 24.20: 29.225 kick |
| 24.60-25.60 | m_b_kick3 | B 30.530 > 31.250 | 100% > 35% > 90% | 25.00: 30.930 kick |
| 25.60-28.00 | spin | A 24.920 > 26.300 | 95% > 55% > 36% > 57% > 50% | 26.40: 25.520 kick **SPINNING BACKFIST**; 27.60: 26.100 punch |
| 28.00-33.20 | grin | A 26.800 > 26.980 | 18% > freeze |  |

## Shot notes

* **00.00 hook**: Hook. Slow motion from the chamber into the hardest kick in the footage (Clip A 9.30, the cleanest of the two loudest pad cracks). "THIS IS WHAT" is on screen from frame 1; "1 ROUND" slams in on the contact frame (0.40) with a shake and a 7% punch-in; "LOOKS LIKE" lands on the next beat (0.80). A pose-tracked white arc traces the foot's path from the chamber to the pad and fades through the slow motion. Sound: reverse-cymbal swell, sub drone, pad crack + sub hit + low boom on 0.40.
* **02.00 combo1**: Smash cut to full speed on the drop (2.00). Combo label builds one word per strike: JAB (2.10) - CROSS (2.40) - BODY (2.80) - RIGHT KICK (3.40). The kick ramps to 36% at contact and eases back. The strike counter starts at 2.00.
* **04.00 b_knee**: Hard cut to the indoor gym (contrast in setting). AI-upscaled (Real-ESRGAN x4) and reframed to a 9:16 window that tracks both fighters; ceiling and floor are cropped away. "KNEE" (red, outlined) rises behind the fighter at 4.55 and fills solid on the knee at 4.80; the fighter and trainer are rotoscoped in front of it.
* **05.60 combo2**: JAB (5.80) - CROSS (6.60) - RIGHT KICK (7.20). The kick ramps to 35%, with a pose-tracked arc on the kicking ankle.
* **08.00 b_round**: Indoor body kick, 35% at contact, with an arc traced from pose run on the upscaled frames. Label: BODY KICK.
* **09.20 freeze**: The best kick (peak extension at Clip A 12.32). "ROUND / HOUSE" sits behind the fighter as an outline, and fills on contact. Slow-in to the contact, then a 2-frame freeze at peak extension (9.80-9.87) with a single white-frame flash (82% > 45% > 18% > 6%), then 37% slow-out. The music drops to a muffled low-pass for the hold.
* **10.80 split**: Split screen, top OUTDOOR RING / bottom INDOOR GYM, with a 4 px red divider. Two kicks land on the same frame in both gyms: 11.20 (A 20.82 + B 16.385) and 12.40 (A 6.99 + B 38.025), each slowed to ~33% after contact. Both halves shake on the hit.
* **13.20 bodykick**: Body kick into the kick shield, 37% after contact.
* **14.40 teep**: "TEEP" (red) behind the fighter, fills on the teep at 14.80. 37% at contact.
* **15.60 m_a_kick**: Montage starts: full speed, one cut per beat, alternating gyms where the footage allows. Hats go to 16ths.
* **25.60 spin**: Finale. The music cuts out for the spin (26.00-26.40) under a riser, then a boom, a sub hit and the pad crack land on the backfist (26.40), slowed to 36%. Label: SPINNING BACKFIST.
* **28.00 grin**: Closer. The trainer grins into the lens. 18% slow motion into the grin, then a freeze with a 6% push-in. Text: "1 ROUND." (28.40) / "35 STRIKES." (28.80) top-left; "STILL SMILING." in red under the chin (29.20); CTA pill "FOLLOW FOR ROUND 2 ->" wipes on at 30.40. The beat thins out and fades from 30.6; room tone under the freeze.
* **15.60-25.60 montage**: every strike is cut on its frame with a punch-in (6.5% on kicks and knees, 2.2% on punches) and a camera shake on the heavy ones (about 15 px and 0.45 degrees, decaying in roughly 75 ms). No slow motion, so the pace builds into the finale.

## Every strike (sync points for cuts, zooms, text and sound)

| Out time | Shot | Type | Source | On-screen |
|---|---|---|---|---|
| 00.40 | hook | kick | A 9.300 |  |
| 02.10 | combo1 | punch | A 2.615 | JAB |
| 02.40 | combo1 | punch | A 2.905 | CROSS |
| 02.80 | combo1 | punch | A 3.320 | BODY |
| 03.40 | combo1 | kick | A 3.905 | RIGHT KICK |
| 04.10 | b_knee | punch | B 2.440 |  |
| 04.80 | b_knee | knee | B 3.230 |  |
| 05.80 | combo2 | punch | A 13.580 | JAB |
| 06.60 | combo2 | punch | A 14.295 | CROSS |
| 07.20 | combo2 | kick | A 14.880 | RIGHT KICK |
| 08.40 | b_round | kick | B 10.780 | BODY KICK |
| 09.80 | freeze | kick | A 12.320 |  |
| 11.20 | split | kick | A + B |  |
| 11.20 | split | kick | A + B |  |
| 12.40 | split | kick | A + B |  |
| 12.40 | split | kick | A + B |  |
| 13.60 | bodykick | kick | A 17.270 |  |
| 14.80 | teep | teep | B 25.400 |  |
| 16.00 | m_a_kick | kick | A 1.190 |  |
| 16.80 | m_b_kick | kick | B 13.760 |  |
| 17.40 | m_a_punch | punch | A 18.860 |  |
| 18.00 | m_a_punch | punch | A 19.395 |  |
| 18.80 | m_b_cross | punch | B 15.340 |  |
| 19.40 | m_b_punch2 | punch | B 21.655 |  |
| 20.00 | m_b_punch2 | punch | B 22.340 |  |
| 20.60 | m_a_knee | knee | A 23.915 |  |
| 21.20 | m_b_punch | punch | B 40.630 |  |
| 21.80 | m_b_punch | punch | B 41.185 |  |
| 22.20 | m_b_punch | punch | B 41.520 |  |
| 22.60 | m_a_combo | punch | A 7.690 |  |
| 23.20 | m_a_combo | punch | A 8.385 |  |
| 23.60 | m_a_combo | punch | A 8.745 |  |
| 24.20 | m_b_kick2 | kick | B 29.225 |  |
| 25.00 | m_b_kick3 | kick | B 30.930 |  |
| 26.40 | spin | kick | A 25.520 | SPINNING BACKFIST |
| 27.60 | spin | punch | A 26.100 |  |

## Always-on graphics

* **Strike counter** (top right, 2.00-28.25): "STRIKES" with a two-digit count that pops red and scales 1.22x on every strike, plus a thin "RD 1" bar that fills across the reel. The hook kick isn't counted; it reaches 35 at the backfist follow-up.
* **Type:** Anton (OFL, `fonts/`) for keywords, hook and closer; Inter Display Black/SemiBold for labels. One accent colour, #E8261C, pulled from the red pads and the indoor LED strips.

## Picture

* **Clip A:** light stabilisation. Camera motion is tracked on background features with the people masked out, and 60% of the jitter is removed (capped at 24 px and 0.7 degrees), so the handheld energy stays. A 1.10x reframe follows both fighters. Grade: warm daylight (B -6%, R +5.5%), an S-curve for contrast, 107% saturation.
* **Clip B:** each used frame's action band (rows 170-710) is upscaled 4x with Real-ESRGAN (realesr-general-x4v3). A virtual camera follows both fighters' pose boxes (window 250-300 source px wide). Grade: the red cast is cancelled (R -8.5%, B +10%), then the same warm S-curve as A so the skin tones match. Strongly saturated reds (LED strips, ropes) are masked and kept, even boosted, as the mood accent.
* **Slow motion:** optical-flow frame interpolation (DIS) whenever the playback rate is below 90%, and on every Clip B frame (24 > 30 fps).
* **Rotoscoping:** U2-Net human segmentation per frame, edge-refined with a guided filter. The keyword is composited behind the matte.
* **Finish:** soft vignette and fine grain over everything, so both cameras sit in one look.

## Sound

* **Music:** an original phonk / Thai-percussion beat synthesized in `audio.py` at 150 BPM in E minor. 808 sub-bass with glides, an 808-style cowbell riff, half-time clap, hats with 16th rolls, Thai *ching/chap* finger cymbals on 2 and 4 and *klong* drum slaps. It drops on the smash cut at 2.00, goes muffled over the freeze, doubles the hats in the montage, cuts out for the spin and thins out under the closer.
* **Pad cracks:** the real crack is lifted from the clip at each strike's transient, run through a transient shaper, a 1.8-5.5 kHz presence boost and saturation, and layered with a short synthetic snap. Heavy strikes add a sub hit (120 > 42 Hz). Slow-motion heavies add a whoosh into contact and a short reverb tail; the hook, freeze and spin add a low boom.
* **Ambience:** the real gym sound follows the picture's time remap, so it is pitched down and pulled back in slow motion. It has a 6 ms fade at every splice and room tone under the freeze.
* **Ducking:** the music dips 55% under heavy strikes and 32% under punches (8 ms attack, 160-260 ms release).
