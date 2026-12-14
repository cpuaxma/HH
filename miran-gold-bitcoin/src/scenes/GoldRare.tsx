// Scene 2 · Gold is rare: the vault door unlocks and rolls apart, the camera flies down a neon vault past
// gold bars turning on holographic pedestals, then whip-pans to a "printing machine" that tries to print
// gold: sparks, a glitching wireframe bar, and a red neon ERROR.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Flash, Sparks} from '../components/Fx';
import {GoldBar} from '../components/GoldBar';
import {NeonText} from '../components/NeonText';
import {BEATS, C, FONT_EN, SCENES} from '../theme';
import {easeIn, easeInOut, easeOut, hash, humFlicker, noise1, powerOn, prog, punch, shake, wobble} from '../motion';

const [S0, S1] = SCENES.goldRare;
const VPX = 540;
const VPY = 880;
const F = 720;
export const GOLD = {
  doorUnlock: S0 + 0.05,
  doorOpen: S0 + 0.28,
  rare: BEATS.wRare - 0.1,
  whip: BEATS.wRare + 0.78,
  whipDur: 0.22,
  printStart: BEATS.wRare + 1.1,
  sparks: [BEATS.wRare + 1.45, BEATS.wRare + 1.72, BEATS.error - 0.05],
  error: BEATS.error,
  textOut: S1 - 0.42,
};

const camZAt = (t: number) => 7.0 * easeInOut(prog(t, S0 + 0.1, GOLD.whip - 0.05)) + 0.25 * prog(t, GOLD.whip, S1);

const proj = (x: number, y: number, z: number) => ({x: VPX + (x * F) / z, y: VPY - (y * F) / z, s: F / z});

const PEDESTALS = [
  {x: -1.35, z: 4.0, yaw: 0.4},
  {x: 1.35, z: 6.0, yaw: 2.1},
  {x: 0, z: 9.6, yaw: 1.0},
];

