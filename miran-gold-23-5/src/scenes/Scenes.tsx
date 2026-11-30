import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, EASE, FONTS, GOLD_GRADIENT, LAYOUT, SPRING} from '../brand';
import {LAUNCH_LOCAL, LOCAL_LABEL, NIGHT_LOCAL} from '../data';
import {clamp01, hexA, life, ramp, track} from '../lib/anim';
import {SHOTS, goldRing, mergedRing, stocksRing, type ShotId} from '../timeline';
import {ringPoint} from '../components/HourRing';
import {AnchoredPill, NewsPin, RidingPills} from '../components/ChartPills';
import {ArabicWordReveal, EyebrowLabel, HeroNumber, SourceLine, TextBlock, UpDownChip} from '../components/Text';
import {DayPills, LiveClockPill, LogoDisc, SplitFlapDate} from '../components/Widgets';

const E = EASE.enter;
const active = (f: number, id: ShotId, pre = 12, post = 14) => f >= SHOTS[id][0] - pre && f <= SHOTS[id][1] + post;
const push = (f: number, id: ShotId) => 0.03 * clamp01((f - SHOTS[id][0]) / (SHOTS[id][1] - SHOTS[id][0]));

/** Stack children in one grid cell (for captions that replace each other in place). */
const Slot: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{display: 'grid', width: '100%'}}>
    {React.Children.map(children, (c) => (
      <div style={{gridArea: '1 / 1'}}>{c}</div>
    ))}
  </div>
);

