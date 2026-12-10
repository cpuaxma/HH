import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {Dust, Glow, LightRays} from '../components/Atmosphere';
import {Layer, Stage, Svg} from '../components/Camera';
import {driftCam, GlassRect, NightBackdrop, pop} from '../components/Kit';
import {COLORS, EASE, FONT, GOLD_GRADIENT} from '../theme';
import {beat, ramp, sec, scene} from '../timing';

const ID = 'copy';
const PHONE = {x: 320, y: 800, w: 440, h: 610};
const CARD_W = 390;
const SLOT0 = PHONE.y + 150;
const SLOT_H = 96;
const FLIGHT = 16;
const SOURCE = {x: 540, y: 560};

type Trade = {at: number; buy: boolean; lot: string; manual: boolean; tapAt: number; copiedAt: number};

const trades = (): Trade[] => {
  const dur = sec(scene(ID).end - scene(ID).start);
  const first = beat(ID, 'firstTrade');
  const every = beat(ID, 'tradeEvery');
  const man = beat(ID, 'toggleManual');
  const auto = beat(ID, 'toggleAuto');
  const out: Trade[] = [];
  for (let k = 0, at = first; at < dur - 24; k++, at = first + k * every) {
    const land = at + FLIGHT;
    const manual = land >= man && land < auto;
    const tapAt = land + 10;
    out.push({
      at,
      buy: random(`buy${k}`) > 0.3,
      lot: ['0.10', '0.25', '0.50', '0.15', '0.30', '0.20', '0.40'][k % 7],
      manual,
      tapAt,
      copiedAt: manual ? tapAt + 2 : land + 4,
    });
  }
  return out;
};
const TRADES = trades();

const isManual = (t: number) => t >= beat(ID, 'toggleManual') && t < beat(ID, 'toggleAuto');

