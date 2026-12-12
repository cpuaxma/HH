import React from 'react';
import {AbsoluteFill, Img, getStaticFiles, staticFile, useCurrentFrame} from 'remotion';
import {BEATS, CHIP_END, CHIPS, FPS, HEIGHT, PILLS, SPLASHES, WIDTH} from '../timeline';
import {BRAND, CHUNKS} from '../copy';
import {EASE, clamp, ramp, springAt} from '../design/motion';
import {PALETTE} from '../design/palette';

/* Safe area: keep the bottom 15% and the right 12% free for Reels/TikTok UI. */
const SAFE = {left: 64, right: Math.round(WIDTH * 0.12) + 18, bottom: Math.round(HEIGHT * 0.15) + 24};
const TEXT_BOTTOM = HEIGHT - SAFE.bottom; // y where the text block ends
const ARABIC = '"Cairo", "Noto Naskh Arabic", sans-serif';
const GOLD_TEXT = 'linear-gradient(180deg, #FFF8E2 0%, #FFD978 48%, #F2B445 100%)';

const useT = () => useCurrentFrame() / FPS;

/** Headings and the brand line are set in gold; everything else in white. */
const isHeading = (s: string) => /^(أولًا|ثانيًا|ثالثًا|رابعًا)/.test(s);

const renderLine = (text: string) => {
  if (!text.includes(BRAND)) return text;
  const [a, b] = text.split(BRAND);
  return (
    <>
      {a}
      <bdi dir="ltr" style={{fontFamily: '"Cormorant Garamond", serif', fontWeight: 700, fontSize: '1.12em', letterSpacing: 1, backgroundImage: GOLD_TEXT, WebkitBackgroundClip: 'text', color: 'transparent', padding: '0 0.15em'}}>
        {BRAND}
      </bdi>
      {b}
    </>
  );
};

/** Arabic subtitle chunks: fade + rise in, fade + lift out. */
const Subtitles: React.FC<{t: number}> = ({t}) => {
  const active = CHUNKS.filter((c) => t >= c.t0 - 0.02 && t <= c.t1 + 0.02);
  return (
    <>
      {active.map((c) => {
        const kIn = ramp(t, c.t0, c.t0 + 0.28, EASE.out);
        const kOut = ramp(t, c.t1 - 0.2, c.t1, EASE.in);
        const op = kIn * (1 - kOut);
        const y = (1 - kIn) * 26 - kOut * 14;
        const blur = (1 - kIn) * 8 + kOut * 6;
        const heading = isHeading(c.text);
        return (
          <div
            key={`${c.scene}-${c.t0}`}
            dir="rtl"
            style={{
              position: 'absolute',
              left: SAFE.left,
              right: SAFE.right,
              bottom: HEIGHT - TEXT_BOTTOM + 96,
              textAlign: 'center',
              fontFamily: ARABIC,
              fontWeight: 700,
              fontSize: heading ? 74 : 62,
              lineHeight: 1.42,
              color: '#FFFFFF',
              opacity: op,
              transform: `translateY(${y}px)`,
              filter: `blur(${blur}px)`,
              textShadow: '0 3px 16px rgba(0,0,0,0.75), 0 1px 3px rgba(0,0,0,0.9)',
            }}
          >
            {heading ? (
              <span style={{color: '#FFD978', textShadow: '0 0 22px rgba(247,182,64,0.45), 0 3px 14px rgba(0,0,0,0.85), 0 1px 2px rgba(0,0,0,0.9)'}}>{c.text}</span>
            ) : (
              renderLine(c.text)
            )}
          </div>
        );
      })}
    </>
  );
};

/** Frosted glass pill holding the English term, under the Arabic line. */
const GlassPill: React.FC<{label: string; k: number}> = ({label, k}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      padding: '10px 30px 12px',
      borderRadius: 999,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.20), rgba(255,255,255,0.07))',
      border: '1.5px solid rgba(255,236,190,0.45)',
      boxShadow: '0 10px 30px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)',
      backdropFilter: 'blur(16px) saturate(140%)',
      WebkitBackdropFilter: 'blur(16px) saturate(140%)',
      fontFamily: '"Cairo", sans-serif',
      fontWeight: 700,
      fontSize: 36,
      letterSpacing: 1.5,
      color: '#FFF1D2',
      opacity: k,
      transform: `translateY(${(1 - k) * 14}px) scale(${0.92 + 0.08 * k})`,
    }}
  >
    <span style={{width: 10, height: 10, borderRadius: 5, background: PALETTE.gold, boxShadow: `0 0 12px ${PALETTE.gold}`}} />
    {label}
  </div>
);