/** Positions children at a ring's centre, scaled with it. */
const AtRing: React.FC<{x: number; y: number; scale: number; children: React.ReactNode; opacity?: number}> = ({x, y, scale, children, opacity = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, opacity}}>
    <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(-50%, -50%) scale(${scale})`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {children}
    </div>
  </div>
);

/* ================================================================== */
/* Ring-centre content for the stocks ring, S1 -> S4 (one continuous object = match-cuts) */
/* ================================================================== */
export const StocksCenter: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f > SHOTS.s4[1] + 10) return null;
  const s = stocksRing(f);

  // S1 count-up 6.5 -> 16 -> 23 (value never overshoots; the scale does)
  const v = track(f, [[4, 0], [30, 6.5, E], [60, 6.5], [90, 16, E], [120, 16], [150, 23, E]]);
  const countStr = v <= 6.51 ? v.toFixed(1) : String(Math.max(7, Math.round(v))); // 6.5 holds until the count moves on
  const lands = [30, 90, 150, 480];
  const L = lands.filter((x) => x <= f).pop();
  const k = L === undefined ? 1 : (f - L) / 22;
  const pop = k < 1 ? 1 + 0.13 * Math.sin(k * Math.PI) * (1 - 0.4 * k) : 1;

  // S3: 23 -> "24" (rumour) -> strike -> 23
  const strike = ramp(f, 428, 446, E);
  const flip = (a: number) => clamp01((f - a) / 6) * 90; // 6-frame half-flip
  let numeral = countStr;
  let tone: 'gold' | 'white' = 'gold';
  let rotX = 0;
  if (f >= 380 && f < 386) rotX = flip(380);
  else if (f >= 386 && f < 480) {
    numeral = '24';
    tone = 'white';
    rotX = f < 392 ? 90 - flip(386) : f >= 474 ? flip(474) : 0;
  } else if (f >= 480) {
    numeral = '23';
    rotX = f < 486 ? 90 - flip(480) : 0;
  }

  // S4: number makes way for the clock
  const numOut = ramp(f, 572, 588, EASE.exit);
  const sheen = s.sheen;

  const subLabels: [string, number, number][] = [
    ['الجلسة العادية', 8, 62],
    ['مع التداول الممتد', 64, 122],
    ['من ٦ ديسمبر', 124, 178],
  ];

  return (
    <>
      <AtRing x={s.x} y={s.y} scale={s.scale} opacity={1 - numOut}>
        <div style={{transform: `perspective(900px) rotateX(${rotX}deg) scale(${pop})`, position: 'relative'}}>
          <HeroNumber value={numeral} size={196} tone={tone} sheen={sheen} style={{marginTop: -18}} />
          {/* red strike over the rumour */}
          {numeral === '24' && (
            <svg width={300} height={200} style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -55%)', overflow: 'visible'}}>
              <line x1={20} y1={150} x2={20 + 260 * strike} y2={150 - 110 * strike} stroke={COLORS.red} strokeWidth={14} strokeLinecap="round" />
              <line x1={20} y1={150} x2={20 + 260 * strike} y2={150 - 110 * strike} stroke={COLORS.red} strokeWidth={30} strokeOpacity={0.35} strokeLinecap="round" />
            </svg>
          )}
        </div>
        <div dir="rtl" style={{fontFamily: FONTS.ar, fontWeight: 700, fontSize: 38, color: COLORS.text, marginTop: -6}}>
          ساعة
        </div>
        <div style={{position: 'relative', height: 36, width: 320}}>
          {subLabels.map(([t, a, b]) => (
            <div key={t} dir="rtl" style={{position: 'absolute', inset: 0, textAlign: 'center', fontFamily: FONTS.ar, fontWeight: 500, fontSize: 24, color: COLORS.slate, opacity: life(f, a, b, 8, 8)}}>
              {t}
            </div>
          ))}
        </div>
      </AtRing>
      {/* S4 clock */}
      {f >= 584 && (
        <AtRing x={s.x} y={s.y + 6} scale={0.8} opacity={1 - ramp(f, 768, 784, EASE.exit)}>
          <LiveClockPill start={588} etFrom={21 * 60} etTo={28 * 60} tickFrom={600} tickTo={752} />
        </AtRing>
      )}
      {/* S3 gap callout */}
      {active(f, 's3') && <GapCallout />}
      {/* S4 night band edge labels */}
      {active(f, 's4') && <NightEdges />}
      {void fps}
    </>
  );
};

const GapCallout: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = stocksRing(f);
  const a = ringPoint(s, 20.5, 14);
  const b = {x: 300, y: 760};
  const o = life(f, 404, 566, 10, 12);
  const pop = spring({frame: f - 408, fps, config: SPRING.pill});
  const draw = ramp(f, 404, 420);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <line x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * draw} y2={a.y + (b.y - a.y) * draw} stroke={COLORS.red} strokeWidth={2.5} strokeDasharray="6 8" />
        <circle cx={a.x} cy={a.y} r={7} fill={COLORS.red} />
      </svg>
      <div
        dir="rtl"
        style={{
          position: 'absolute',
          left: b.x,
          top: b.y,
          transform: `translate(-50%, -100%) scale(${pop})`,
          transformOrigin: '50% 100%',
          padding: '12px 24px',
          borderRadius: 999,
          background: 'rgba(40,10,18,0.78)',
          border: `1.5px solid ${hexA(COLORS.red, 0.7)}`,
          boxShadow: `0 0 26px ${hexA(COLORS.red, 0.3)}`,
          fontFamily: FONTS.ar,
          fontWeight: 600,
          fontSize: 28,
          color: COLORS.text,
          whiteSpace: 'nowrap',
          display: 'flex',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <bdi dir="ltr" style={{fontFamily: FONTS.en, fontWeight: 600, fontSize: 26, color: '#FFB3B5'}}>8–9 PM ET</bdi>
        <span style={{color: COLORS.slate}}>·</span>
        <span>استراحة صيانة يومية</span>
      </div>
    </div>
  );
};

const NightEdges: React.FC = () => {
  const f = useCurrentFrame();
  const s = stocksRing(f);
  const o = life(f, 604, 772, 12, 12);
  const lab = (h: number, t: string) => {
    const p = ringPoint(s, h, 74);
    return (
      <bdi
        dir="ltr"
        style={{
          position: 'absolute',
          left: p.x,
          top: p.y,
          transform: 'translate(-50%, -50%)',
          fontFamily: FONTS.en,
          fontWeight: 600,
          fontSize: 26,
          color: '#E6EAFF',
          padding: '6px 14px',
          borderRadius: 999,
          background: 'rgba(11,24,56,0.75)',
          border: `1px solid ${hexA(COLORS.stocks, 0.6)}`,
        }}
      >
        {t}
      </bdi>
    );
  };
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      {lab(21, '9 PM')}
      {lab(4, '4 AM')}
    </div>
  );
};

/* ================================================================== */
/* Headlines + footnotes per shot */
/* ================================================================== */
export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {active(f, 's1', 0) && (
        <TextBlock push={push(f, 's1')}>
          <EyebrowLabel text="NASDAQ" start={4} exit={168} tone="stocks" />
          <ArabicWordReveal text="الأسهم الأمريكية… / *23_ساعة* في اليوم" start={14} exit={166} />
        </TextBlock>
      )}
      <SourceLine text="في بورصة ناسداك" start={40} end={176} />

      {active(f, 's2') && (
        <TextBlock push={push(f, 's2')}>
          <ArabicWordReveal text="ابتداءً من ٦ ديسمبر، / لن يتوقف تداول الأسهم *ليلاً*." start={190} exit={348} size={54} />
          <ArabicWordReveal text={`[9:00 PM ET] · الاثنين [${LAUNCH_LOCAL}] ${LOCAL_LABEL}`} start={246} exit={348} size={34} weight={500} color={COLORS.slate} />
        </TextBlock>
      )}
      {active(f, 's2') && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 1076, display: 'flex', justifyContent: 'center'}}>
          <div style={{transform: 'translateY(-50%)', opacity: 1 - ramp(f, 348, 364, EASE.exit)}}>
            <SplitFlapDate start={194} />
          </div>
        </div>
      )}
      <SourceLine text="المصدر: [Nasdaq] · نوفمبر [2026]" start={200} end={562} />
      <AnchoredPill u={240} label="NASDAQ" tone="stocks" until={1000} />
      <AnchoredPill u={300} label="23/5" tone="stocks" until={1000} />

      {active(f, 's3') && (
        <TextBlock push={push(f, 's3')}>
          <ArabicWordReveal text="ليست 24_ساعة كما يُشاع… / بل *23_ساعة*، مع توقف يومي لساعة." start={368} exit={560} size={48} />
        </TextBlock>
      )}

      {active(f, 's4') && (
        <TextBlock push={push(f, 's4')}>
          <EyebrowLabel text="NIGHT SESSION" start={576} exit={768} tone="stocks" />
          <ArabicWordReveal text="جلسة ليلية جديدة: *[9 PM – 4 AM ET]*" start={584} exit={768} accent="stocks" />
          <ArabicWordReveal text={`أي [${NIGHT_LOCAL}] ${LOCAL_LABEL}`} start={624} exit={768} size={40} weight={500} color={hexA(COLORS.text, 0.85)} />
        </TextBlock>
      )}
      <SourceLine text="ناسداك: حتى [3:55] صباحاً" start={604} end={772} />

      {active(f, 's5') && (
        <TextBlock push={push(f, 's5')}>
          <EyebrowLabel text="XAU/USD" start={788} exit={1040} tone="gold" />
          <Slot>
            <ArabicWordReveal text="أما الذهب، / *فقد سبقهم بسنوات.*" start={794} exit={890} />
            <ArabicWordReveal text="يُتداول الذهب (عقود_[COMEX]) / نحو *23_ساعة* يومياً، / 5_أيام أسبوعياً." start={898} exit={1040} size={56} />
          </Slot>
        </TextBlock>
      )}
      {active(f, 's5') && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 690, opacity: life(f, 880, 1046, 1, 14)}}>
          <DayPills start={900} every={15} />
        </div>
      )}
      <SourceLine text="المصدر: [CME Group]" start={806} end={1042} />
      <AnchoredPill u={846} label="XAU/USD" tone="gold" until={1050} />

      {active(f, 's6') && (
        <TextBlock push={push(f, 's6')}>
          <Slot>
            <ArabicWordReveal text="أصبح أي خبر ليلي يحرّك / *الأسهم والذهب معاً*." start={1058} exit={1206} lead={<UpDownChip dir="up" />} />
            <ArabicWordReveal text="لكن السيولة ليلاً أقل… / ما يعني *تقلبات_أكبر* / وفروق أسعار أوسع." start={1218} exit={1370} lead={<UpDownChip dir="down" />} />
          </Slot>
        </TextBlock>
      )}
      <NewsPin u={1080} until={1372} />
      <RidingPills from={1062} to={1372} />
      {active(f, 's6') && <IllustrativeTag />}
      <SourceLine text="حسب الوسيط · المصدر: [FINRA Rule 2265]" start={1240} end={1372} />

      {active(f, 's7') && (
        <TextBlock push={push(f, 's7')}>
          <ArabicWordReveal text="لم يعد الليل *للذهب وحده*… / راقب تحركات الأسهم أيضاً." start={1390} exit={1580} />
        </TextBlock>
      )}
    </>
  );
};

const IllustrativeTag: React.FC = () => {
  const f = useCurrentFrame();
  const o = life(f, 1090, 1372, 12, 12);
  return (
    <div
      dir="rtl"
      style={{
        position: 'absolute',
        left: 84,
        top: 1318,
        opacity: o,
        padding: '6px 16px',
        borderRadius: 999,
        border: `1px solid ${hexA(COLORS.slate, 0.6)}`,
        fontFamily: FONTS.ar,
        fontWeight: 500,
        fontSize: 22,
        color: COLORS.slate,
        background: 'rgba(6,11,26,0.5)',
      }}
    >
      توضيحي
    </div>
  );
};

/* ================================================================== */
/* Gold ring centre (S5), ring labels (S5/S7), merge glow (S7) */
/* ================================================================== */
export const GoldCenter: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 790 || f > 1076) return null;
  const g = goldRing(f);
  const s = stocksRing(f);
  return (
    <>
      <AtRing x={g.x} y={g.y} scale={g.scale}>
        <HeroNumber value="23" size={196} tone="gold" sheen={g.sheen} style={{marginTop: -18}} />
        <div dir="rtl" style={{fontFamily: FONTS.ar, fontWeight: 700, fontSize: 38, color: COLORS.text, marginTop: -6}}>
          ساعة
        </div>
        <div dir="ltr" style={{fontFamily: FONTS.en, fontWeight: 600, fontSize: 22, color: COLORS.slate, letterSpacing: '0.12em', marginTop: 6}}>
          5–6 PM ET <span style={{opacity: 0.7}}>BREAK</span>
        </div>
      </AtRing>
      <RingTag x={s.x} y={s.y + (LAYOUT.ringR + 40) * s.scale + 26} label="NASDAQ" tone="stocks" o={life(f, 812, 1044, 12, 10)} />
    </>
  );
};

const RingTag: React.FC<{x: number; y: number; label: string; tone: 'gold' | 'stocks'; o: number}> = ({x, y, label, tone, o}) => (
  <bdi
    dir="ltr"
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: 'translate(-50%, -50%)',
      opacity: o,
      fontFamily: FONTS.en,
      fontWeight: 600,
      fontSize: 22,
      letterSpacing: '0.12em',
      color: tone === 'gold' ? COLORS.gold1 : '#C3CBFF',
      whiteSpace: 'nowrap',
    }}
  >
    {label}
  </bdi>
);

export const MergeLayer: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 1380 || f > 1660) return null;
  const g = goldRing(f);
  const s = stocksRing(f);
  const m = mergedRing(f);
  const tagO = life(f, 1400, 1448, 12, 14);
  const flash = ramp(f, 1526, 1534) * (1 - ramp(f, 1534, 1580));
  const moon = life(f, 1532, 1594, 16, 10);
  return (
    <>
      <RingTag x={g.x} y={g.y + LAYOUT.ringR + 72} label="XAU/USD" tone="gold" o={tagO} />
      <RingTag x={s.x} y={s.y + LAYOUT.ringR + 72} label="NASDAQ" tone="stocks" o={tagO} />
      <div
        style={{
          position: 'absolute',
          left: 540 - 420,
          top: m.y - 420,
          width: 840,
          height: 840,
          borderRadius: '50%',
          background: `radial-gradient(circle, rgba(247,222,140,${0.45 * flash}) 0%, rgba(212,175,55,${0.18 * flash}) 40%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <AtRing x={540} y={m.y} scale={m.scale} opacity={moon}>
        <svg width={120} height={120} viewBox="0 0 120 120" style={{filter: 'drop-shadow(0 0 22px rgba(247,222,140,0.6))'}}>
          <defs>
            <linearGradient id="moon-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={COLORS.gold1} />
              <stop offset="100%" stopColor={COLORS.gold3} />
            </linearGradient>
          </defs>
          <path d="M78 14 A48 48 0 1 0 106 86 A38 38 0 1 1 78 14 Z" fill="url(#moon-g)" />
        </svg>
      </AtRing>
    </>
  );
};