const Corridor: React.FC<{t: number; camZ: number}> = ({t, camZ}) => {
  const lines: React.ReactNode[] = [];
  const FLOOR = -1;
  const CEIL = 1.5;
  const WALL = 2.1;
  // longitudinal floor lines
  for (let i = -4; i <= 4; i++) {
    const x = (i / 4) * WALL;
    const a = proj(x, FLOOR, 0.35);
    const b = proj(x, FLOOR, 40);
    lines.push(<line key={`fl${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.violet} strokeWidth={2} opacity={0.55} />);
  }
  // transverse lines + wall ribs scrolling with the camera
  for (let k = 0; k < 30; k++) {
    const z = k + 1 - (camZ % 1);
    if (z < 0.35) continue;
    const fade = Math.min(1, 9 / z) * Math.min(1, z / 0.8);
    const l = proj(-WALL, FLOOR, z);
    const r = proj(WALL, FLOOR, z);
    lines.push(<line key={`tr${k}`} x1={l.x} y1={l.y} x2={r.x} y2={r.y} stroke={C.violet} strokeWidth={2} opacity={0.45 * fade} />);
    const worldK = Math.round(k + camZ - (camZ % 1));
    if (worldK % 2 === 0) {
      const col = worldK % 4 === 0 ? C.cyan : C.magenta;
      const lit = humFlicker(t, worldK) * fade;
      [-WALL, WALL].forEach((wx, j) => {
        const p1 = proj(wx, FLOOR, z);
        const p2 = proj(wx, CEIL, z);
        lines.push(<line key={`rib${k}-${j}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={col} strokeWidth={Math.max(2, 26 / z)} opacity={0.8 * lit} filter="url(#vglow)" />);
      });
      const c1 = proj(-0.6, CEIL, z);
      const c2 = proj(0.6, CEIL, z);
      lines.push(<line key={`ceil${k}`} x1={c1.x} y1={c1.y} x2={c2.x} y2={c2.y} stroke="#e9fbff" strokeWidth={Math.max(2, 30 / z)} opacity={0.7 * lit} filter="url(#vglow)" />);
    }
  }
  // wall/floor/ceiling edges
  const e = (x: number, y: number) => {
    const a = proj(x, y, 0.35);
    const b = proj(x, y, 40);
    return <line key={`e${x}${y}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.cyan} strokeWidth={3} opacity={0.6} filter="url(#vglow)" />;
  };
  lines.push(e(-WALL, FLOOR), e(WALL, FLOOR), e(-WALL, CEIL), e(WALL, CEIL));
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <defs>
        <filter id="vglow" filterUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="vaultEnd" cx="0.5" cy="0.46" r="0.5">
          <stop offset="0" stopColor={C.gold} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.gold} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="#04050f" />
      <circle cx={VPX} cy={VPY} r={520} fill="url(#vaultEnd)" />
      {lines}
    </svg>
  );
};

const Pedestal: React.FC<{t: number; x: number; z: number; yaw: number; id: string}> = ({t, x, z, yaw, id}) => {
  if (z < 0.55 || z > 30) return null;
  const top = proj(x, -0.55, z);
  const base = proj(x, -1, z);
  const rx = 0.62 * top.s;
  const ry = rx * 0.26;
  const barY = proj(x, -0.08 + Math.sin(t * 2 + x) * 0.03, z);
  const fadeNear = Math.min(1, (z - 0.55) / 0.6);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fadeNear}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={C.cyan} stopOpacity="0.45" />
            <stop offset="1" stopColor={C.cyan} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`M ${top.x - rx} ${top.y} L ${top.x - rx * 0.6} ${top.y - top.s * 1.1} L ${top.x + rx * 0.6} ${top.y - top.s * 1.1} L ${top.x + rx} ${top.y} Z`} fill={`url(#${id}-beam)`} />
        <path d={`M ${top.x - rx} ${top.y} L ${base.x - rx * 1.15} ${base.y} A ${rx * 1.15} ${ry * 1.15} 0 0 0 ${base.x + rx * 1.15} ${base.y} L ${top.x + rx} ${top.y}`} fill="#0a1030" stroke={C.cyan} strokeWidth={2.5} />
        <ellipse cx={top.x} cy={top.y} rx={rx} ry={ry} fill="#0d1a44" stroke={C.cyan} strokeWidth={3} style={{filter: `drop-shadow(0 0 8px ${C.cyan})`}} />
        {[0, 1, 2].map((i) => {
          const k = (t * 0.7 + i / 3) % 1;
          const yy = top.y - k * top.s * 0.9;
          return <ellipse key={i} cx={top.x} cy={yy} rx={rx * (0.95 - 0.25 * k)} ry={ry * (0.95 - 0.25 * k)} fill="none" stroke={C.cyan} strokeWidth={2} opacity={(1 - k) * 0.8} />;
        })}
      </svg>
      <div style={{position: 'absolute', left: barY.x, top: barY.y, transform: 'translate(-50%,-50%)'}}>
        <GoldBar id={id} size={top.s * 0.62} yaw={yaw + t * 0.9} pitch={0.32} sheen={((t * 0.5 + x) % 1.5) - 0.25} />
      </div>
    </div>
  );
};

const VaultDoor: React.FC<{t: number}> = ({t}) => {
  const open = easeIn(prog(t, GOLD.doorOpen, GOLD.doorOpen + 0.45));
  if (open >= 1) return null;
  const spin = easeInOut(prog(t, GOLD.doorUnlock, GOLD.doorOpen)) * 90 + wobble(t - GOLD.doorOpen, 6, 3, 8);
  const R = 640;
  const half = (side: -1 | 1) => (
    <div
      key={side}
      style={{
        position: 'absolute',
        inset: 0,
        clipPath: side < 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)',
        transform: `translateX(${side * open * 760}px)`,
      }}
    >
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <rect width={1080} height={1920} fill="#05060f" />
        <g transform={`translate(540, ${VPY})`}>
          <circle r={R} fill="#0b0f28" stroke={C.gold} strokeWidth={10} style={{filter: `drop-shadow(0 0 16px ${C.gold})`}} />
          <circle r={R - 60} fill="none" stroke={C.violet} strokeWidth={6} />
          <circle r={R - 150} fill="none" stroke={C.gold} strokeWidth={3} opacity={0.6} strokeDasharray="18 12" />
          <g transform={`rotate(${spin})`}>
            {Array.from({length: 6}, (_, i) => (
              <line key={i} x1={0} y1={0} x2={Math.cos((i / 6) * Math.PI * 2) * 260} y2={Math.sin((i / 6) * Math.PI * 2) * 260} stroke={C.gold} strokeWidth={14} strokeLinecap="round" style={{filter: `drop-shadow(0 0 10px ${C.gold})`}} />
            ))}
            <circle r={70} fill="#120c02" stroke={C.gold} strokeWidth={10} />
          </g>
          {Array.from({length: 16}, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return <circle key={i} cx={Math.cos(a) * (R - 30)} cy={Math.sin(a) * (R - 30)} r={11} fill={C.cyan} opacity={0.8} />;
          })}
        </g>
      </svg>
    </div>
  );
  return <AbsoluteFill style={{transform: `scale(${1 + open * 0.5})`}}>{[half(-1), half(1)]}</AbsoluteFill>;
};

