import React from 'react';
import {C, S, PAGE, PW, PH, W, H} from '../theme';
import {clamp, rnd, rrange} from '../motion';
import {Wash} from './Paper';
import {starPath} from './Fx';

/** Board behind the pages (frame coords). The spine is on the right: an Arabic book. */
export const BOARD = {x: 28, y: 94, w: 1024, h: 1732};

/** The table/space the book lies in: deep indigo with drifting glowing coins far away. */
export const Desk: React.FC<{f: number}> = ({f}) => (
  <div style={{position: 'absolute', inset: 0, background: `radial-gradient(120% 80% at 50% 45%, ${S.indigoMid} 0%, ${C.indigo} 45%, ${S.indigoDeep} 100%)`}}>
    <Wash x={160} y={260} w={700} color={C.teal} opacity={0.12} n={1} />
    <Wash x={940} y={1650} w={800} color={C.gold} opacity={0.12} n={2} />
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      {Array.from({length: 14}, (_, i) => {
        const x = rnd(`dk${i}`) * W;
        const y = (rnd(`dky${i}`) * H - f * rrange(`dks${i}`, 0.2, 0.6) + H * 4) % H;
        const r = rrange(`dkr${i}`, 6, 14);
        const tw = 0.5 + 0.5 * Math.sin(f / 13 + i);
        const gold = i % 2 === 0;
        return (
          <g key={i} transform={`translate(${x} ${y})`} opacity={0.35 + 0.35 * tw}>
            <circle r={r * 2.6} fill={gold ? C.gold : C.teal} opacity={0.18} />
            <circle r={r} fill={gold ? C.gold : C.orange} stroke={gold ? S.goldPale : C.teal} strokeWidth={2} />
          </g>
        );
      })}
    </svg>
  </div>
);

/** Cover board and the gilded page-block edges peeking out under the page. */
export const BookBody: React.FC = () => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="gilt" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={S.goldPale} />
        <stop offset="0.3" stopColor={C.gold} />
        <stop offset="0.6" stopColor={S.goldDark} />
        <stop offset="1" stopColor={S.goldLight} />
      </linearGradient>
    </defs>
    <rect x={BOARD.x + 6} y={BOARD.y + 14} width={BOARD.w} height={BOARD.h} rx={18} fill="#000" opacity={0.35} />
    <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={18} fill={S.indigoDark} stroke={S.goldDark} strokeWidth={3} />
    <rect x={BOARD.x + 8} y={BOARD.y + 8} width={BOARD.w - 16} height={BOARD.h - 16} rx={13} fill="none" stroke={C.gold} strokeWidth={1.5} opacity={0.6} />
    {[
      [-15, 11, 'url(#gilt)'],
      [-11, 8, S.creamShade],
      [-8, 6, 'url(#gilt)'],
      [-4, 3, S.creamDark],
    ].map(([dx, dy, fill], i) => (
      <rect key={i} x={PAGE.x + (dx as number)} y={PAGE.y + (dy as number)} width={PW} height={PH} rx={6} fill={fill as string} />
    ))}
  </svg>
);

/** Shading at the binding (right) and a gold-foil hairline around the page. */
export const PageFinish: React.FC = () => (
  <>
    <div
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: 90,
        height: PH,
        background: 'linear-gradient(270deg, rgba(10,8,30,0.45) 0%, rgba(10,8,30,0.18) 30%, rgba(10,8,30,0) 100%)',
        pointerEvents: 'none',
      }}
    />
    <div style={{position: 'absolute', top: 0, right: 0, width: 4, height: PH, background: 'rgba(255,240,200,0.25)'}} />
    <div style={{position: 'absolute', inset: 0, border: `3px solid ${C.gold}`, borderRadius: 6, opacity: 0.75, boxShadow: `inset 0 0 0 1px ${S.goldPale}55`}} />
  </>
);

// ── page curl ────────────────────────────────────────────────────────────────

type Pt = [number, number];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];

/** Clip a polygon to the half-plane dot(X - m, n) >= 0 (Sutherland-Hodgman, one edge). */
function clipHalf(poly: Pt[], m: Pt, n: Pt): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = dot(sub(a, m), n);
    const db = dot(sub(b, m), n);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/**
 * Geometry of a page being turned from its bottom-left corner toward the spine on the right,
 * at progress e (0..1). Returns, in page coordinates: the part of the old page still lying
 * flat, the folded-over flap (the back of the paper), and the fold line.
 */