// ---------------------------------------------------------------- master dashboard
const Dashboard: React.FC<{t: number}> = ({t}) => {
  const n = 28;
  const pts = new Array(n).fill(0).map((_, i) => {
    const base = 470 - i * 7.5 - Math.sin(i * 0.9) * 18 - random(`dp${i}`) * 26;
    return [120 + i * (840 / (n - 1)), base] as [number, number];
  });
  const shown = Math.min(n, 4 + t / 4);
  const visible = pts.slice(0, Math.floor(shown));
  const line = visible.map((p) => p.join(',')).join(' ');
  const area = visible.length > 1 ? `${line} ${visible[visible.length - 1][0]},490 120,490` : '';
  const last = visible[visible.length - 1];
  const lastEmit = [...TRADES].reverse().find((tr) => t >= tr.at);
  const rowFlash = lastEmit ? 1 - ramp(t, lastEmit.at, lastEmit.at + 14) : 0;
  return (
    <Svg>
      <defs>
        <linearGradient id={`${ID}-area`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={COLORS.gold} stopOpacity={0.45} />
          <stop offset="1" stopColor={COLORS.gold} stopOpacity={0} />
        </linearGradient>
      </defs>
      <GlassRect x={70} y={190} w={940} h={470} uid={`${ID}-dash`} />
      {/* header */}
      <circle cx={960} cy={232} r={10} fill={COLORS.green} opacity={0.6 + 0.4 * Math.sin(t / 4)} />
      <rect x={760} y={224} width={170} height={16} rx={8} fill="#2c3a5e" />
      <rect x={110} y={224} width={90} height={16} rx={8} fill="#2c3a5e" />
      {[1, 2, 3].map((k) => (
        <line key={k} x1={110} x2={970} y1={260 + k * 58} y2={260 + k * 58} stroke="#fff" strokeOpacity={0.06} />
      ))}
      {area ? <polygon points={area} fill={`url(#${ID}-area)`} /> : null}
      <polyline points={line} fill="none" stroke={COLORS.goldLight} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      {last ? (
        <>
          <circle cx={last[0]} cy={last[1]} r={18} fill={COLORS.gold} opacity={0.3} />
          <circle cx={last[0]} cy={last[1]} r={8} fill={COLORS.goldPale} />
        </>
      ) : null}
      {/* signal rows */}
      <rect x={110} y={515} width={860} height={56} rx={14} fill={COLORS.gold} opacity={0.08 + rowFlash * 0.45} />
      <rect x={110} y={515} width={860} height={56} rx={14} fill="none" stroke={COLORS.goldLight} strokeOpacity={0.2 + rowFlash * 0.8} strokeWidth={2} />
      <circle cx={930} cy={543} r={14} fill={COLORS.gold} />
      <rect x={720} y={535} width={180} height={16} rx={8} fill={COLORS.white} opacity={0.6} />
      <rect x={140} y={531} width={96} height={24} rx={12} fill={COLORS.green} opacity={0.85} />
      <rect x={110} y={585} width={860} height={52} rx={14} fill="#fff" opacity={0.04} />
      <circle cx={930} cy={611} r={12} fill={COLORS.goldDeep} />
      <rect x={740} y={604} width={160} height={14} rx={7} fill="#56627f" />
      <rect x={140} y={600} width={80} height={22} rx={11} fill={COLORS.red} opacity={0.6} />
    </Svg>
  );
};

// ---------------------------------------------------------------- toggle
const Toggle: React.FC<{t: number}> = ({t}) => {
  const man = beat(ID, 'toggleManual');
  const auto = beat(ID, 'toggleAuto');
  const toMan = pop(t, man, {damping: 13, stiffness: 200});
  const toAuto = pop(t, auto, {damping: 13, stiffness: 200});
  const k = toMan - toAuto; // 0 = automatic (right), 1 = manual (left)
  const punch = Math.max(Math.sin(ramp(t, man, man + 10) * Math.PI), Math.sin(ramp(t, auto, auto + 10) * Math.PI));
  const W = 460;
  const H = 104;
  const knobW = W / 2 - 10;
  const label = (text: string, active: number, right: boolean) => (
    <div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        [right ? 'right' : 'left']: 0,
        width: W / 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT.family,
        fontWeight: FONT.black,
        fontSize: 40,
        color: active > 0.5 ? COLORS.ink : COLORS.white,
        opacity: 0.55 + active * 0.45,
      }}
    >
      {text}
    </div>
  );
  return (
    <div
      style={{
        position: 'absolute',
        left: 540 - W / 2,
        top: 685,
        width: W,
        height: H,
        borderRadius: H / 2,
        background: 'linear-gradient(180deg, #1c2847, #0b1226)',
        border: `3px solid ${COLORS.gold}`,
        boxShadow: `0 0 ${30 + punch * 50}px rgba(212,175,55,${0.35 + punch * 0.4}), inset 0 2px 0 rgba(255,255,255,0.15)`,
        transform: `scale(${pop(t, 2, {damping: 14}) * (1 + punch * 0.08)})`,
        direction: 'rtl',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 7,
          right: 7 + k * (W - knobW - 20),
          width: knobW,
          height: H - 20,
          borderRadius: (H - 20) / 2,
          background: GOLD_GRADIENT,
          boxShadow: '0 4px 18px rgba(0,0,0,0.5), 0 0 24px rgba(246,220,133,0.6)',
        }}
      />
      {label('تلقائي', 1 - k, true)}
      {label('يدوي', k, false)}
    </div>
  );
};

