# كيف نشدّ الوجه بالفيلر؟ — filler face-lift reel

A 23.8-second vertical Instagram Reel (1080×1920, 30 fps) edited from a 26-second talking-head clip. A doctor explains the three filler zones that lift the face. The reel is built in Remotion and layers the footage:

```
graded footage  →  BEHIND: oversized keywords, photos, diagrams  →  her cut-out (per-frame matte)  →  FRONT: chips, tracked labels, kinetic captions  →  B-roll / recap
```

Photos and keywords sit *between* the wall and the speaker, so they rise from behind her shoulders and slide under her hair. A soft silhouette shadow of her falls on them.

## Render

```
npm install
npx remotion render FillerLift out/filler-lift.mp4 --browser-executable="$REMOTION_BROWSER"
```

The plate frames (`public/plate/`) and `public/voice.wav` are generated, so they are not in git. Rebuild them first with the pipeline below.

## Pipeline (scripts/)

| Step | Command | Output |
|---|---|---|
| 1. Transcript | `python3 scripts/transcribe.py work/audio16k.wav work/transcript.json` | word timestamps (faster-whisper large-v3) |
| 2. Edit | `python3 scripts/edit.py assets/source.mp4 work` | pauses cut, HDR→BT.709, grade, 1.5× Lanczos upscale, cleaned voice, `edl.json` |
| 3. Matte | `ffmpeg -i work/edited_720.mp4 -q:v 1 work/src720/%04d.jpg` then `python3 scripts/matte.py work/birefnet_lite.onnx work/src720 work/mattes` | BiRefNet-lite person matte for every frame (~7 GB RAM, about 1 h on 4 cores) |
| 4. Face track | `python3 scripts/facetrack.py work/face_landmarker.task work/src720 src/data/face.json` | MediaPipe landmarks that the labels follow |
| 5. Plate | `python3 scripts/build_plate.py work/edited_1080.mp4 work/mattes public/plate` | `bg/*.jpg` + `fg/*.webp` (her cut-out, edge-decontaminated) |
| 6. Photos | `python3 scripts/prep_photos.py <commons originals> public/photos` | crops, keyed cutout (see CREDITS.md) |
| 7. SFX | `python3 scripts/make_sfx.py public/sfx` | synthesised whooshes, paper, pops, ticks, chime |

Then `cp work/voice.wav public/`. Models: `onnx-community/BiRefNet_lite-ONNX` (MIT) and MediaPipe `face_landmarker.task`.

**Source note:** the clip is iPhone HDR (HLG, BT.2020). `edit.py` converts the colour matrix to BT.709 before grading. Without that conversion, skin tones clip in the red channel.

## Edit decisions

Pauses removed, every one a jump cut with a reframe (source → edit):

| Source | Edit | Cut |
|---|---|---|
| 0.63–4.10 | 0.00–3.47 | lead-in silence trimmed, hook starts on the first word |
| 4.37–8.50 | 3.47–7.60 | 0.27 s pause |
| 8.83–13.73 | 7.60–12.50 | 0.33 s pause |
| 14.17–17.00 | 12.50–15.33 | 0.43 s pause |
| 17.20–23.10 | 15.33–21.23 | 0.20 s breath |
| 23.43–26.00 | 21.23–23.80 | 0.33 s pause; the silent tail sits under the recap card |

Audio: high-pass 75 Hz, FFT denoise, −2 dB at 250 Hz (boxiness), +2 dB at 3.2 kHz (presence), 2.5:1 compression, loudness normalised to −14 LUFS / −1.5 dBTP. Grade: matrix fix, +4% contrast, +5% saturation, slight warm shift in the mids. There is no skin smoothing.

## Timeline (edited timeline, seconds)