export function curl(e: number) {
  const page: Pt[] = [
    [0, 0],
    [PW, 0],
    [PW, PH],
    [0, PH],
  ];
  const c: Pt = [0, PH];
  const p: Pt = [2.08 * PW * e, PH - PH * 0.34 * Math.sin(Math.PI * Math.min(1, e * 1.05))];
  const n = sub(p, c);
  const len = Math.hypot(n[0], n[1]) || 1;
  const nh: Pt = [n[0] / len, n[1] / len];
  const m: Pt = [(c[0] + p[0]) / 2, (c[1] + p[1]) / 2];
  const flat = clipHalf(page, m, nh);
  const lifted = clipHalf(page, m, [-nh[0], -nh[1]]);
  const flap = lifted.map(([x, y]) => {
    const d = dot([x - m[0], y - m[1]], nh);
    return [x - 2 * d * nh[0], y - 2 * d * nh[1]] as Pt;
  });
  return {flat, flap, lifted, m, nh};
}

export const polyCss = (pts: Pt[]) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;
const polySvg = (pts: Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Draws the flap (the back of the turning page) and the shadows it casts. Page coords. */
export const CurlFlap: React.FC<{e: number}> = ({e}) => {
  if (e <= 0 || e >= 1) return null;
  const {flap, lifted, m, nh} = curl(e);
  if (flap.length < 3) return null;
  const L = 260;
  const shadowFar: Pt = [m[0] - nh[0] * 140, m[1] - nh[1] * 140];
  const flapFar: Pt = [m[0] + nh[0] * L, m[1] + nh[1] * L];
  const fade = clamp(Math.min(e, 1 - e) * 8);
  return (
    <svg width={PW} height={PH} viewBox={`0 0 ${PW} ${PH}`} style={{position: 'absolute', left: PAGE.x, top: PAGE.y, overflow: 'visible', pointerEvents: 'none'}}>
      <defs>
        <linearGradient id="curl-shadow" gradientUnits="userSpaceOnUse" x1={m[0]} y1={m[1]} x2={shadowFar[0]} y2={shadowFar[1]}>
          <stop offset="0" stopColor="#0a0820" stopOpacity={0.55 * fade} />
          <stop offset="1" stopColor="#0a0820" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="curl-back" gradientUnits="userSpaceOnUse" x1={m[0]} y1={m[1]} x2={flapFar[0]} y2={flapFar[1]}>
          <stop offset="0" stopColor={S.creamShade} />
          <stop offset="0.12" stopColor={C.cream} />
          <stop offset="0.35" stopColor="#FFFBF0" />
          <stop offset="0.7" stopColor={S.creamDark} />
          <stop offset="1" stopColor={S.creamShade} />
        </linearGradient>
        <filter id="flap-shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx={10} dy={8} stdDeviation={14} floodColor="#0a0820" floodOpacity={0.5} />
        </filter>
      </defs>
      {/* shadow on the newly revealed page, along the fold */}
      <polygon points={polySvg(lifted)} fill="url(#curl-shadow)" />
      {/* the flap itself: back of the paper with curved shading and a gold-foil edge */}
      <polygon points={polySvg(flap)} fill="url(#curl-back)" filter="url(#flap-shadow)" />
      <polygon points={polySvg(flap)} fill="none" stroke={C.gold} strokeWidth={3} strokeLinejoin="round" opacity={0.85} />
    </svg>
  );
};

// ── cover ────────────────────────────────────────────────────────────────────

/** Gold-foil ornament for the cover: double frame with corner flourishes and circuit vines. */
const CoverArt: React.FC<{f: number; ring?: number}> = ({f, ring = 1}) => {
  const w = BOARD.w;
  const h = BOARD.h;
  const corner = (x: number, y: number, sx: number, sy: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} fill="none" stroke={C.gold} strokeWidth={4} strokeLinecap="round">
      <path d="M0 90 Q0 0 90 0" />
      <path d="M22 120 Q22 22 120 22" opacity={0.8} />
      <circle cx={40} cy={40} r={9} fill={C.gold} />
      <path d={starPath(16)} transform="translate(78 78)" fill={S.goldPale} stroke="none" />
    </g>
  );
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
      <rect x={34} y={34} width={w - 68} height={h - 68} rx={22} fill="none" stroke={C.gold} strokeWidth={5} />
      <rect x={50} y={50} width={w - 100} height={h - 100} rx={16} fill="none" stroke={C.gold} strokeWidth={2} opacity={0.7} />
      {corner(64, 64, 1, 1, 0)}
      {corner(w - 64, 64, -1, 1, 1)}
      {corner(64, h - 64, 1, -1, 2)}
      {corner(w - 64, h - 64, -1, -1, 3)}
      {/* faint teal circuit foil */}
      <g fill="none" stroke={C.teal} strokeWidth={3} opacity={0.35 + 0.15 * Math.sin(f / 20)}>
        <path d={`M120 ${h - 300} H260 L320 ${h - 360} H420`} />
        <path d={`M${w - 120} 300 H${w - 260} L${w - 320} 360 H${w - 420}`} />
        <circle cx={420} cy={h - 360} r={8} />
        <circle cx={w - 420} cy={360} r={8} />
      </g>
      {/* the central ring that frames the emblem / logo */}
      <g transform={`translate(${w / 2 - (BOARD.x - BOARD.x)} ${h * 0.385})`} opacity={ring}>
        <circle r={300} fill="none" stroke={C.gold} strokeWidth={4} opacity={0.8} />
        <circle r={318} fill="none" stroke={C.gold} strokeWidth={1.5} strokeDasharray="4 12" opacity={0.7} />
        {Array.from({length: 24}, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return <line key={i} x1={Math.cos(a) * 330} y1={Math.sin(a) * 330} x2={Math.cos(a) * (i % 2 ? 346 : 360)} y2={Math.sin(a) * (i % 2 ? 346 : 360)} stroke={C.gold} strokeWidth={3} />;
        })}
      </g>
    </svg>
  );
};