const Pills: React.FC<{t: number}> = ({t}) => {
  const p = PILLS.find((x) => t >= x.t0 && t <= x.t1);
  if (!p) return null;
  const k = ramp(t, p.t0 + 0.12, p.t0 + 0.42, EASE.out) * (1 - ramp(t, p.t1 - 0.2, p.t1, EASE.in));
  return (
    <div style={{position: 'absolute', left: SAFE.left, right: SAFE.right, bottom: HEIGHT - TEXT_BOTTOM + 8, display: 'flex', justifyContent: 'center'}}>
      <GlassPill label={p.label} k={k} />
    </div>
  );
};

/** Open-loop progress chip: 1/4 ... 4/4, flips to the next number as each scene teases the next. */
const Chip: React.FC<{t: number}> = ({t}) => {
  if (t < CHIPS[0].t0 || t > CHIP_END) return null;
  let idx = 0;
  CHIPS.forEach((c, i) => {
    if (t >= c.t0) idx = i;
  });
  const cur = CHIPS[idx];
  const prev = idx > 0 ? CHIPS[idx - 1] : null;
  const flip = ramp(t, cur.t0, cur.t0 + 0.45, EASE.out);
  const pulse = springAt(t, cur.t0, {damping: 9, stiffness: 160});
  const appear = ramp(t, CHIPS[0].t0, CHIPS[0].t0 + 0.4, EASE.out) * (1 - ramp(t, CHIP_END - 0.35, CHIP_END, EASE.in));
  const glowK = 1 - ramp(t, cur.t0, cur.t0 + 1.2);
  return (
    <div
      style={{
        position: 'absolute',
        top: 196,
        left: SAFE.left,
        zoom: 1.25,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '12px 22px 12px 18px',
        borderRadius: 999,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))',
        border: '1.5px solid rgba(255,236,190,0.38)',
        boxShadow: `0 8px 26px rgba(0,0,0,0.45), 0 0 ${28 * glowK}px rgba(247,182,64,${0.55 * glowK})`,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        opacity: appear,
        transform: `translateY(${(1 - appear) * -20}px) scale(${1 + 0.07 * Math.sin(Math.PI * clamp(pulse))})`,
        transformOrigin: 'left center',
      }}
    >
      <div style={{display: 'flex', gap: 6}}>
        {[1, 2, 3, 4].map((i) => {
          const on = i < cur.index ? 1 : i === cur.index ? flip : 0;
          return (
            <div
              key={i}
              style={{
                width: 26,
                height: 8,
                borderRadius: 4,
                background: `rgba(255,255,255,${0.18 + 0.0 * on})`,
                overflow: 'hidden',
              }}
            >
              <div style={{width: `${on * 100}%`, height: '100%', background: GOLD_TEXT}} />
            </div>
          );
        })}
      </div>
      <div style={{position: 'relative', height: 40, width: 62, overflow: 'hidden', fontFamily: '"Cairo", sans-serif', fontWeight: 800, fontSize: 32, color: '#FFF1D2'}}>
        {prev && flip < 1 && <div style={{position: 'absolute', inset: 0, lineHeight: '40px', transform: `translateY(${-flip * 40}px)`, opacity: 1 - flip}}>{prev.label}</div>}
        <div style={{position: 'absolute', inset: 0, lineHeight: '40px', transform: `translateY(${prev ? (1 - flip) * 40 : 0}px)`, opacity: prev ? flip : 1}}>{cur.label}</div>
      </div>
    </div>
  );
};