const Printer: React.FC<{t: number}> = ({t}) => {
  const err = t >= GOLD.error;
  const errK = err ? 1 : 0;
  const body = err ? C.red : C.violet;
  const printing = prog(t, GOLD.printStart, GOLD.error);
  const rollerSpin = t * 600 * (printing > 0 && !err ? 1 : 0.15);
  const jit = printing > 0 && !err ? noise1(t * 50, 3) * 5 : 0;
  const errShake = err ? wobble(t - GOLD.error, 16, 9, 6) : 0;
  const emerge = Math.min(1, printing * 1.2) * 150;
  const wireOn = printing > 0 && (hash(Math.floor(t * 24)) > 0.25 || err);
  const wireGone = prog(t, GOLD.error, GOLD.error + 0.35);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <filter id="pglow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width={1080} height={1920} fill="#04050f" />
      {/* back wall grid */}
      {Array.from({length: 13}, (_, i) => (
        <line key={`v${i}`} x1={i * 90} x2={i * 90} y1={0} y2={1920} stroke={C.violet} strokeWidth={1.5} opacity={0.18} />
      ))}
      {Array.from({length: 22}, (_, i) => (
        <line key={`h${i}`} x1={0} x2={1080} y1={i * 90} y2={i * 90} stroke={C.violet} strokeWidth={1.5} opacity={0.18} />
      ))}
      <line x1={0} x2={1080} y1={1440} y2={1440} stroke={C.cyan} strokeWidth={3} opacity={0.6} filter="url(#pglow)" />
      <g transform={`translate(${540 + jit + errShake}, -150) scale(1.25)`}>
        {/* hopper */}
        <path d="M -200 820 L -130 700 L 130 700 L 200 820" fill="#0b0b22" stroke={body} strokeWidth={6} filter="url(#pglow)" />
        {/* body */}
        <rect x={-320} y={820} width={640} height={400} rx={36} fill="#090a1e" stroke={body} strokeWidth={7} filter="url(#pglow)" />
        <rect x={-280} y={860} width={260} height={120} rx={12} fill="#06142a" stroke={C.cyan} strokeWidth={3} opacity={0.9} />
        <text x={-150} y={912} textAnchor="middle" fontFamily={FONT_EN} fontWeight={800} fontSize={30} fill={err ? C.red : C.cyan}>
          {err ? 'Au: 0' : 'PRINT Au'}
        </text>
        <text x={-150} y={955} textAnchor="middle" fontFamily={FONT_EN} fontWeight={700} fontSize={22} fill={err ? C.red : C.gold} opacity={0.85}>
          {err ? '!!!' : `${Math.round(printing * 100)}%`}
        </text>
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${110 + i * 120}, 920) rotate(${rollerSpin * (i ? -1 : 1)})`}>
            <circle r={46} fill="none" stroke={C.gold} strokeWidth={6} filter="url(#pglow)" />
            {[0, 60, 120].map((a) => (
              <line key={a} x1={-40} x2={40} y1={0} y2={0} stroke={C.gold} strokeWidth={4} transform={`rotate(${a})`} />
            ))}
          </g>
        ))}
        {Array.from({length: 6}, (_, i) => {
          const on = hash(Math.floor(t * 8) + i * 3) > 0.4;
          return <circle key={i} cx={-250 + i * 40} cy={1040} r={9} fill={err ? C.red : on ? C.cyan : '#123'} filter="url(#pglow)" />;
        })}
        {/* output slot */}
        <rect x={-220} y={1150} width={440} height={26} rx={10} fill="#000" stroke={err ? C.red : C.gold} strokeWidth={5} filter="url(#pglow)" />
        {/* wireframe gold bar trying to come out */}
        {wireOn && wireGone < 1 && (
          <g transform={`translate(${noise1(t * 40, 9) * 10 * printing}, ${1176 + emerge * 0.5})`} opacity={(1 - wireGone) * (0.55 + 0.45 * printing)}>
            <path d="M -150 0 L 150 0 L 120 60 L -120 60 Z" fill="none" stroke={C.gold} strokeWidth={5} strokeDasharray="16 10" filter="url(#pglow)" />
            <path d={`M -150 0 L -120 ${-30 + emerge * 0.1} L 120 ${-30 + emerge * 0.1} L 150 0`} fill="none" stroke={C.gold} strokeWidth={4} strokeDasharray="10 10" opacity={0.7} />
          </g>
        )}
      </g>
      {/* red alarm wash */}
      {err && <rect width={1080} height={1920} fill={C.red} opacity={0.12 * errK * (0.5 + 0.5 * Math.sin((t - GOLD.error) * 30))} />}
    </svg>
  );
};

export const GoldRare: React.FC<{t: number}> = ({t}) => {
  const camZ = camZAt(t);
  const whipK = easeInOut(prog(t, GOLD.whip, GOLD.whip + GOLD.whipDur));
  const whipSpeed = Math.sin(Math.PI * prog(t, GOLD.whip, GOLD.whip + GOLD.whipDur));
  const panX = -1080 * whipK;
  const push = 1 + 0.06 * prog(t, S0, S1);
  const z = push + punch(t, GOLD.rare, 0.05) + punch(t, GOLD.error, 0.12, 0.6) + punch(t, GOLD.whip + GOLD.whipDur, 0.04);
  const sh = shake(t, GOLD.error, 30, 4);
  const sh2 = shake(t, GOLD.doorOpen, 14, 6);
  const blur = whipSpeed * 46;
  const errOn = t >= GOLD.error;
  const errFlick = errOn ? (t - GOLD.error < 0.55 ? (Math.floor((t - GOLD.error) * 16) % 2 === 0 ? 1 : 0.15) : 0.9 + 0.1 * humFlicker(t, 8)) : 0;
  const errIn = easeOut(prog(t, GOLD.error, GOLD.error + 0.18));

  return (
    <AbsoluteFill style={{background: '#04050f', overflow: 'hidden'}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="whipBlur" x="-20%" y="0" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} />
        </filter>
      </svg>
      <AbsoluteFill
        style={{
          transform: `translate(${sh.x + sh2.x}px, ${sh.y + sh2.y}px) scale(${z})`,
          transformOrigin: '50% 46%',
          filter: blur > 0.5 ? 'url(#whipBlur)' : undefined,
        }}
      >
        <AbsoluteFill style={{transform: `translateX(${panX}px)`}}>
          <Corridor t={t} camZ={camZ} />
          {[...PEDESTALS]
            .map((p, i) => ({...p, i, dz: p.z - camZ}))
            .sort((a, b) => b.dz - a.dz)
            .map((p) => (
              <Pedestal key={p.i} t={t} x={p.x} z={p.dz} yaw={p.yaw} id={`ped${p.i}`} />
            ))}
          <VaultDoor t={t} />
        </AbsoluteFill>
        <AbsoluteFill style={{transform: `translateX(${panX + 1080}px)`}}>
          {whipK > 0 && <Printer t={t} />}
        </AbsoluteFill>
        <Sparks
          t={t}
          bursts={GOLD.sparks.map((at, i) => ({at, x: 540 + (i - 1) * 240, y: 1305, count: 34, speed: 1300, colors: [C.gold, '#fff', '#ffa531'], gravity: 2600, life: 0.7, spread: 2.4, seed: 20 + i }))}
        />
      </AbsoluteFill>

      {/* ERROR sign */}
      {errOn && (
        <div
          style={{
            position: 'absolute',
            left: 540,
            top: 610,
            transform: `translate(-50%,-50%) translateX(${errFlick < 0.5 ? (hash(Math.floor(t * 40)) - 0.5) * 50 : 0}px) scale(${1.35 - 0.35 * errIn})`,
            opacity: errFlick,
            fontFamily: FONT_EN,
            fontWeight: 900,
            fontSize: 150,
            letterSpacing: 8,
            color: '#ffd5dc',
            padding: '10px 40px',
            border: `8px solid ${C.red}`,
            borderRadius: 26,
            textShadow: `0 0 6px #fff, 0 0 16px ${C.red}, 0 0 40px ${C.red}, 0 0 90px ${C.red}`,
            boxShadow: `0 0 26px ${C.red}, inset 0 0 26px ${C.red}`,
            background: 'rgba(40,0,8,0.55)',
          }}
        >
          ERROR
        </div>
      )}

      <NeonText t={t} text="نادر" at={GOLD.rare} out={GOLD.textOut} size={250} color={C.gold} color2="#ff9a1f" x={540} y={300} w={760} seed={31} />
      <NeonText t={t} text="لا يمكن طباعته" at={GOLD.error + 0.12} out={GOLD.textOut + 0.05} size={92} color={C.red} color2={C.magenta} x={540} y={1560} w={900} seed={32} />
      <Flash t={t} at={GOLD.error} color={C.red} dur={0.3} peak={0.55} />
      <PowerGlow t={t} />
    </AbsoluteFill>
  );
};

/** Warm light that blooms through the door gap as it opens. */
const PowerGlow: React.FC<{t: number}> = ({t}) => {
  const k = prog(t, GOLD.doorOpen, GOLD.doorOpen + 0.2) * (1 - prog(t, GOLD.doorOpen + 0.25, GOLD.doorOpen + 0.7));
  if (k <= 0) return null;
  return <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 46%, rgba(255,200,61,${0.55 * k}), rgba(255,200,61,0) 60%)`, mixBlendMode: 'screen', opacity: powerOn(t, GOLD.doorOpen, 0.2, 4)}} />;
};
