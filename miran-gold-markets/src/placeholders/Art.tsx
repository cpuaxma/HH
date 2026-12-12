// Vector stand-ins for the character PNGs. They follow the same canvas proportions and eye/mouth
// anchors as src/assets.ts so the glow overlays line up identically once real art is dropped in.
import React from 'react';
import {Brows, Eye, Face, Filters, Hand, Mouth} from './parts';
import {CHARACTERS, CharId} from '../assets';
import {ARABIC} from '../fonts';

const H = 1000;
const eyesPx = (id: CharId): [number, number][] => {
  const s = CHARACTERS[id];
  return s.eyes.map(([x, y]) => [x * s.aspect * H, y * H]);
};

const Svg: React.FC<{id: CharId; children: React.ReactNode}> = ({id, children}) => (
  <svg viewBox={`0 0 ${CHARACTERS[id].aspect * H} ${H}`} width="100%" height="100%" style={{overflow: 'visible'}}>
    {children}
  </svg>
);

const raise = (k: number, x: number, y: number, side: 1 | -1) => ({
  x: x + side * 10 * k,
  y: y - 150 * k,
  rot: side * (-20 - 50 * k),
});

/* ───────────────────────── GOLD BAR ───────────────────────── */
export const GoldBarArt: React.FC<{f: Face}> = ({f}) => {
  const id = f.uid;
  const s = CHARACTERS.gold;
  const eyes = eyesPx('gold');
  const r = s.eyeR * H;
  const sweep = ((f.t * 0.12) % 1) * 1900 - 500;
  const hl = raise(f.handL, 92, 720, -1);
  const hr = raise(f.handR, 1158, 720, 1);
  return (
    <Svg id="gold">
      <defs>
        <Filters id={id} r={r} />
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe896" />
          <stop offset="0.32" stopColor="#e9b843" />
          <stop offset="0.72" stopColor="#b5841d" />
          <stop offset="1" stopColor="#6e4b0c" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8d2" />
          <stop offset="1" stopColor="#f0c55c" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.42} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <polygon points="300,320 950,320 1060,450 1170,900 80,900 190,450" />
        </clipPath>
      </defs>
      <polygon points="300,320 950,320 1060,450 190,450" fill={`url(#${id}-top)`} />
      <polygon points="190,450 1060,450 1170,900 80,900" fill={`url(#${id}-front)`} />
      <polygon points="190,450 1060,450 1170,900 80,900" fill="#fff" filter={`url(#${id}-brushed)`} />
      <rect x="455" y="352" width="340" height="66" rx="10" fill="none" stroke="#a87a1a" strokeOpacity={0.55} strokeWidth={5} />
      <g clipPath={`url(#${id}-clip)`}>
        <polygon points={`${sweep},280 ${sweep + 160},280 ${sweep - 40},940 ${sweep - 200},940`} fill={`url(#${id}-sheen)`} />
      </g>
      <polyline points="190,450 1060,450" stroke="#fff6cc" strokeWidth={6} strokeOpacity={0.8} />
      <polyline points="300,320 950,320" stroke="#fffbe6" strokeWidth={4} strokeOpacity={0.8} />
      <polygon points="300,320 950,320 1060,450 1170,900 80,900 190,450" fill="none" stroke="#5b3d07" strokeWidth={6} strokeLinejoin="round" />
      <Brows eyes={eyes} r={r} f={f} color="#4d3205" lift={1.75} />
      {eyes.map(([x, y], i) => (
        <Eye key={i} cx={x} cy={y} r={r} color={s.eyeColor} f={f} id={id} />
      ))}
      <Mouth cx={625} cy={s.mouthY * H} w={150} f={f} />
      <Hand x={hl.x} y={hl.y} s={1.6} rot={hl.rot} fill="#e2b040" stroke="#6e4b0c" />
      <Hand x={hr.x} y={hr.y} s={1.6} rot={hr.rot} fill="#e2b040" stroke="#6e4b0c" flip />
    </Svg>
  );
};

