import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {COLORS, FPS, MOVES, Move, YEARS} from '../timeline';
import {SERIF} from '../fonts';

const ease = Easing.inOut(Easing.cubic);
const DIGIT_H = 132;

export function counterAt(t: number): {v: number; move: Move | null; moving: boolean; falling: boolean} {
  let cur: Move | null = null;
  for (const m of MOVES) if (t >= m.at) cur = m;
  if (!cur) return {v: 0, move: null, moving: false, falling: false};
  const p = Math.min(1, (t - cur.at) / cur.dur);
  return {v: cur.from + (cur.to - cur.from) * ease(p), move: cur, moving: p < 1, falling: cur.to < cur.from};
}

// Odometer position of the wheel for place p: it shows floor(v / 10^p) and only rolls to the next digit
// while the wheels below it carry (the last 10% of their turn), so settled values are always crisp.
export const wheelPos = (v: number, p: number) => {
  if (p === 0) return v;
  const q = v / 10 ** p, base = Math.floor(q + 1e-9), frac = q - base;
  return base + Math.max(0, (frac - 0.9) * 10);
};

const Wheel: React.FC<{pos: number; speed: number}> = ({pos, speed}) => {
  const m = ((pos % 10) + 10) % 10;
  return (
    <div style={{height: DIGIT_H, width: 76, overflow: 'hidden', position: 'relative'}}>
      <div style={{transform: `translateY(${-m * DIGIT_H}px)`, filter: `blur(${Math.min(5, speed * 1.4)}px)`}}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
          <div key={i} style={{height: DIGIT_H, lineHeight: `${DIGIT_H}px`, textAlign: 'center'}}>{d}</div>
        ))}
      </div>
    </div>
  );
};
const Sep: React.FC<{c: string}> = ({c}) => <div style={{height: DIGIT_H, lineHeight: `${DIGIT_H}px`, width: c === ',' ? 30 : 64, textAlign: 'center'}}>{c}</div>;

export const Counter: React.FC<{hideAt: number}> = ({hideAt}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const {v, move, moving, falling} = counterAt(t);
  const prev = counterAt(t - 1 / FPS).v;
  const intro = interpolate(t, [0.35, 0.75], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const outro = interpolate(t, [hideAt - 0.3, hideAt], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (intro * outro <= 0) return null;
  const n = Math.max(1, String(Math.floor(v + 1e-6)).length);
  const places = Array.from({length: n}, (_, i) => n - 1 - i);
  const color = falling && moving ? '#e9a38e' : COLORS.goldHi;
  const settled = move && !moving;
  // landing pulse
  const sinceLand = move ? t - (move.at + move.dur) : 99;
  const pulse = sinceLand >= 0 && sinceLand < 0.4 ? 1 + 0.06 * Math.sin((sinceLand / 0.4) * Math.PI) : 1;
  return (
    <AbsoluteFill style={{alignItems: 'center', top: 210, opacity: intro * outro}}>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 44, color: COLORS.goldHi, letterSpacing: 4, marginBottom: 10,
        padding: '2px 26px', borderRadius: 30, background: 'rgba(10,18,32,0.82)', border: `2px solid ${COLORS.ochre}`, fontVariantNumeric: 'lining-nums'}}>{[...YEARS].reverse().find((y) => t >= y.t)!.year}</div>
      <div style={{display: 'flex', direction: 'ltr', padding: '6px 34px', borderRadius: 26, transform: `scale(${pulse})`,
        background: 'linear-gradient(180deg, rgba(15,27,45,0.92), rgba(10,18,32,0.92))', border: `3px solid ${COLORS.ochre}`,
        boxShadow: '0 14px 40px rgba(0,0,0,0.55), inset 0 0 0 7px rgba(200,145,58,0.18)',
        fontFamily: SERIF, fontWeight: 700, fontSize: 118, color, fontVariantNumeric: 'lining-nums tabular-nums',
        textShadow: falling && moving ? 'none' : '0 0 24px rgba(255,205,110,0.35)'}}>
        {settled && move.prefix ? <Sep c={move.prefix} /> : null}
        <Sep c="$" />
        {places.map((p) => (
          <div key={p} style={{display: 'flex'}}>
            <Wheel pos={wheelPos(v, p)} speed={Math.abs(wheelPos(v, p) - wheelPos(prev, p))} />
            {p % 3 === 0 && p > 0 ? <Sep c="," /> : null}
          </div>
        ))}
        {settled && move.suffix ? <Sep c={move.suffix} /> : null}
      </div>
    </AbsoluteFill>
  );
};
