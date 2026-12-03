# Muay Thai pad-work reel: editing timeline

Generated from `edl.py` by `make_timeline.py`. 9:16, 1080x1920, 30 fps, 30.4 s. Grid: 150 BPM, so one beat = 0.4 s and every cut lands on a beat. Times are output (reel) seconds; source times are seconds into each clip.

* **Clip A**: `ac908166-5598cb8d-b4ad-43ad-b96e-10f4bd03a640.mov`, outdoor ring, handheld, 720x1280 at 60 fps.
* **Clip B**: `42715fec-7551be1b-787b-46a8-b8d2-bf923bc1b406.mov`, indoor gym, static wide shot, 478x850 at 24 fps.

Speed is the playback rate between anchors (100% = real time). Every change is eased over about 60 ms, so it reads as a ramp.

## Shot list

| Out | Shot | Source in > out | Speed | Strikes on frame (out time: source time, weight) |
|---|---|---|---|---|
| 00.00-02.00 | hook | A 9.170 > 9.800 | 33% > 32% > 30% | 00.40: 9.300 heavy |
| 02.00-04.00 | a_combo1 | A 2.515 > 4.180 | 100% > 97% > 104% > 98% > 36% > 60% | 02.10: 2.615 light; 02.40: 2.905 light; 02.80: 3.320 light; 03.40: 3.905 heavy |
| 04.00-05.60 | b_strike | B 2.340 > 3.620 | 100% > 113% > 38% > 63% | 04.10: 2.440 light; 04.80: 3.230 heavy |
| 05.60-08.00 | a_combo2 | A 13.400 > 15.260 | 90% > 89% > 98% > 35% > 60% | 06.60: 14.295 light; 07.20: 14.880 heavy |
| 08.00-09.20 | b_kick_slow | B 10.400 > 11.120 | 95% > 35% > 50% | 08.40: 10.780 heavy |
| 09.20-10.80 | freeze | A 11.950 > 12.800 | 96% > 31% > freeze > 37% > 64% | 09.80: 12.320 heavy |
| 10.80-13.20 | split | A 20.42>21.20, 6.59>7.36<br>B 16.00>16.75, 37.64>38.40 | A: 100% > 32% > 63% / 100% > 32% > 60%<br>B: 96% > 34% > 58% / 96% > 34% > 60% | 11.20: kick in both gyms; 12.40: kick in both gyms |
| 13.20-14.40 | a_kick_slow | A 16.870 > 17.620 | 100% > 37% > 49% | 13.60: 17.270 heavy |
| 14.40-15.60 | b_kick_slow2 | B 25.000 > 25.800 | 100% > 38% > 63% | 14.80: 25.400 heavy |
| 15.60-16.40 | m_a_kick | A 0.790 > 1.590 | 100% > 100% | 16.00: 1.190 heavy |
| 16.40-17.20 | m_b_kick | B 13.360 > 14.160 | 100% > 100% | 16.80: 13.760 heavy |
| 17.20-18.40 | m_a_punch | A 18.660 > 19.800 | 100% > 89% > 101% | 17.40: 18.860 light; 18.00: 19.395 light |
| 18.40-19.20 | m_b_punch1 | B 14.940 > 15.740 | 100% > 100% | 18.80: 15.340 light |
| 19.20-20.20 | m_b_punch2 | B 21.455 > 22.540 | 100% > 114% > 100% | 19.40: 21.655 light; 20.00: 22.340 light |
| 20.20-21.00 | m_a_strike | A 23.515 > 24.300 | 100% > 96% | 20.60: 23.915 heavy |
| 21.00-22.40 | m_b_punch3 | B 40.430 > 41.700 | 100% > 92% > 84% > 90% | 21.20: 40.630 light; 21.80: 41.185 light; 22.20: 41.520 light |
| 22.40-23.80 | m_a_combo | A 7.490 > 8.950 | 100% > 116% > 90% > 103% | 22.60: 7.690 light; 23.20: 8.385 light; 23.60: 8.745 light |
| 23.80-24.60 | m_b_kick2 | B 28.825 > 29.620 | 100% > 99% | 24.20: 29.225 heavy |
| 24.60-25.60 | m_b_kick3 | B 30.530 > 31.250 | 100% > 35% > 90% | 25.00: 30.930 heavy |
| 25.60-28.00 | finale | A 24.920 > 26.300 | 95% > 55% > 36% > 57% > 50% | 26.40: 25.520 heavy; 27.60: 26.100 light |
| 28.00-30.40 | grin | A 26.800 > 27.320 | 19% > 27% |  |

## Shot notes