/** Gold splash transition (pattern interrupt): gooey molten blobs sweep across the frame. */
const Splash: React.FC<{t: number}> = ({t}) => (
  <>
    {SPLASHES.map((s, si) => {
      const k = (t - s.t + 0.12) / s.dur;
      if (k <= 0 || k >= 1) return null;
      // a molten front sweeps diagonally (bottom-left -> top-right) and covers the frame at mid-point
      const dir = {x: 0.6, y: -0.8};
      const perp = {x: 0.8, y: 0.6};
      const front = -900 + 3300 * EASE.inOut(clamp(k));
      const blobs = Array.from({length: 34}, (_, i) => {
        const r1 = ((i * 7919) % 101) / 101;
        const r2 = ((i * 3571) % 97) / 97;
        const r3 = ((i * 1237) % 89) / 89;
        const along = (i / 33 - 0.5) * 2600 + (r1 - 0.5) * 120;
        const back = -r2 * 900 - (i % 5) * 40;
        const d = front + back;
        const cx = 540 + perp.x * along + dir.x * d;
        const cy = 1500 + perp.y * along + dir.y * d;
        const r = (110 + r3 * 170) * (0.55 + 0.45 * Math.sin(Math.PI * clamp(k * 1.1)));
        return {x: cx, y: cy, r};
      });
      return (
        <svg key={si} width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0}}>
          <defs>
            <filter id={`goo${si}`}>
              <feGaussianBlur in="SourceGraphic" stdDeviation="26" result="b" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 36 -14" result="g" />
              <feComposite in="SourceGraphic" in2="g" operator="atop" />
            </filter>
            <radialGradient id={`gold${si}`} cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#FFF3C8" />
              <stop offset="35%" stopColor="#F7C45C" />
              <stop offset="75%" stopColor="#C98420" />
              <stop offset="100%" stopColor="#7A4A10" />
            </radialGradient>
          </defs>
          <g filter={`url(#goo${si})`}>
            {blobs.map((b, i) => (
              <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={`url(#gold${si})`} />
            ))}
          </g>
        </svg>
      );
    })}
  </>
);

/** Brand lock-up for the CTA: public/logo.png when present, otherwise the English wordmark. */
const Wordmark: React.FC<{t: number}> = ({t}) => {
  const a = BEATS.markForm + 0.45;
  const kIn = ramp(t, a, a + 0.7, EASE.out);
  const kOut = ramp(t, BEATS.meltBack - 0.25, BEATS.meltBack + 0.25, EASE.in);
  const op = kIn * (1 - kOut);
  if (op <= 0.001) return null;
  const sweep = ramp(t, BEATS.sweep, BEATS.sweep + 1.3, EASE.inOut);
  const hasLogo = getStaticFiles().some((f) => f.name === 'logo.png');
  return (
    <div style={{position: 'absolute', top: 1000, left: SAFE.left, right: SAFE.right, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: op, transform: `translateY(${(1 - kIn) * 24}px)`, filter: `blur(${(1 - kIn) * 10 + kOut * 8}px)`}}>
      {hasLogo ? (
        <Img src={staticFile('logo.png')} style={{height: 210, objectFit: 'contain', filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.6))'}} />
      ) : (
        <div style={{position: 'relative'}}>
          <div
            style={{
              fontFamily: '"Cormorant Garamond", serif',
              fontWeight: 700,
              fontSize: 132,
              letterSpacing: 4 + (1 - kIn) * 14,
              backgroundImage: `linear-gradient(105deg, rgba(255,255,255,0) ${sweep * 140 - 30}%, rgba(255,255,255,0.95) ${sweep * 140 - 18}%, rgba(255,255,255,0) ${sweep * 140 - 6}%), ${GOLD_TEXT}`,
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.65)) drop-shadow(0 0 18px rgba(247,182,64,0.35))',
              whiteSpace: 'nowrap',
            }}
          >
            {BRAND}
          </div>
        </div>
      )}
      <div style={{marginTop: 18, height: 3, width: 420 * kIn, background: 'linear-gradient(90deg, rgba(247,196,92,0), #F7C45C, rgba(247,196,92,0))'}} />
    </div>
  );
};

/** Soft dark strip behind the lower-third text for readability. */
const TextScrim: React.FC<{t: number}> = ({t}) => {
  const on = ramp(t, 0.1, 0.4) * (1 - ramp(t, 56.3, 56.8));
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: TEXT_BOTTOM - 520,
        height: 640,
        opacity: on,
        background: 'linear-gradient(180deg, rgba(3,5,12,0) 0%, rgba(3,5,12,0.55) 38%, rgba(3,5,12,0.62) 62%, rgba(3,5,12,0) 100%)',
      }}
    />
  );
};

export const Overlay: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill>
      <TextScrim t={t} />
      <Splash t={t} />
      <Wordmark t={t} />
      <Subtitles t={t} />
      <Pills t={t} />
      <Chip t={t} />
    </AbsoluteFill>
  );
};
