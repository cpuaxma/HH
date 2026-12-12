import {useSeconds} from '../design/time';
import {ramp, EASE} from '../design/motion';
import {FONTS} from '../design/palette';
import {SAFE, SUBTITLES} from '../timeline';

const FADE = 0.18;
/** Lower-third block: bottom edge sits just above the bottom 15% kept free for platform UI. */
const BLOCK = {top: 1170, bottom: SAFE.bottom - 34};

/** Consecutive chunks that share a pill keep one continuous pill (no flicker). */
const PILLS = SUBTITLES.reduce<{t0: number; t1: number; text: string}[]>((acc, c) => {
  if (!c.pill) return acc;
  const last = acc[acc.length - 1];
  if (last && last.text === c.pill && c.t0 - last.t1 < 0.15) last.t1 = c.t1;
  else acc.push({t0: c.t0, t1: c.t1, text: c.pill});
  return acc;
}, []);

/** Arabic RTL subtitles, chunked, fading in and out, with the English term in a frosted-glass pill. */
export const Subtitles: React.FC = () => {
  const t = useSeconds();
  const chunk = SUBTITLES.find((c) => t >= c.t0 && t < c.t1);
  const pill = PILLS.find((p) => t >= p.t0 && t < p.t1);
  const stripOn = Math.max(...SUBTITLES.map((c) => Math.min(ramp(t, c.t0 - 0.3, c.t0), 1 - ramp(t, c.t1, c.t1 + 0.5))));

  const tIn = chunk ? ramp(t, chunk.t0, chunk.t0 + FADE, EASE.out) : 0;
  const tOut = chunk ? ramp(t, chunk.t1 - FADE, chunk.t1, EASE.in) : 0;
  const op = tIn * (1 - tOut);
  const pIn = pill ? ramp(t, pill.t0 + 0.06, pill.t0 + 0.06 + FADE, EASE.out) : 0;
  const pOut = pill ? ramp(t, pill.t1 - FADE, pill.t1, EASE.in) : 0;
  const pop = pill ? pIn * (1 - pOut) : 0;

  return (
    <>
      {/* soft dark strip for readability; fades out before the bottom UI zone */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: BLOCK.top - 120,
          height: SAFE.bottom - BLOCK.top + 200,
          background:
            'linear-gradient(180deg, rgba(5,8,22,0) 0%, rgba(5,8,22,0.62) 32%, rgba(5,8,22,0.62) 72%, rgba(5,8,22,0) 100%)',
          opacity: stripOn,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          width: SAFE.right - SAFE.left,
          top: BLOCK.top,
          height: BLOCK.bottom - BLOCK.top,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 22,
        }}
      >
        {chunk ? (
          <div
            dir="rtl"
            lang="ar"
            style={{
              fontFamily: FONTS.arabic,
              fontWeight: 700,
              fontSize: 62,
              lineHeight: 1.42,
              color: '#fff',
              textAlign: 'center',
              textWrap: 'balance',
              textShadow: '0 4px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)',
              opacity: op,
              transform: `translateY(${(1 - tIn) * 16 - tOut * 10}px)`,
              filter: op < 0.999 ? `blur(${(1 - op) * 6}px)` : undefined,
              padding: '0 12px',
            }}
          >
            {chunk.text}
          </div>
        ) : null}
        <div
          style={{
            height: 58,
            display: 'flex',
            alignItems: 'center',
            opacity: pop,
            transform: `scale(${0.9 + 0.1 * pop})`,
          }}
        >
          {pill ? (
            <div
              dir="ltr"
              style={{
                fontFamily: FONTS.ui,
                fontWeight: 700,
                fontSize: 30,
                letterSpacing: 0.5,
                color: '#FFF4D2',
                padding: '7px 28px 9px',
                borderRadius: 999,
                background: 'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0.08))',
                border: '1.5px solid rgba(255,255,255,0.42)',
                backdropFilter: 'blur(14px)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.4)',
              }}
            >
              {pill.text}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
};