* **00.00 hook**: Slow motion (about 32%) from the chamber into one of the two hardest kicks in the footage (Clip A 9.30). A thin white arc, tracked from the kicking ankle's pose keypoints, traces the foot's path and fades through the slow motion. Shake and 6.5% punch-in on contact at 0.40. Sound: air swell from frame 1, sub drone, pad crack + sub hit + low boom on 0.40.
* **02.00 a_combo1**: Smash cut to full speed on the beat drop (2.00). Three punches at full speed, then the kick ramps to 36% at contact and eases back.
* **04.00 b_strike**: Hard cut to the indoor gym. AI-upscaled (Real-ESRGAN x4) and reframed to a 9:16 window that tracks both fighters, cropping away the empty ceiling and floor. 38% at contact.
* **05.60 a_combo2**: Punch, then a kick at 35% with a pose-tracked arc on the kicking ankle.
* **08.00 b_kick_slow**: Indoor kick at 35% at contact, with an arc traced from pose run on the upscaled frames.
* **09.20 freeze**: The cleanest kick: slow-in to contact, a 2-frame freeze at full extension (9.80-9.87) with one white-frame flash (82% > 45% > 18% > 6%), then 37% slow-out. The music goes muffled for the hold.
* **10.80 split**: Split screen, outdoor ring on top and indoor gym below, divided by a 4 px red line. Two kicks land on the same frame in both gyms, at 11.20 (A 20.82 + B 16.385) and 12.40 (A 6.99 + B 38.025), each slowed to about 33% after contact.
* **13.20 a_kick_slow**: Kick into the kick shield, 37% after contact.
* **14.40 b_kick_slow2**: Indoor kick, 38% at contact.
* **15.60 m_a_kick**: Montage starts: full speed, one cut per beat, switching gyms. Hats go to 16ths.
* **25.60 finale**: The music cuts out (26.00-26.40) under a riser, then a boom, a sub hit and the pad crack land on the low kick toward the camera (26.40), slowed to 36%.
* **28.00 grin**: Closer: the trainer grins into the lens at 19-27% speed with a slow 6% push-in. The beat fades out, then picture fades to black over the last 8 frames.
* **15.60-25.60 montage**: every strike is cut on its frame with a punch-in (6.5% on heavy strikes, 2.2% on punches) and a camera shake on the heavy ones (about 15 px and 0.45 degrees, decaying in roughly 75 ms). No slow motion, so the pace builds into the finale.

## Every strike (sync points for cuts, zooms and sound)

Heavy = kicks and knees (shake, punch-in, sub hit); light = punches.

| Out time | Shot | Weight | Source |
|---|---|---|---|
| 00.40 | hook | heavy | A 9.300 |
| 02.10 | a_combo1 | light | A 2.615 |
| 02.40 | a_combo1 | light | A 2.905 |
| 02.80 | a_combo1 | light | A 3.320 |
| 03.40 | a_combo1 | heavy | A 3.905 |
| 04.10 | b_strike | light | B 2.440 |
| 04.80 | b_strike | heavy | B 3.230 |
| 06.60 | a_combo2 | light | A 14.295 |
| 07.20 | a_combo2 | heavy | A 14.880 |
| 08.40 | b_kick_slow | heavy | B 10.780 |
| 09.80 | freeze | heavy | A 12.320 |
| 11.20 | split | heavy | A + B |
| 11.20 | split | heavy | A + B |
| 12.40 | split | heavy | A + B |
| 12.40 | split | heavy | A + B |
| 13.60 | a_kick_slow | heavy | A 17.270 |
| 14.80 | b_kick_slow2 | heavy | B 25.400 |
| 16.00 | m_a_kick | heavy | A 1.190 |
| 16.80 | m_b_kick | heavy | B 13.760 |
| 17.40 | m_a_punch | light | A 18.860 |
| 18.00 | m_a_punch | light | A 19.395 |
| 18.80 | m_b_punch1 | light | B 15.340 |
| 19.40 | m_b_punch2 | light | B 21.655 |
| 20.00 | m_b_punch2 | light | B 22.340 |
| 20.60 | m_a_strike | heavy | A 23.915 |
| 21.20 | m_b_punch3 | light | B 40.630 |
| 21.80 | m_b_punch3 | light | B 41.185 |
| 22.20 | m_b_punch3 | light | B 41.520 |
| 22.60 | m_a_combo | light | A 7.690 |
| 23.20 | m_a_combo | light | A 8.385 |
| 23.60 | m_a_combo | light | A 8.745 |
| 24.20 | m_b_kick2 | heavy | B 29.225 |
| 25.00 | m_b_kick3 | heavy | B 30.930 |
| 26.40 | finale | heavy | A 25.520 |
| 27.60 | finale | light | A 26.100 |

No text, labels or graphics are on screen: the reel is carried by the cutting, ramps, freeze, arcs and sound.

## Picture

* **Clip A:** light stabilisation. Camera motion is tracked on background features with the people masked out, and 60% of the jitter is removed (capped at 24 px and 0.7 degrees), so the handheld energy stays. A 1.10x reframe follows both fighters. Grade: warm daylight (B -6%, R +5.5%), an S-curve for contrast, 107% saturation.
* **Clip B:** each used frame's action band (rows 170-710) is upscaled 4x with Real-ESRGAN (realesr-general-x4v3). A virtual camera follows both fighters' pose boxes (window 250-300 source px wide). Grade: the red cast is cancelled (R -8.5%, B +10%), then the same warm S-curve as A so the skin tones match. Strongly saturated reds (LED strips, ropes) are masked and kept, even boosted, as the mood accent.
* **Slow motion:** optical-flow frame interpolation (DIS) whenever the playback rate is below 90%, and on every Clip B frame (24 > 30 fps).
* **Finish:** soft vignette and fine grain over everything, so both cameras sit in one look.

## Sound

* **Music:** an original phonk / Thai-percussion beat synthesized in `audio.py` at 150 BPM in E minor. 808 sub-bass with glides, an 808-style cowbell riff, half-time clap, hats with 16th rolls, Thai *ching/chap* finger cymbals on 2 and 4 and *klong* drum slaps. It drops on the smash cut at 2.00, goes muffled over the freeze, doubles the hats in the montage, cuts out before the finale kick and fades over the closer.
* **Pad cracks:** the real crack is lifted from the clip at each strike's transient, run through a transient shaper, a 1.8-5.5 kHz presence boost and saturation, and layered with a short synthetic snap. Heavy strikes add a sub hit (120 > 42 Hz). Slow-motion heavies add a whoosh into contact and a short reverb tail; the hook, freeze and finale add a low boom.
* **Ambience:** the real gym sound follows the picture's time remap, so it is pitched down and pulled back in slow motion. It has a 6 ms fade at every splice.
* **Ducking:** the music dips 55% under heavy strikes and 32% under punches (8 ms attack, 160-260 ms release).
