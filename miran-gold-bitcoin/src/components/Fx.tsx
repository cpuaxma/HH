// Shared effects: flash, shockwave ring, spark bursts, particle assembly, and the screen overlays
// (scanlines, vignette, film grain, chromatic glitch bars).
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {C, VIDEO} from '../theme';
import {easeInOut, easeOut, hash, prog} from '../motion';

const W = VIDEO.width;
const H = VIDEO.height;

export const Flash: React.FC<{t: number; at: number; color?: string; dur?: number; peak?: number}> = ({t, at, color = '#ffffff', dur = 0.35, peak = 1}) => {
  const d = t - at;
  if (d < -0.03 || d > dur) return null;
  const k = d < 0 ? (d + 0.03) / 0.03 : Math.pow(1 - d / dur, 2.2);
  return <AbsoluteFill style={{background: color, opacity: k * peak, mixBlendMode: 'screen'}} />;
};

/** An expanding flat ring (on the wet floor) plus a screen-space ring. */
export const Shockwave: React.FC<{t: number; at: number; x: number; y: number; color?: string; dur?: number; flat?: number; maxR?: number}> = ({
  t,
  at,
  x,
  y,
  color = C.cyan,
  dur = 0.9,
  flat = 0.28,
  maxR = 1300,
}) => {
  const d = t - at;
  if (d < 0 || d > dur) return null;
  const k = easeOut(d / dur);
  const r = 40 + maxR * k;
  const a = 1 - d / dur;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <ellipse cx={x} cy={y} rx={r} ry={r * flat} fill="none" stroke={color} strokeWidth={10 * a + 2} opacity={a} style={{filter: `drop-shadow(0 0 14px ${color})`}} />
      <ellipse cx={x} cy={y} rx={r * 0.7} ry={r * 0.7 * flat} fill="none" stroke="#fff" strokeWidth={3} opacity={a * 0.7} />
      <circle cx={x} cy={y} r={r * 0.55} fill="none" stroke={color} strokeWidth={30 * a} opacity={a * 0.18} />
    </svg>
  );
};

type BurstSpec = {at: number; x: number; y: number; count?: number; speed?: number; colors?: string[]; gravity?: number; life?: number; spread?: number; dir?: number; seed?: number};

/** Canvas spark bursts (streaks with gravity). Pass several bursts; each is fully deterministic. */
export const Sparks: React.FC<{t: number; bursts: BurstSpec[]}> = ({t, bursts}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const b of bursts) {
      const life = b.life ?? 0.8;
      const d = t - b.at;
      if (d < 0 || d > life * 1.6) continue;
      const n = b.count ?? 40;
      const cols = b.colors ?? [C.gold, '#ffffff', C.cyan];
      for (let i = 0; i < n; i++) {
        const s = (b.seed ?? 1) * 100 + i;
        const myLife = life * (0.5 + hash(s * 1.7));
        if (d > myLife) continue;
        const spread = b.spread ?? Math.PI * 2;
        const ang = (b.dir ?? -Math.PI / 2) + (hash(s * 3.1) - 0.5) * spread;
        const sp = (b.speed ?? 1400) * (0.3 + hash(s * 5.3));
        const g = b.gravity ?? 2200;
        const px = (tt: number) => b.x + Math.cos(ang) * sp * tt;
        const py = (tt: number) => b.y + Math.sin(ang) * sp * tt + 0.5 * g * tt * tt;
        const t2 = Math.max(0, d - 0.035);
        const a = 1 - d / myLife;
        ctx.strokeStyle = cols[i % cols.length];
        ctx.globalAlpha = a;
        ctx.lineWidth = 2 + 3 * hash(s * 7.9);
        ctx.shadowColor = cols[i % cols.length];
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(px(t2), py(t2));
        ctx.lineTo(px(d), py(d));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }, [t, bursts]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}} />;
};

export type AssembleSpec = {
  at: number; // start time
  dur: number; // flight time
  targets: [number, number][]; // target points in px
  colors?: string[];
  scatter?: number; // start radius around targets' centre
  seed?: number;
  size?: number;
};