| Time | She says | Camera | Behind her | Front |
|---|---|---|---|---|
| 0.00–1.39 | كيف نشدّ الوجه بالفيلر؟ | slam from 120% to 106%, slow push | **LIFT** (430 px serif) rises behind her head; syringe photo slides up from behind her right shoulder on «بالفيلر» | hook headline: words land on the beat; «بالفيلر؟» in a large ivory pill; impact SFX at 0.00 |
| 1.39–3.37 | فهنا ثلاث مناطق بتشدّ الوجه كلّه | 106→110% | giant **3** behind her hair; Lynch head cutout from behind her left shoulder, markers 1-2-3 pop on temple / cheekbone / jaw (ticks) | captions «ثلاث مناطق» on wine pills |
| 3.37–7.54 | أول منطقة هي الـ Temple Area… lifting للـ Upper Face وبترفع الحاجب | jump cut to wide 100→103.5% | **TEMPLE**; real skull photo with the temporal fossa highlighted, from behind her left shoulder; a lift arrow draws upward on «lifting» | chip **01 الصدغ / TEMPLE AREA**, upper third lit; serif-italic «Temple Area», «Upper Face» |
| 7.54–12.41 | تاني منطقة هي عضمة الخد… lifting للـ Mid Face… Smile Lines | jump cut 109→113%, punch-ins on «lifting» and «Smile Lines» | **CHEEKBONE**; Anatomography skull with the zygoma in green, behind her right shoulder, lift arrow; Sobotta 1906 nasolabial-sulcus engraving at «Smile Lines» | chip **02 عضمة الخد**; tracked label on the cheekbone follows her face |
| 12.41–15.17 | وثالث منطقة هو هذا البوكس اللي رح أرسمه هلّأ | tight jump cut 120→125% on her lower face while she draws | huge **03** on the wall | four tracked corner brackets frame the box she draws (the huge «03» names the zone; the chip **03 البوكس** returns after the B-roll) |
| 15.17–17.39 | اللي كتير بيخسر وزن وحجم مع الوقت | — | **full-screen B-roll** (paper wipes up): marble diptych, youth (right) vs. a Roman veristic portrait (left), a time arrow, the volume meter deflates on «وحجم» | dark captions on paper |
| 17.39–20.01 | فضروري إنّه نعوّض فيه الـ Volume بالكانيولا | wipe back to wide 100→104% | **VOLUME**; blunt-tip cannula technical drawing slides out from behind her head and draws itself on | «Volume» serif; «بالكانيولا» pill |
| 20.01–22.28 | عشان نعطي lifting للـ Lower Face ونخفّف من الـ Jowls | punch-in +6% on «lifting» | **LIFT** returns (bookend), then **JOWLS**; sagging-vectors drawing with a counter lift arrow | tracked label on the jowl |
| 22.28–23.80 | — | plate blurs | — | recap card: 01 Temple Area · 02 Cheekbone · 03 The Box, then «احفظ الفيديو للرجوع إليه», chime |

SFX cues are in `src/Sound.tsx`. Every cue is at least 6 dB under the voice.

## Where things live

- `src/timeline.ts`: every caption word with its time, plus the visual beats. Retime here.
- `src/camera.ts`: per-segment framing, pushes and punch-ins. Tracked overlays use the same transform.
- `src/Reel.tsx`: the layer stack and what appears when.
- `src/components/`: `Plate` (footage + cut-out + shadow), `BehindWord`, `Photo`/`Marker`/`LiftVector`, `Captions`, `ZoneChip`, `TrackedLabel`, `BoxBrackets`, `Cannula`.
- `src/scenes/`: `VolumeBroll`, `Recap`.

## Check before posting

- «نعوّض» (17.9 s): Whisper heard «نعود فيه» twice. «نعوّض فيه الـ Volume» fits the meaning, but confirm it by ear.
- «رح أرسمه» (14.3 s): the first pass heard «هاقرص منه». A second pass with a vocabulary prompt heard «ارسمه», which matches what she does on camera.
- She says «للأوبر فيس» at 6.3 s (upper face, temple) and «Lower Face» at 20.3 s. The hinted re-transcription confirmed the second.
- Image licences and the suggested attribution line are in [CREDITS.md](CREDITS.md).
