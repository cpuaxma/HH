# Voice-over script (Arabic, MSA, news tone)

Record as one file, `public/voiceover.mp3`, starting at 0:00. The windows match the scenes. Small drift is fine; retime `SUBTITLES` in `src/config.ts` to the final take.

| Window | Scene | Line |
|---|---|---|
| 0:00–0:05 | Hook | هل تعلم أن وول ستريت لم تعد تنام؟ |
| 0:05–0:14 | The change | من الآن، أصبحت الأسهم الأميركية متاحة للتداول لمدة 23 ساعة يوميًا، على مدار 5 أيام أسبوعيًا، في بورصتي ناسداك وNYSE Arca. |
| 0:14–0:21 | The pause | ويتوقف التداول ساعة واحدة فقط يوميًا: من الساعة 8:00 مساءً حتى 9:00 مساءً بتوقيت نيويورك. |
| 0:21–0:30 | What changes | فماذا يتغير بالنسبة للمتداولين؟ مرونة أكبر: يمكنك التفاعل مع الأخبار والتقارير الاقتصادية فور صدورها، دون انتظار جرس الافتتاح. |
| 0:30–0:38 | Caution | لكن انتبه: ففي ساعات التداول الممتدة قد تقل السيولة، وقد تتسع فروق الأسعار، وتزداد حدة التقلبات. |
| 0:38–0:42 | Risk management | لذلك، إدارة المخاطر وحجم الصفقة ووقف الخسارة أهم من أي وقت مضى. |
| 0:42–0:45 | CTA | تابع Miran Gold للمزيد من المحتوى التعليمي عن الأسواق المالية. الرابط في البايو. |

Pronounce "Miran Gold" in English. The 0:38–0:45 lines are tight; if the take runs long, lengthen the `risk`/`cta` scenes in `src/config.ts` (the total may go up to 50 s).