// ---------------------------------------------------------------- phone + trade cards
const Check: React.FC<{p: number}> = ({p}) => (
  <svg width={44} height={44} viewBox="0 0 44 44" style={{transform: `scale(${p})`}}>
    <circle cx={22} cy={22} r={20} fill={COLORS.gold} />
    <path d="M 12 23 L 19 30 L 32 15" stroke={COLORS.ink} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Card: React.FC<{tr: Trade; t: number}> = ({tr, t}) => {
  const copied = pop(t, tr.copiedAt, {damping: 10, stiffness: 220});
  const pendingBtn = tr.manual && t < tr.copiedAt;
  const glow = 1 - ramp(t, tr.copiedAt, tr.copiedAt + 14);
  return (
    <div
      style={{
        width: CARD_W,
        height: 82,
        borderRadius: 20,
        background: 'linear-gradient(180deg, #1f2c4f, #121a33)',
        border: `2px solid rgba(246,220,133,${0.25 + (t >= tr.copiedAt ? glow * 0.75 : 0)})`,
        boxShadow: t >= tr.copiedAt ? `0 0 ${glow * 30}px rgba(212,175,55,0.8)` : '0 6px 16px rgba(0,0,0,0.45)',
        display: 'flex',
        alignItems: 'center',
        direction: 'rtl',
        padding: '0 14px',
        gap: 12,
        fontFamily: FONT.family,
      }}
    >
      <div style={{width: 46, height: 46, borderRadius: 23, background: GOLD_GRADIENT, boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.25)'}} />
      <div style={{flex: 1, lineHeight: 1.15}}>
        <div style={{color: COLORS.white, fontWeight: FONT.black, fontSize: 27}}>ذهب</div>
        <div style={{color: COLORS.mute, fontWeight: FONT.bold, fontSize: 20, direction: 'ltr', textAlign: 'right'}}>{tr.lot}</div>
      </div>
      <div
        style={{
          padding: '2px 14px',
          borderRadius: 14,
          background: tr.buy ? 'rgba(53,194,122,0.2)' : 'rgba(240,69,75,0.2)',
          color: tr.buy ? COLORS.green : COLORS.red,
          fontWeight: FONT.black,
          fontSize: 22,
        }}
      >
        {tr.buy ? 'شراء' : 'بيع'}
      </div>
      <div style={{width: 74, display: 'flex', justifyContent: 'center'}}>
        {pendingBtn ? (
          <div
            style={{
              padding: '4px 14px',
              borderRadius: 14,
              background: GOLD_GRADIENT,
              color: COLORS.ink,
              fontWeight: FONT.black,
              fontSize: 22,
              transform: `scale(${1 - 0.15 * Math.sin(ramp(t, tr.tapAt - 3, tr.tapAt + 3) * Math.PI)})`,
            }}
          >
            نسخ
          </div>
        ) : (
          <Check p={copied} />
        )}
      </div>
    </div>
  );
};

const Phone: React.FC<{t: number}> = ({t}) => {
  const enter = pop(t, 0, {damping: 15, stiffness: 120});
  const landed = TRADES.filter((tr) => t >= tr.at + FLIGHT);
  const manual = isManual(t);
  return (
    <AbsoluteFill style={{transform: `translateY(${(1 - enter) * 500}px)`}}>
      {/* body */}
      <div
        style={{
          position: 'absolute',
          left: PHONE.x,
          top: PHONE.y,
          width: PHONE.w,
          height: PHONE.h + 60,
          borderRadius: 56,
          background: 'linear-gradient(135deg, #3b3524, #0d0d12 40%, #2b2618)',
          boxShadow: `0 40px 80px rgba(0,0,0,0.7), 0 0 0 3px ${COLORS.goldDeep}, 0 0 60px rgba(212,175,55,0.25)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: PHONE.x + 14,
          top: PHONE.y + 14,
          width: PHONE.w - 28,
          height: PHONE.h + 32,
          borderRadius: 44,
          background: 'linear-gradient(180deg, #0d1529, #060a16)',
          overflow: 'hidden',
        }}
      >
        <div style={{position: 'absolute', left: '50%', top: 12, width: 100, height: 26, borderRadius: 13, background: '#000', transform: 'translateX(-50%)'}} />
        {/* app header */}
        <div style={{position: 'absolute', top: 56, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10}}>
          <div style={{width: 14, height: 14, borderRadius: 7, background: manual ? COLORS.goldLight : COLORS.green, boxShadow: `0 0 12px ${manual ? COLORS.goldLight : COLORS.green}`}} />
          <bdi dir="ltr" style={{fontFamily: FONT.family, fontWeight: FONT.black, fontSize: 30, backgroundImage: GOLD_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent'}}>
            Miran Gold
          </bdi>
        </div>
        <div style={{position: 'absolute', top: 104, left: 24, right: 24, height: 2, background: 'rgba(246,220,133,0.25)'}} />
      </div>
      {/* landed cards stack: newest on top */}
      {landed.map((tr, idx) => {
        const order = landed.length - 1 - idx;
        const slide = landed
          .slice(idx + 1)
          .reduce((acc, newer) => acc + pop(t, newer.at + FLIGHT, {damping: 16, stiffness: 180}), 0);
        const y = SLOT0 + slide * SLOT_H;
        const fade = 1 - ramp(order, 4, 5);
        if (fade <= 0) return null;
        return (
          <div key={tr.at} style={{position: 'absolute', left: PHONE.x + 25, top: y, opacity: fade}}>
            <Card tr={tr} t={t} />
          </div>
        );
      })}
      {/* cards in flight, with a gold trail */}
      {TRADES.filter((tr) => t >= tr.at && t < tr.at + FLIGHT).map((tr) => {
        const ghosts = [0, 2, 4, 6];
        return ghosts.map((g) => {
          const k = ramp(t - g * 0.6, tr.at, tr.at + FLIGHT, [0, 1], EASE.inOut);
          const x = SOURCE.x + (PHONE.x + 25 + CARD_W / 2 - SOURCE.x) * k - CARD_W / 2;
          const y = SOURCE.y + (SLOT0 + 41 - SOURCE.y) * k - Math.sin(k * Math.PI) * 140 - 41;
          const s = 0.65 + 0.35 * k;
          return (
            <div
              key={`${tr.at}-${g}`}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                transform: `scale(${s}) rotate(${Math.sin(k * Math.PI) * -6}deg)`,
                opacity: g === 0 ? 1 : 0.28 - g * 0.035,
                filter: g === 0 ? 'drop-shadow(0 0 22px rgba(212,175,55,0.8))' : 'blur(3px)',
              }}
            >
              <Card tr={tr} t={t} />
            </div>
          );
        });
      })}
      {/* fingertip tapping "copy" in manual mode */}
      {TRADES.filter((tr) => tr.manual && t > tr.tapAt - 10 && t < tr.tapAt + 12).map((tr) => {
        const inK = ramp(t, tr.tapAt - 10, tr.tapAt - 1, [0, 1], EASE.out);
        const outK = ramp(t, tr.tapAt + 3, tr.tapAt + 12, [0, 1], EASE.in);
        const bx = PHONE.x + 25 + 64;
        const by = SLOT0 + 40;
        const ripple = ramp(t, tr.tapAt, tr.tapAt + 10);
        return (
          <React.Fragment key={`tap${tr.at}`}>
            {ripple > 0 && ripple < 1 ? (
              <div
                style={{
                  position: 'absolute',
                  left: bx - 60 * ripple,
                  top: by - 60 * ripple,
                  width: 120 * ripple,
                  height: 120 * ripple,
                  borderRadius: '50%',
                  border: `4px solid ${COLORS.goldPale}`,
                  opacity: 1 - ripple,
                }}
              />
            ) : null}
            <div
              style={{
                position: 'absolute',
                left: bx - 30 + (1 - inK + outK) * 200,
                top: by + 10 + (1 - inK + outK) * 300,
                width: 64,
                height: 200,
                borderRadius: 32,
                background: '#111725',
                border: `3px solid ${COLORS.goldLight}`,
                boxShadow: '0 0 20px rgba(212,175,55,0.5)',
                transform: 'rotate(-28deg)',
                transformOrigin: '32px 32px',
              }}
            />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

export const Scene03Copy: React.FC = () => {
  const t = useCurrentFrame();
  const dur = sec(scene(ID).end - scene(ID).start);
  const man = beat(ID, 'toggleManual');
  const auto = beat(ID, 'toggleAuto');
  const punch = 0.06 * (Math.exp(-Math.max(0, t - man) / 10) * (t >= man ? 1 : 0) + Math.exp(-Math.max(0, t - auto) / 10) * (t >= auto ? 1 : 0));
  const cam = driftCam(t, dur, {from: 1.04, to: 1.12, fy: 760, seed: 2});
  return (
    <AbsoluteFill>
      <Stage cam={{...cam, zoom: (cam.zoom ?? 1) + punch}}>
        <Layer depth={0.1}>
          <NightBackdrop uid={ID} t={t} horizon={1250} />
        </Layer>
        <Layer depth={0.2}>
          <LightRays x={540} y={-80} angle={90} spread={50} length={1500} count={8} opacity={0.18} seed={`${ID}-top`} />
          <Glow x={540} y={420} r={620} color={COLORS.gold} opacity={0.22} squash={0.6} />
        </Layer>
        <Layer depth={0.35}>
          <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - pop(t, 0, {damping: 16})) * -300}px)`}}>
            <Dashboard t={t} />
          </div>
        </Layer>
        <Layer depth={0.55}>
          <Toggle t={t} />
        </Layer>
        <Layer depth={0.7}>
          <Glow x={540} y={1120} r={420} color={COLORS.gold} opacity={0.25} />
          <Phone t={t} />
        </Layer>
        <Layer depth={1}>
          <Dust seed={`${ID}-dust`} count={45} speed={1.1} />
        </Layer>
      </Stage>
    </AbsoluteFill>
  );
};
