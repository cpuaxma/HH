import React from 'react';
import {Img} from 'remotion';
import {podiumPng} from '../assets';
import {useLabels} from './LabelContext';

/** Podium (public/characters/podium.png or vector). Anchor: top-centre of the podium top. Box 600×430 at scale 1. */
export const Podium: React.FC<{x: number; y: number; s: number; t: number}> = ({x, y, s, t}) => {
  const src = podiumPng();
  const labels = useLabels();
  const w = 600 * s;
  const h = 530 * s;
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - 100 * s, width: w, height: h}}>
      {src ? (
        <Img src={src} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
      ) : (
        <svg viewBox="0 -100 600 530" width="100%" height="100%">
          <defs>
            <linearGradient id="pd-body" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#0b1322" />
              <stop offset="0.45" stopColor="#1d2c48" />
              <stop offset="1" stopColor="#070c16" />
            </linearGradient>
            <linearGradient id="pd-top" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6d737d" />
              <stop offset="0.4" stopColor="#e6e9ee" />
              <stop offset="1" stopColor="#4c525c" />
            </linearGradient>
            <radialGradient id="pd-seal" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#ffe9a8" />
              <stop offset="0.6" stopColor="#c9993a" />
              <stop offset="1" stopColor="#6e4b0c" />
            </radialGradient>
          </defs>
          <path d="M 300 0 C 300 -40, 330 -60, 340 -85" stroke="#22262d" strokeWidth={8} fill="none" />
          <ellipse cx={342} cy={-88} rx={14} ry={20} fill="#15181d" transform="rotate(30 342 -88)" />
          <polygon points="30,40 570,40 540,430 60,430" fill="url(#pd-body)" />
          <polygon points="30,40 570,40 540,430 60,430" fill="none" stroke="#d9b25a" strokeOpacity={0.5} strokeWidth={3} />
          <rect x={0} y={0} width={600} height={42} rx={8} fill="url(#pd-top)" />
          <circle cx={300} cy={220} r={86} fill="url(#pd-seal)" />
          <circle cx={300} cy={220} r={70} fill="none" stroke="#fff1c4" strokeOpacity={0.6} strokeWidth={3} />
          <circle cx={300} cy={220} r={58} fill="#1d2c48" />
          {Array.from({length: 13}, (_, i) => {
            const a = (i / 13) * Math.PI * 2 + t * 0.05;
            return <circle key={i} cx={300 + Math.cos(a) * 40} cy={220 + Math.sin(a) * 40} r={5} fill="#ffe9a8" />;
          })}
          <path d="M 300 196 L 307 214 L 326 214 L 311 226 L 317 244 L 300 233 L 283 244 L 289 226 L 274 214 L 293 214 Z" fill="#ffe9a8" />
        </svg>
      )}
      {!src && labels ? (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: -26, textAlign: 'center', fontFamily: 'monospace', fontSize: 16, color: 'rgba(255,255,255,0.35)'}}>
          characters/podium.png
        </div>
      ) : null}
    </div>
  );
};

/** Waving US flag on a pole. Anchor: pole base. */
export const Flag: React.FC<{x: number; y: number; s: number; t: number}> = ({x, y, s, t}) => {
  const L = 300;
  const FH = 190;
  const N = 24;
  const disp = (u: number) => Math.sin(u * 7 - t * 4.2) * 12 * u + Math.sin(u * 3.1 - t * 2.3) * 6 * u;
  const edge = (yy: number) =>
    Array.from({length: N + 1}, (_, i) => {
      const u = i / N;
      return [u * L, yy + disp(u)];
    });
  const band = (y0: number, y1: number) => {
    const top = edge(y0);
    const bot = edge(y1).reverse();
    return [...top, ...bot].map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0] + 16} ${p[1]}`).join(' ') + ' Z';
  };
  const sh = FH / 13;
  const cw = L * 0.42;
  const ch = sh * 7;
  return (
    <svg
      style={{position: 'absolute', left: x - 30 * s, top: y - 760 * s, overflow: 'visible'}}
      width={360 * s}
      height={780 * s}
      viewBox="-14 -20 360 780"
    >
      <defs>
        <linearGradient id="flag-shade" x1="0" y1="0" x2="1" y2="0">
          {Array.from({length: 9}, (_, i) => {
            const u = i / 8;
            const k = Math.cos(u * 7 - t * 4.2);
            return <stop key={i} offset={u} stopColor={k > 0 ? '#fff' : '#000'} stopOpacity={Math.abs(k) * 0.22 * u + 0.02} />;
          })}
        </linearGradient>
        <linearGradient id="pole" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a6a2a" />
          <stop offset="0.5" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#6e4b0c" />
        </linearGradient>
      </defs>
      <rect x={4} y={-10} width={12} height={770} rx={5} fill="url(#pole)" />
      <circle cx={10} cy={-14} r={12} fill="url(#pole)" />
      {Array.from({length: 13}, (_, i) => (
        <path key={i} d={band(i * sh, (i + 1) * sh + 0.6)} fill={i % 2 === 0 ? '#b3202d' : '#f3efe6'} />
      ))}
      <path
        d={(() => {
          const pts: number[][] = [];
          for (let i = 0; i <= 10; i++) pts.push([(i / 10) * cw, disp((i / 10) * (cw / L))]);
          for (let i = 10; i >= 0; i--) pts.push([(i / 10) * cw, ch + disp((i / 10) * (cw / L))]);
          return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0] + 16} ${p[1]}`).join(' ') + ' Z';
        })()}
        fill="#1f2f63"
      />
      {Array.from({length: 20}, (_, i) => {
        const cx = 14 + (i % 5) * (cw / 5.2) + (Math.floor(i / 5) % 2) * 10;
        const cy = 12 + Math.floor(i / 5) * (ch / 4.2);
        return <circle key={i} cx={cx + 16} cy={cy + disp(cx / L)} r={3.2} fill="#f3efe6" />;
      })}
      <path d={band(0, FH)} fill="url(#flag-shade)" />
    </svg>
  );
};