/* ───────────────────────── DOLLAR SIGN ───────────────────────── */
export const DollarArt: React.FC<{f: Face}> = ({f}) => {
  const id = f.uid;
  const s = CHARACTERS.dollar;
  const eyes = eyesPx('dollar');
  const r = s.eyeR * H;
  const S = 'M 610 330 C 590 170, 160 150, 170 330 C 180 500, 580 470, 590 660 C 600 860, 160 860, 140 690';
  const hl = raise(f.handL, 70, 540, -1);
  const hr = raise(f.handR, 680, 540, 1);
  return (
    <Svg id="dollar">
      <defs>
        <Filters id={id} r={r} />
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0.4" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#c9ffe0" />
          <stop offset="0.25" stopColor="#4fe394" />
          <stop offset="0.65" stopColor="#14884f" />
          <stop offset="1" stopColor="#0a4a2b" />
        </linearGradient>
      </defs>
      <rect x="336" y="30" width="78" height="940" rx="24" fill="#05301b" />
      <rect x="344" y="38" width="62" height="924" rx="20" fill={`url(#${id}-g)`} />
      <rect x="352" y="44" width="16" height="910" rx="8" fill="#fff" opacity={0.25} />
      <path d={S} fill="none" stroke="#05301b" strokeWidth={190} strokeLinecap="round" />
      <path d={S} fill="none" stroke={`url(#${id}-g)`} strokeWidth={172} strokeLinecap="round" />
      <path d={S} fill="none" stroke="#fff" strokeOpacity={0.22} strokeWidth={34} strokeLinecap="round" transform="translate(-10 -38)" />
      <path d={S} fill="none" stroke="#fff" strokeWidth={172} strokeLinecap="round" filter={`url(#${id}-grain)`} />
      <Brows eyes={eyes} r={r} f={f} color="#04301a" lift={1.6} />
      {eyes.map(([x, y], i) => (
        <Eye key={i} cx={x} cy={y} r={r} color={s.eyeColor} f={f} id={id} />
      ))}
      <Mouth cx={375} cy={s.mouthY * H} w={78} f={f} />
      <Hand x={hl.x} y={hl.y} s={1.25} rot={hl.rot} fill="#3fcf85" stroke="#05301b" />
      <Hand x={hr.x} y={hr.y} s={1.25} rot={hr.rot} fill="#3fcf85" stroke="#05301b" flip />
    </Svg>
  );
};