/** Leather-like front cover surface (indigo with watercolor mottling). */
export const CoverFace: React.FC<{f: number; children?: React.ReactNode; ring?: number}> = ({f, children, ring}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      borderRadius: 18,
      overflow: 'hidden',
      background: `radial-gradient(90% 70% at 45% 38%, ${S.indigoLight} 0%, ${S.indigoMid} 45%, ${C.indigo} 100%)`,
      boxShadow: `inset 0 0 0 3px ${S.goldDark}, inset -26px 0 40px rgba(0,0,0,0.35)`,
    }}
  >
    <Wash x={260} y={420} w={760} color={S.indigoMist} opacity={0.35} n={0} />
    <Wash x={760} y={1300} w={820} color={S.indigoMist} opacity={0.3} n={3} />
    <Wash x={520} y={680} w={640} color={C.gold} opacity={0.1} n={1} />
    <CoverArt f={f} ring={ring} />
    {/* spine hinge groove on the right */}
    <div style={{position: 'absolute', top: 0, right: 40, width: 6, height: '100%', background: 'rgba(0,0,0,0.3)', boxShadow: `1px 0 0 ${S.goldDark}`}} />
    {children}
  </div>
);

/** Inside of the cover (endpaper), seen while it swings. */
const EndPaper: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, borderRadius: 18, overflow: 'hidden', background: C.cream, boxShadow: `inset 0 0 0 10px ${S.indigoDark}, inset 0 0 0 13px ${C.gold}`}}>
    <Wash x={400} y={600} w={900} color={C.gold} opacity={0.25} n={2} />
    <Wash x={700} y={1300} w={800} color={C.teal} opacity={0.18} n={1} />
  </div>
);

/**
 * The cover on its hinge (the spine, right edge). angle 0 = closed, 180 = fully open.
 */
export const Cover: React.FC<{f: number; angle: number; children?: React.ReactNode; ring?: number; shade?: number}> = ({f, angle, children, ring, shade = 0}) => {
  if (angle >= 179.5) return null;
  const back = angle > 90;
  // one element, one perspective transform about the spine (no preserve-3d: more robust)
  const tf = `perspective(2600px) translateX(${BOARD.w / 2}px) rotateY(${angle}deg) translateX(${-BOARD.w / 2}px)`;
  return (
    <div
      style={{
        position: 'absolute',
        left: BOARD.x,
        top: BOARD.y,
        width: BOARD.w,
        height: BOARD.h,
        transformOrigin: '50% 50%',
        transform: tf,
        borderRadius: 18,
        boxShadow: '0 16px 30px rgba(0,0,0,0.45)',
      }}
    >
      {back ? (
        <div style={{position: 'absolute', inset: 0, transform: 'scaleX(-1)'}}>
          <EndPaper />
          <div style={{position: 'absolute', inset: 0, borderRadius: 18, background: '#05051a', opacity: clamp((180 - angle) / 90) * 0.5}} />
        </div>
      ) : (
        <>
          <CoverFace f={f} ring={ring}>
            {children}
          </CoverFace>
          {(shade > 0 || angle > 0) && <div style={{position: 'absolute', inset: 0, borderRadius: 18, background: '#05051a', opacity: Math.max(shade, (angle / 90) * 0.45)}} />}
        </>
      )}
    </div>
  );
};