/** Holograms assemble from particles: dots fly in from a scattered cloud and land on the target shape. */
export const Assemble: React.FC<{t: number; specs: AssembleSpec[]}> = ({t, specs}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of specs) {
      const d = t - s.at;
      if (d < 0 || d > s.dur + 0.5) continue;
      const cx = s.targets.reduce((a, p) => a + p[0], 0) / s.targets.length;
      const cy = s.targets.reduce((a, p) => a + p[1], 0) / s.targets.length;
      const cols = s.colors ?? [C.cyan, C.magenta, '#ffffff'];
      s.targets.forEach(([tx, ty], i) => {
        const seed = (s.seed ?? 1) * 1000 + i;
        const delay = hash(seed * 1.3) * s.dur * 0.4;
        const k = easeInOut(prog(d, delay, delay + s.dur * 0.6));
        const ang = hash(seed * 2.9) * Math.PI * 2;
        const rad = (s.scatter ?? 600) * (0.4 + hash(seed * 4.1));
        const sx = cx + Math.cos(ang) * rad;
        const sy = cy + Math.sin(ang) * rad;
        // swirl on the way in
        const sw = (1 - k) * 1.2;
        const x0 = sx + (tx - sx) * k;
        const y0 = sy + (ty - sy) * k;
        const x = cx + (x0 - cx) * Math.cos(sw) - (y0 - cy) * Math.sin(sw);
        const y = cy + (x0 - cx) * Math.sin(sw) + (y0 - cy) * Math.cos(sw);
        const fade = d > s.dur ? 1 - (d - s.dur) / 0.5 : Math.min(1, d / 0.12);
        const r = (s.size ?? 3) * (k > 0.98 ? 1.6 : 1);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = cols[i % cols.length];
        ctx.shadowColor = cols[i % cols.length];
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
  }, [t, specs]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}} />;
};

/** Points along a circle / rectangle outline, for Assemble targets. */
export const circlePts = (cx: number, cy: number, r: number, n: number, rings = 1): [number, number][] =>
  Array.from({length: n}, (_, i) => {
    const ring = i % rings;
    const rr = r * (1 - ring * 0.22);
    const a = (i / n) * Math.PI * 2 * rings;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
export const rectPts = (x: number, y: number, w: number, h: number, n: number): [number, number][] =>
  Array.from({length: n}, (_, i) => {
    const p = (i / n) * 2 * (w + h);
    if (p < w) return [x + p, y];
    if (p < w + h) return [x + w, y + p - w];
    if (p < 2 * w + h) return [x + w - (p - w - h), y + h];
    return [x, y + h - (p - 2 * w - h)];
  });

/** Scanlines, vignette and grain over everything. */
export const ScreenOverlay: React.FC<{t: number}> = ({t}) => {
  const frame = Math.floor(t * 60);
  return (
    <>
      <AbsoluteFill
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px)',
          backgroundPosition: `0 ${(t * 40) % 5}px`,
          mixBlendMode: 'multiply',
          opacity: 0.6,
        }}
      />
      {/* a slow rolling brighter band, CRT style */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(140,220,255,0.05) 50%, rgba(255,255,255,0) 100%)`,
          backgroundSize: '100% 420px',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: `0 ${((t * 260) % (H + 420)) - 420}px`,
          mixBlendMode: 'screen',
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile('grain.png')})`,
          backgroundPosition: `${hash(frame) * 512}px ${hash(frame * 1.7) * 512}px`,
          opacity: 0.09,
          mixBlendMode: 'overlay',
        }}
      />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.7) 100%)'}} />
    </>
  );
};

/** Chromatic glitch bars: horizontal cyan/magenta blocks that jitter for a moment. */
export const GlitchBars: React.FC<{t: number; at: number; dur?: number; seed?: number; strength?: number}> = ({t, at, dur = 0.3, seed = 1, strength = 1}) => {
  const d = t - at;
  if (d < 0 || d > dur) return null;
  const step = Math.floor(t * 40);
  const k = (1 - d / dur) * strength;
  const bars = Array.from({length: 9}, (_, i) => {
    const r = hash(step * 7.3 + i * 3.1 + seed);
    if (r < 0.35) return null;
    const y = hash(step * 1.9 + i * 5.7 + seed) * H;
    const h = 8 + hash(step * 2.3 + i) * 90;
    const x = (hash(step + i * 9.1) - 0.5) * 300;
    const col = i % 3 === 0 ? C.cyan : i % 3 === 1 ? C.magenta : '#ffffff';
    return <div key={i} style={{position: 'absolute', left: x, top: y, width: W * (0.4 + r * 0.8), height: h, background: col, opacity: 0.35 * k, mixBlendMode: 'screen'}} />;
  });
  return <AbsoluteFill>{bars}</AbsoluteFill>;
};
