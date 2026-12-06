# Miran Gold at SVS Egypt 2026 — Instagram Story

`out/miran-gold-svs-egypt-2026-story.mp4`: 14.5 s, 1080×1920, 30 fps, H.264 + AAC 48 kHz, −15.5 LUFS integrated, −1.7 dBTP peak.

## Timeline

Output times. Walkthrough source = the 19 s 1080×1920 expo clip; music is 120 BPM, one beat = 0.5 s.

| Out | Source | Speed | Notes |
|---|---|---|---|
| 0.00–2.75 | SVS sign photo | still, push-in 1.00→1.075 | Warm screen-blend glow from the sign's LED edge and halo, rising slightly. 0.5 s crossfade (2.25–2.75) into the footage, centred on the 2.5 s downbeat. |
| 2.25–5.60 | 1.98–6.33 s | 1.3× | GTC booth and walkway. Ceiling (0–2 s) skipped. |
| 5.50 cut | | | 0.2 s dissolve on beat. Drops the sparse walkway at 6.3–6.8 s. |
| 5.40–7.60 | 6.77–9.63 s | 1.3× | White booths, handshake. |
| 7.50 cut | | | 0.2 s dissolve on beat. Drops the soft, flared section at 9.6–12.2 s. |
| 7.40–14.50 | 12.17–18.93 s, then last frame held | 1.3× | Busy walkway with crowd. |
| 11.60–12.30 | | | Blur-in to a soft, darkened version of the last shot, with a slow 5% push. |
| 12.10–14.50 | | | End frame: Miran Gold logo fades and scales 0.96→1.0, then "ميران جولد" and "MIRAN GOLD". |

**Text:** "ميران جولد في SVS مصر 2026" (IBM Plex Sans Arabic 600, gold gradient), a thin gold rule, and "Miran Gold at SVS Egypt 2026" (Montserrat 500, off-white). It fades in with a 22 px slide-up at 0.9–1.75 s and fades out at 4.9–5.4 s, before the first cut. A soft dark gradient sits under it while it shows. All text sits between y = 1108 and 1471, clear of the top 250 px and bottom 340 px.

**Reframe:** the footage is cropped 800×1422 from x 140, y 470 (1.35×, bottom-weighted) to cut most of the ceiling. Speed changes blend neighbouring frames, so the 1.3× footage doesn't judder.

**Grade:** a gentle S-curve, R ×1.018, B ×0.972 and saturation ×1.05, applied the same way to the photo and the footage.

**Audio:** `scripts/music.py` synthesises an original 120 BPM track in D (G | D A Bm G A | D), so there are no licensing issues. Soft pad and bells play under the opener. Pluck arpeggio, bass, kick, snap and shaker come in at 2.5 s and stop at 12.5 s on a final chord as the logo settles, then fade out from 13.2 s. Under it is the clip's own crowd ambience (source 1.0–15.5 s, band-limited 150 Hz–7 kHz, about −12 dB below the music, faded in and out). The mix is then loudness-normalised to −16 LUFS.

## Rebuild

```
node scripts/text-layers.js                       # needs fonts/ (fontsource ibm-plex-sans-arabic + montserrat) -> layers/*.png
python3 scripts/music.py                          # -> out/music.wav
VID=walkthrough.mp4 IMG=svs-sign.jpg python3 scripts/render.py all out/video_noaudio.mp4
ffmpeg -i out/video_noaudio.mp4 -i out/music.wav -ss 1.0 -t 14.5 -i walkthrough.mp4 -filter_complex \
 "[1:a]aresample=48000[m];[2:a]aresample=48000,highpass=f=150,lowpass=f=7000,volume=0.30,afade=t=in:st=0:d=1.0,afade=t=out:st=11.8:d=2.7[amb];[m][amb]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t 14.5 -movflags +faststart out/miran-gold-svs-egypt-2026-story.mp4
```

Python needs numpy, opencv-python-headless and scipy. Timings are in `SEGS` and `render()` in `scripts/render.py`. The logo comes from `../miran-gold-reel/public/logo.png`.
