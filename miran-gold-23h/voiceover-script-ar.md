# Voice-over script: Miran Gold, the 23-hour trading day

Arabic (MSA, news-channel tone). Record **one take** for the whole reel, starting at **0:00**, and save it as `public/voiceover.mp3`.

The timecodes are the subtitle windows burned into the current video, so the take lines up with the on-screen text. The same cues are in `voiceover-cues.srt`. Load that file next to the MP4 in any player (VLC, a teleprompter app, Premiere or CapCut) to read along while you record.

## Cue sheet (exact text and timing)

| # | In | Out | Length | Line |
|---|---|---|---|---|
| 1 | 0:00.20 | 0:04.90 | 4.7 s | هل تعلم أن وول ستريت لم تعد تنام؟ |
| 2 | 0:05.15 | 0:08.00 | 2.9 s | من الآن، أصبحت الأسهم الأميركية متاحة للتداول |
| 3 | 0:08.00 | 0:11.10 | 3.1 s | لمدة 23 ساعة يوميًا، على مدار 5 أيام أسبوعيًا، |
| 4 | 0:11.10 | 0:13.90 | 2.8 s | في بورصتي ناسداك و NYSE Arca. |
| 5 | 0:14.15 | 0:16.60 | 2.5 s | ويتوقف التداول ساعة واحدة فقط يوميًا: |
| 6 | 0:16.60 | 0:20.90 | 4.3 s | من الساعة 8:00 مساءً حتى 9:00 مساءً بتوقيت نيويورك. |
| 7 | 0:21.15 | 0:23.30 | 2.2 s | فماذا يتغير بالنسبة للمتداولين؟ |
| 8 | 0:23.30 | 0:26.80 | 3.5 s | مرونة أكبر: يمكنك التفاعل مع الأخبار والتقارير الاقتصادية |
| 9 | 0:26.80 | 0:29.90 | 3.1 s | فور صدورها، دون انتظار جرس الافتتاح. |
| 10 | 0:30.15 | 0:33.90 | 3.8 s | لكن انتبه: ففي ساعات التداول الممتدة قد تقل السيولة، |
| 11 | 0:33.90 | 0:37.90 | 4.0 s | وقد تتسع فروق الأسعار، وتزداد حدة التقلبات. |
| 12 | 0:38.10 | 0:40.50 | 2.4 s | لذلك، إدارة المخاطر وحجم الصفقة ووقف الخسارة |
| 13 | 0:40.50 | 0:41.90 | 1.4 s | أهم من أي وقت مضى. |
| 14 | 0:42.05 | 0:43.90 | 1.9 s | تابع Miran Gold للمزيد من المحتوى التعليمي عن الأسواق المالية. |
| 15 | 0:43.90 | 0:45.00 | 1.1 s | الرابط في البايو. |

## Full script to read (continuous)

> هل تعلم أن وول ستريت لم تعد تنام؟
>
> من الآن، أصبحت الأسهم الأميركية متاحة للتداول لمدة 23 ساعة يوميًا، على مدار 5 أيام أسبوعيًا، في بورصتي ناسداك و NYSE Arca.
>
> ويتوقف التداول ساعة واحدة فقط يوميًا: من الساعة 8:00 مساءً حتى 9:00 مساءً بتوقيت نيويورك.
>
> فماذا يتغير بالنسبة للمتداولين؟ مرونة أكبر: يمكنك التفاعل مع الأخبار والتقارير الاقتصادية فور صدورها، دون انتظار جرس الافتتاح.
>
> لكن انتبه: ففي ساعات التداول الممتدة قد تقل السيولة، وقد تتسع فروق الأسعار، وتزداد حدة التقلبات.
>
> لذلك، إدارة المخاطر وحجم الصفقة ووقف الخسارة أهم من أي وقت مضى.
>
> تابع Miran Gold للمزيد من المحتوى التعليمي عن الأسواق المالية. الرابط في البايو.

## How to say the numbers and names

| Written | Say |
|---|---|
| 23 ساعة | ثلاثٍ وعشرين ساعةً |
| 5 أيام | خمسة أيام |
| 8:00 مساءً | الثامنة مساءً |
| 9:00 مساءً | التاسعة مساءً |
| NYSE Arca | "إن واي إس إي آركا" |
| Miran Gold | in English: "Miran Gold" |

## Timing notes

- **Tight cues:** #3 (the numbers take longer to say than to read), #12–13, and above all **#14–15, the CTA**. The CTA usually needs about 4.5–5 s at a news pace, but it has 3 s.
- **If the take runs long**, don't rush it. Lengthen the timeline in `src/config.ts`:
  - Set `SCENES.cta.end` to 47–48, and move the last two `SUBTITLES` cues with it.
  - The total must stay at 50 s or less.
- **To make it fit the take exactly:** play the recording, note when each line starts, and enter those times as the `SUBTITLES` start/end values. Then run `npm run render`.