/* ================================================================== */
/* Outro (English) */
/* ================================================================== */
export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < 1610) return null;
  const reveal = ramp(f, 1620, 1654, E);
  const s = spring({frame: f - 1620, fps, config: SPRING.hero});
  const sheen = f >= 1676 && f < 1736 ? (f - 1676) / 60 : f >= 1752 && f < 1800 ? (f - 1752) / 48 : -1;
  const breathe = 1 + 0.012 * Math.sin((f - 1660) / 28);
  const size = 420;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 540 - size / 2,
          top: 800 - size / 2,
          width: size,
          height: size,
          clipPath: `circle(${reveal * 52}% at 50% 50%)`,
          transform: `scale(${(0.9 + 0.1 * s) * breathe}) rotate(${(1 - s) * -30}deg)`,
          opacity: clamp01(reveal * 2),
        }}
      >
        <LogoDisc size={size} sheen={sheen} />
      </div>
      <div style={{position: 'absolute', top: 1062, left: 60, right: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
        <EnglishWordReveal text="Markets barely sleep now." start={1660} size={64} weight={700} />
        <EnglishWordReveal text="Stay ahead with Miran Gold." start={1690} size={46} weight={600} gold />
        <div style={{opacity: ramp(f, 1716, 1736), transform: `translateY(${(1 - ramp(f, 1716, 1736)) * 14}px)`, display: 'flex', alignItems: 'center', gap: 14, marginTop: 10}} dir="ltr">
          <svg width={34} height={34} viewBox="0 0 24 24">
            <path d="M21.5 3.5 L2.8 10.7 c-1 .4 -1 1.4 0 1.7 l4.6 1.4 1.8 5.6 c.3 .8 1 .9 1.6 .4 l2.6 -2.2 4.7 3.5 c.8 .5 1.5 .2 1.7 -.8 L22.9 4.9 c.3 -1.3 -.5 -1.9 -1.4 -1.4 z M9.4 14.3 l8.8 -6.7 -7.1 7.6 -.3 3.2 z" fill={COLORS.gold1} />
          </svg>
          <span style={{fontFamily: FONTS.en, fontWeight: 500, fontSize: 30, color: COLORS.text, opacity: 0.85}}>
            Join us on Telegram · <span style={{color: COLORS.gold1, fontWeight: 600}}>t.me/Mirangold1</span>
          </span>
        </div>
      </div>
    </>
  );
};

const EnglishWordReveal: React.FC<{text: string; start: number; size: number; weight: number; gold?: boolean}> = ({text, start, size, weight, gold}) => {
  const f = useCurrentFrame();
  return (
    <div dir="ltr" style={{fontFamily: FONTS.en, fontWeight: weight, fontSize: size, color: COLORS.text, textAlign: 'center', lineHeight: 1.2, letterSpacing: '-0.01em'}}>
      {text.split(' ').map((w, i) => {
        const t = ramp(f, start + i * 4, start + i * 4 + 26, E);
        return (
          <React.Fragment key={i}>
            <span
              style={{
                display: 'inline-block',
                opacity: t,
                transform: `translateY(${(1 - t) * 24}px)`,
                filter: t < 0.99 ? `blur(${8 * (1 - t)}px)` : undefined,
                ...(gold ? {backgroundImage: GOLD_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent'} : null),
              }}
            >
              {w}
            </span>{' '}
          </React.Fragment>
        );
      })}
    </div>
  );
};