/** Wooden gavel. Anchor: pivot (end of the handle in the hand). angle 0 = resting horizontal on the block. */
export const Gavel: React.FC<{x: number; y: number; s: number; angle: number; impact: number}> = ({x, y, s, angle, impact}) => (
  <svg style={{position: 'absolute', left: x - 260 * s, top: y - 180 * s, overflow: 'visible'}} width={420 * s} height={260 * s} viewBox="-260 -180 420 260">
    <defs>
      <linearGradient id="gv-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b9773d" />
        <stop offset="0.5" stopColor="#7a4218" />
        <stop offset="1" stopColor="#3e1f08" />
      </linearGradient>
    </defs>
    <ellipse cx={-200} cy={42} rx={92 + impact * 40} ry={16 + impact * 8} fill="#ffe7a3" opacity={impact * 0.55} />
    <rect x={-270} y={34} width={150} height={34} rx={8} fill="url(#gv-wood)" />
    <g transform={`rotate(${angle})`}>
      <rect x={-200} y={-8} width={200} height={16} rx={8} fill="url(#gv-wood)" />
      <rect x={-238} y={-34} width={64} height={68} rx={14} fill="url(#gv-wood)" transform="translate(0 0)" />
      <rect x={-238} y={-34} width={64} height={12} rx={6} fill="#e0a865" opacity={0.6} />
      <rect x={-216} y={-34} width={10} height={68} fill="#d9b25a" opacity={0.85} />
    </g>
  </svg>
);

/** Glowing arrow (up / down) for rate & data moves. Anchor: centre. */
export const Arrow: React.FC<{x: number; y: number; s: number; dir: 1 | -1; color: string; opacity?: number; glow?: number}> = ({x, y, s, dir, color, opacity = 1, glow = 1}) => (
  <svg
    style={{position: 'absolute', left: x - 90 * s, top: y - 140 * s, opacity, filter: `drop-shadow(0 0 ${18 * glow}px ${color})`}}
    width={180 * s}
    height={280 * s}
    viewBox="-90 -140 180 280"
  >
    <g transform={dir === 1 ? '' : 'rotate(180)'}>
      <path d="M 0 -130 L 80 -30 L 30 -30 L 30 130 L -30 130 L -30 -30 L -80 -30 Z" fill={color} />
      <path d="M 0 -112 L 58 -40 L 18 -40 L 18 118 L 6 118 L 6 -52 L 34 -52 Z" fill="#fff" opacity={0.3} />
    </g>
  </svg>
);

/** Thin-line balance scale motif. Anchor: top pivot. */
export const BalanceScale: React.FC<{x: number; y: number; w: number; tilt: number; color: string; opacity?: number}> = ({x, y, w, tilt, color, opacity = 1}) => {
  const a = (tilt * Math.PI) / 180;
  const dx = Math.cos(a) * w / 2;
  const dy = Math.sin(a) * w / 2;
  const pan = (px: number, py: number) => (
    <g>
      <line x1={px} y1={py} x2={px - 70} y2={py + 120} stroke={color} strokeWidth={2} />
      <line x1={px} y1={py} x2={px + 70} y2={py + 120} stroke={color} strokeWidth={2} />
      <path d={`M ${px - 85} ${py + 120} Q ${px} ${py + 170} ${px + 85} ${py + 120} Z`} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={2.5} />
    </g>
  );
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, opacity, filter: `drop-shadow(0 0 10px ${color})`}} width={1080} height={1920}>
      <line x1={x} y1={y - 30} x2={x} y2={y + 560} stroke={color} strokeWidth={2.5} />
      <path d={`M ${x - 70} ${y + 560} L ${x + 70} ${y + 560}`} stroke={color} strokeWidth={3} />
      <circle cx={x} cy={y} r={9} fill={color} />
      <line x1={x - dx} y1={y - dy} x2={x + dx} y2={y + dy} stroke={color} strokeWidth={3} />
      {pan(x - dx, y - dy)}
      {pan(x + dx, y + dy)}
    </svg>
  );
};