/* ───────────────────────── BITCOIN COIN ───────────────────────── */
export const BitcoinArt: React.FC<{f: Face}> = ({f}) => {
  const id = f.uid;
  const s = CHARACTERS.bitcoin;
  const eyes = eyesPx('bitcoin');
  const r = s.eyeR * H;
  const ticks = Array.from({length: 72}, (_, i) => (i / 72) * Math.PI * 2);
  const hl = raise(f.handL, 30, 660, -1);
  const hr = raise(f.handR, 970, 660, 1);
  return (
    <Svg id="bitcoin">
      <defs>
        <Filters id={id} r={r} />
        <radialGradient id={`${id}-face`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="0.45" stopColor="#f7931a" />
          <stop offset="1" stopColor="#8f4705" />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe2a0" />
          <stop offset="0.5" stopColor="#c46c0b" />
          <stop offset="1" stopColor="#5a2c02" />
        </linearGradient>
      </defs>
      <circle cx="500" cy="500" r="452" fill="#3d1e02" />
      <circle cx="500" cy="500" r="440" fill={`url(#${id}-rim)`} />
      {ticks.map((a, i) => (
        <line key={i} x1={500 + Math.cos(a) * 404} y1={500 + Math.sin(a) * 404} x2={500 + Math.cos(a) * 436} y2={500 + Math.sin(a) * 436} stroke="#5a2c02" strokeOpacity={0.45} strokeWidth={5} />
      ))}
      <circle cx="500" cy="500" r="392" fill={`url(#${id}-face)`} />
      <circle cx="500" cy="500" r="392" fill="#fff" filter={`url(#${id}-brushed)`} />
      <circle cx="500" cy="500" r="360" fill="none" stroke="#ffd58a" strokeOpacity={0.45} strokeWidth={4} />
      <g transform="translate(500 250)">
        <rect x="-22" y="-92" width="12" height="184" rx="5" fill="#7a3c03" opacity={0.65} />
        <rect x="10" y="-92" width="12" height="184" rx="5" fill="#7a3c03" opacity={0.65} />
        <text x="4" y="52" textAnchor="middle" fontFamily={ARABIC} fontWeight={900} fontSize={150} fill="#ffe3a6" stroke="#7a3c03" strokeWidth={5}>
          B
        </text>
      </g>
      <Brows eyes={eyes} r={r} f={f} color="#5a2c02" lift={1.7} />
      {eyes.map(([x, y], i) => (
        <Eye key={i} cx={x} cy={y} r={r} color={s.eyeColor} f={f} id={id} />
      ))}
      <Mouth cx={500} cy={s.mouthY * H} w={130} f={f} />
      <ellipse cx="370" cy="270" rx="120" ry="60" fill="#fff" opacity={0.16} transform="rotate(-30 370 270)" />
      <Hand x={hl.x} y={hl.y} s={1.6} rot={hl.rot} fill="#f2a23a" stroke="#5a2c02" />
      <Hand x={hr.x} y={hr.y} s={1.6} rot={hr.rot} fill="#f2a23a" stroke="#5a2c02" flip />
    </Svg>
  );
};

/* ───────────────────────── FOMC / FED BUILDING ───────────────────────── */
export const FomcArt: React.FC<{f: Face}> = ({f}) => {
  const id = f.uid;
  const s = CHARACTERS.fomc;
  const eyes = eyesPx('fomc');
  const r = s.eyeR * H;
  const cols = [150, 270, 530, 650];
  const hl = raise(f.handL, 18, 640, -1);
  const hr = raise(f.handR, 782, 640, 1);
  const veins = [
    'M 120 290 C 220 240, 260 260, 340 200 S 470 170, 520 140',
    'M 420 270 C 500 250, 560 270, 660 285',
    'M 140 520 C 150 600, 130 690, 160 800',
    'M 655 470 C 640 560, 670 650, 645 830',
  ];
  return (
    <Svg id="fomc">
      <defs>
        <Filters id={id} r={r} />
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbf8f1" />
          <stop offset="0.6" stopColor="#d9d3c6" />
          <stop offset="1" stopColor="#a8a092" />
        </linearGradient>
        <linearGradient id={`${id}-col`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bdb6a8" />
          <stop offset="0.35" stopColor="#fbf8f1" />
          <stop offset="1" stopColor="#9b9384" />
        </linearGradient>
        <linearGradient id={`${id}-door`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120d08" />
          <stop offset="1" stopColor="#5a3a14" />
        </linearGradient>
      </defs>
      <rect x="330" y="530" width="140" height="320" fill={`url(#${id}-door)`} />
      <rect x="330" y="760" width="140" height="90" fill="#ffcf8a" opacity={0.28} />
      {cols.map((x) => (
        <g key={x}>
          <rect x={x - 34} y={445} width={68} height={405} fill={`url(#${id}-col)`} />
          {[-18, -6, 6, 18].map((d) => (
            <line key={d} x1={x + d} y1={460} x2={x + d} y2={835} stroke="#8d8576" strokeOpacity={0.45} strokeWidth={3} />
          ))}
          <rect x={x - 46} y={436} width={92} height={22} rx={4} fill="#ece7dc" />
          <rect x={x - 44} y={836} width={88} height={18} rx={4} fill="#d6d0c3" />
        </g>
      ))}
      <rect x="330" y="445" width="140" height="85" fill={`url(#${id}-m)`} />
      <polygon points="50,300 400,95 750,300" fill={`url(#${id}-m)`} />
      <polygon points="120,282 400,132 680,282" fill="#c9c2b4" />
      <polygon points="120,282 400,132 680,282" fill="#fff" filter={`url(#${id}-grain)`} />
      <rect x="40" y="298" width="720" height="34" rx="4" fill="#f4f0e6" />
      <rect x="60" y="332" width="680" height="88" fill={`url(#${id}-m)`} />
      <rect x="60" y="332" width="680" height="88" fill="#fff" filter={`url(#${id}-grain)`} />
      <rect x="70" y="420" width="660" height="20" fill="#e3ddd1" />
      {veins.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#7d766a" strokeOpacity={0.35} strokeWidth={3} />
      ))}
      <rect x="30" y="852" width="740" height="40" rx="4" fill="#e6e0d4" />
      <rect x="12" y="892" width="776" height="42" rx="4" fill="#cdc6b8" />
      <rect x="0" y="934" width="800" height="44" rx="4" fill="#b3ac9e" />
      <Brows eyes={eyes} r={r} f={f} color="#4a4438" lift={1.55} />
      {eyes.map(([x, y], i) => (
        <Eye key={i} cx={x} cy={y} r={r} color={s.eyeColor} f={f} id={id} />
      ))}
      <Mouth cx={400} cy={s.mouthY * H} w={104} f={f} inner="#5a1d10" />
      <Hand x={hl.x} y={hl.y} s={1.4} rot={hl.rot} fill="#ece7dc" stroke="#6f685b" />
      <Hand x={hr.x} y={hr.y} s={1.4} rot={hr.rot} fill="#ece7dc" stroke="#6f685b" flip />
    </Svg>
  );
};

/* ───────────────────────── CPI CALENDAR ───────────────────────── */
const flame = (cx: number, base: number, w: number, h: number, t: number, ph: number) => {
  const sway = Math.sin(t * 7 + ph) * w * 0.25 + Math.sin(t * 11.3 + ph * 2) * w * 0.12;
  const hh = h * (0.9 + 0.1 * Math.sin(t * 9 + ph));
  return `M ${cx - w / 2} ${base} C ${cx - w * 0.6} ${base - hh * 0.45}, ${cx - w * 0.1 + sway * 0.5} ${base - hh * 0.6}, ${cx + sway} ${base - hh}
          C ${cx + w * 0.2 + sway * 0.5} ${base - hh * 0.6}, ${cx + w * 0.62} ${base - hh * 0.42}, ${cx + w / 2} ${base} Z`;
};

export const CpiArt: React.FC<{f: Face}> = ({f}) => {
  const id = f.uid;
  const s = CHARACTERS.cpi;
  const eyes = eyesPx('cpi');
  const r = s.eyeR * H;
  const hl = raise(f.handL, 66, 660, -1);
  const hr = raise(f.handR, 734, 660, 1);
  const tongues = [
    [180, 130, 230, 0.3],
    [300, 170, 300, 1.7],
    [420, 190, 330, 2.9],
    [540, 170, 290, 4.1],
    [640, 130, 220, 5.3],
  ];
  return (
    <Svg id="cpi">
      <defs>
        <Filters id={id} r={r} />
        <linearGradient id={`${id}-fl`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset="0.25" stopColor="#ffb02e" />
          <stop offset="0.65" stopColor="#f0501d" />
          <stop offset="1" stopColor="#9c1a0a" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf6ea" />
          <stop offset="1" stopColor="#ddd2bd" />
        </linearGradient>
        <linearGradient id={`${id}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5e0f0a" />
          <stop offset="0.35" stopColor="#c62a22" />
          <stop offset="1" stopColor="#8e1712" />
        </linearGradient>
      </defs>
      <g filter={`url(#${id}-glow)`}>
        {tongues.map(([x, w, h, ph], i) => (
          <path key={i} d={flame(x, 300, w, h, f.t, ph)} fill={`url(#${id}-fl)`} opacity={0.92} />
        ))}
      </g>
      <rect x="110" y="220" width="580" height="730" rx="30" fill="#4a3a28" />
      <rect x="116" y="226" width="568" height="718" rx="26" fill={`url(#${id}-paper)`} />
      <rect x="116" y="226" width="568" height="718" rx="26" fill="#fff" filter={`url(#${id}-grain)`} />
      <path d="M 116 252 Q 116 226 142 226 L 658 226 Q 684 226 684 252 L 684 380 L 116 380 Z" fill={`url(#${id}-head)`} />
      <text x="400" y="352" textAnchor="middle" fontFamily={ARABIC} fontWeight={900} fontSize={112} fill="#fff4e6" letterSpacing={6}>
        CPI
      </text>
      {[220, 340, 460, 580].map((x) => (
        <g key={x}>
          <circle cx={x} cy={248} r={13} fill="#2a0806" />
          <path d={`M ${x} 248 C ${x - 14} 200, ${x + 14} 200, ${x} 186`} fill="none" stroke="#c9ccd2" strokeWidth={10} strokeLinecap="round" />
        </g>
      ))}
      {Array.from({length: 14}, (_, i) => {
        const cx = 170 + (i % 7) * 70;
        const cy = 790 + Math.floor(i / 7) * 70;
        return <rect key={i} x={cx} y={cy} width={52} height={52} rx={8} fill={i === 9 ? '#c62a22' : '#cdbfa6'} opacity={i === 9 ? 0.85 : 0.55} />;
      })}
      <path d="M 610 944 L 684 870 L 684 918 Q 684 944 658 944 Z" fill="#cbbd9f" />
      <path d="M 610 944 Q 650 900 684 870" fill="none" stroke="#9c8a68" strokeWidth={4} />
      <Brows eyes={eyes} r={r} f={f} color="#3a0f08" lift={1.6} />
      {eyes.map(([x, y], i) => (
        <Eye key={i} cx={x} cy={y} r={r} color={s.eyeColor} f={f} id={id} />
      ))}
      <Mouth cx={400} cy={s.mouthY * H} w={150} f={f} inner="#8e1712" />
      <Hand x={hl.x} y={hl.y} s={1.4} rot={hl.rot} fill="#f1e8d6" stroke="#4a3a28" />
      <Hand x={hr.x} y={hr.y} s={1.4} rot={hr.rot} fill="#f1e8d6" stroke="#4a3a28" flip />
    </Svg>
  );
};

/* ───────────────────────── NFP CLIPBOARD ───────────────────────── */
export const NfpArt: React.FC<{f: Face; bars?: number[]}> = ({f, bars = [0.35, 0.5, 0.45, 0.7, 0.9]}) => {
  const id = f.uid;
  const s = CHARACTERS.nfp;
  const eyes = eyesPx('nfp');
  const r = s.eyeR * H;
  const hl = raise(f.handL, 52, 660, -1);
  const hr = raise(f.handR, 698, 660, 1);
  return (
    <Svg id="nfp">
      <defs>
        <Filters id={id} r={r} />
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a5534" />
          <stop offset="1" stopColor="#3a2414" />
        </linearGradient>
        <linearGradient id={`${id}-hat`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#fff0a0" />
          <stop offset="0.4" stopColor="#ffc928" />
          <stop offset="1" stopColor="#b88000" />
        </linearGradient>
        <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dffb2" />
          <stop offset="1" stopColor="#1b8f55" />
        </linearGradient>
      </defs>
      <rect x="90" y="180" width="570" height="785" rx="38" fill={`url(#${id}-wood)`} />
      <rect x="90" y="180" width="570" height="785" rx="38" fill="#fff" filter={`url(#${id}-brushed)`} />
      <rect x="135" y="240" width="480" height="685" rx="10" fill="#f7f4ec" />
      <rect x="135" y="240" width="480" height="685" rx="10" fill="#fff" filter={`url(#${id}-grain)`} />
      {[650, 672].map((y) => (
        <rect key={y} x="185" y={y} width={y === 650 ? 280 : 200} height="10" rx="5" fill="#c9c2b3" />
      ))}
      {bars.map((b, i) => {
        const h = 170 * b;
        return <rect key={i} x={200 + i * 76} y={895 - h} width={52} height={h} rx={6} fill={`url(#${id}-bar)`} />;
      })}
      <line x1="185" y1="897" x2="575" y2="897" stroke="#9a9384" strokeWidth={4} />
      <path d="M 170 175 C 168 30, 582 30, 580 175 Z" fill={`url(#${id}-hat)`} />
      <path d="M 375 52 L 375 172" stroke="#d89f00" strokeWidth={26} strokeLinecap="round" />
      <path d="M 375 56 L 375 168" stroke="#fff3b0" strokeOpacity={0.6} strokeWidth={8} strokeLinecap="round" />
      <rect x="125" y="160" width="500" height="40" rx="20" fill="#e0a800" stroke="#8a6200" strokeWidth={5} />
      <ellipse cx="270" cy="95" rx="60" ry="26" fill="#fff" opacity={0.35} transform="rotate(-25 270 95)" />
      <Brows eyes={eyes} r={r} f={f} color="#3a2414" lift={1.5} />
      {eyes.map(([x, y], i) => (
        <Eye key={i} cx={x} cy={y} r={r} color={s.eyeColor} f={f} id={id} />
      ))}
      <Mouth cx={375} cy={s.mouthY * H} w={140} f={f} />
      <Hand x={hl.x} y={hl.y} s={1.4} rot={hl.rot} fill="#f2c94c" stroke="#5c4300" />
      <Hand x={hr.x} y={hr.y} s={1.4} rot={hr.rot} fill="#f2c94c" stroke="#5c4300" flip />
    </Svg>
  );
};

export const PLACEHOLDERS: Record<CharId, React.FC<{f: Face; bars?: number[]}>> = {
  gold: GoldBarArt,
  dollar: DollarArt,
  bitcoin: BitcoinArt,
  fomc: FomcArt,
  cpi: CpiArt,
  nfp: NfpArt,
};
