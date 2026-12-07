import React from 'react';
import {C} from '../theme';
import {easeInOut, backOut, lerp} from '../lib/anim';

/**
 * The recurring cutout trader. Built from separate paper pieces
 * (legs, torso, head, upper arms, forearms, hands) that pivot at the joints.
 *
 * Arm angles (degrees): sh > 0 swings the upper arm outward/up,
 * el > 0 bends the forearm inward toward the chest, el < 0 folds it outward/up.
 */
export type Mouth = 'smile' | 'grin' | 'o' | 'yawn' | 'flat' | 'worry';
export type Hand = 'fist' | 'open' | 'thumb' | 'point' | 'phone';

export type Pose = {
  x: number;
  y: number;
  rot: number; // body lean around the hips
  squash: number; // vertical stretch of the upper body
  head: number; // head tilt
  shL: number;
  elL: number;
  shR: number;
  elR: number;
  pupilX: number; // -1..1
  pupilY: number; // -1..1
  lid: number; // 0 open .. 1 closed
  eye: number; // eye size (1 normal, 1.3 wide)
  brow: number; // brow raise in px
  browTilt: number; // + worried
  mouth: Mouth;
  mouthOpen: number; // 0..1 for yawn / o
  handL: Hand;
  handR: Hand;
  watch: number; // 0/1 show watch on the left wrist
};

export const BASE_POSE: Pose = {
  x: 0,
  y: 0,
  rot: 0,
  squash: 1,
  head: 0,
  shL: 8,
  elL: 6,
  shR: 8,
  elR: 6,
  pupilX: 0,
  pupilY: 0,
  lid: 0,
  eye: 1,
  brow: 0,
  browTilt: 0,
  mouth: 'smile',
  mouthOpen: 0,
  handL: 'fist',
  handR: 'fist',
  watch: 0,
};

type EaseName = 'ease' | 'back' | 'snap';
export type PoseKey = [number, Partial<Pose>, EaseName?];

const EASES: Record<EaseName, (t: number) => number> = {
  ease: easeInOut,
  back: backOut,
  snap: (t) => 1 - Math.pow(1 - t, 4),
};

/** Interpolates keyframed poses. Numbers tween; mouth/hands switch at mid-move. */
export const poseAt = (frame: number, keys: PoseKey[], base: Pose = BASE_POSE): Pose => {
  const full: Pose[] = [];
  let acc = base;
  for (const k of keys) {
    acc = {...acc, ...k[1]};
    full.push(acc);
  }
  if (keys.length === 0) return base;
  if (frame <= keys[0][0]) return full[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const f0 = keys[i][0];
    const f1 = keys[i + 1][0];
    if (frame >= f0 && frame < f1) {
      const raw = (frame - f0) / Math.max(1, f1 - f0);
      const t = EASES[keys[i + 1][2] ?? 'ease'](raw);
      const a = full[i];
      const b = full[i + 1];
      const out = {...a} as Pose;
      (Object.keys(a) as (keyof Pose)[]).forEach((key) => {
        const va = a[key];
        const vb = b[key];
        if (typeof va === 'number' && typeof vb === 'number') {
          (out as Record<string, unknown>)[key] = lerp(va, vb, t);
        } else {
          (out as Record<string, unknown>)[key] = raw < 0.5 ? va : vb;
        }
      });
      return out;
    }
  }
  return full[full.length - 1];
};

/** Natural blink every few seconds (keeps the character alive). */
const blinkAmount = (frame: number, offset: number) => {
  const period = 96;
  const p = (frame + offset) % period;
  if (p > 5) return 0;
  return Math.sin((p / 5) * Math.PI);
};

const JACKET = C.goldDark;
const JACKET_SHADE = C.goldDeep;
const ARM_W = 34;
const UPPER = 92;
const FORE = 86;

const HandShape: React.FC<{hand: Hand; counter: number; frame: number}> = ({hand, counter, frame}) => {
  // Hands are drawn upright in screen space (counter-rotated).
  const skin = C.skin;
  return (
    <g transform={`rotate(${counter})`}>
      {hand === 'open' ? (
        <g filter="url(#paperSm)">
          <rect x={-21} y={-30} width={42} height={44} rx={16} fill={skin} />
          {[-15, -5, 5, 15].map((fx, i) => (
            <rect key={i} x={fx - 5} y={-52 + Math.abs(i - 1.5) * 4} width={10} height={30} rx={5} fill={skin} />
          ))}
          <rect x={16} y={-18} width={24} height={11} rx={5.5} fill={skin} transform="rotate(-30 16 -12)" />
        </g>
      ) : hand === 'thumb' ? (
        <g filter="url(#paperSm)">
          <rect x={-22} y={-20} width={44} height={40} rx={14} fill={skin} />
          <rect x={-22} y={-56} width={15} height={42} rx={7.5} fill={skin} />
          {[-10, 0, 10].map((fy, i) => (
            <line key={i} x1={-6} y1={fy - 4} x2={14} y2={fy - 4} stroke={C.skinShade} strokeWidth={2.5} strokeLinecap="round" />
          ))}
        </g>
      ) : hand === 'point' ? (
        <g filter="url(#paperSm)">
          <circle r={20} fill={skin} />
          <rect x={-5} y={-50} width={11} height={38} rx={5.5} fill={skin} />
        </g>
      ) : hand === 'phone' ? (
        <g>
          <g filter="url(#paperSm)">
            <rect x={-34} y={-62} width={68} height={116} rx={12} fill={C.ink} />
            <rect x={-28} y={-54} width={56} height={98} rx={7} fill={C.bg3} />
          </g>
          {/* screen: rising mini chart */}
          <polyline
            points="-20,28 -8,14 2,20 12,0 22,-24"
            fill="none"
            stroke={C.gold}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.6 + 0.4 * Math.sin(frame / 6) ** 2}
          />
          <circle r={19} cy={44} fill={skin} filter="url(#paperSm)" />
        </g>
      ) : (
        <circle r={21} fill={skin} filter="url(#paperSm)" />
      )}
    </g>
  );
};

const Arm: React.FC<{
  side: 'L' | 'R';
  sh: number;
  el: number;
  hand: Hand;
  bodyRot: number;
  watch: boolean;
  frame: number;
}> = ({side, sh, el, hand, bodyRot, watch, frame}) => {
  const sx = side === 'L' ? -76 : 76;
  const upperRot = side === 'L' ? sh : -sh;
  const foreRot = side === 'L' ? -el : el;
  const total = bodyRot + upperRot + foreRot;
  return (
    <g transform={`translate(${sx} -350) rotate(${upperRot})`}>
      <rect x={-ARM_W / 2} y={-14} width={ARM_W} height={UPPER + 20} rx={ARM_W / 2} fill={JACKET} filter="url(#paperSm)" />
      <g transform={`translate(0 ${UPPER}) rotate(${foreRot})`}>
        <rect x={-15} y={-12} width={30} height={FORE + 10} rx={15} fill={JACKET} filter="url(#paperSm)" />
        <rect x={-15} y={FORE - 14} width={30} height={14} rx={4} fill={C.cream} filter="url(#paperSm)" />
        {watch ? (
          <g filter="url(#paperSm)">
            <rect x={-17} y={FORE - 34} width={34} height={14} rx={3} fill={C.ink} />
            <circle cx={side === 'L' ? 17 : -17} cy={FORE - 27} r={11} fill={C.gold} />
            <circle cx={side === 'L' ? 17 : -17} cy={FORE - 27} r={7} fill={C.cream} />
          </g>
        ) : null}
        <g transform={`translate(0 ${FORE + 16})`}>
          <HandShape hand={hand} counter={-total} frame={frame} />
        </g>
      </g>
    </g>
  );
};

const Eye: React.FC<{cx: number; p: Pose; id: string; lid: number}> = ({cx, p, id, lid}) => {
  const rx = 16 * p.eye;
  const ry = 20 * p.eye;
  const cy = -88;
  if (lid > 0.88) {
    return <path d={`M ${cx - 15} ${cy + 2} Q ${cx} ${cy + 11} ${cx + 15} ${cy + 2}`} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
  }
  return (
    <g>
      <clipPath id={id}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
      </clipPath>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFDF6" />
      <g clipPath={`url(#${id})`}>
        <circle cx={cx + p.pupilX * 6} cy={cy + 3 + p.pupilY * 7} r={9.5} fill={C.ink} />
        <circle cx={cx + p.pupilX * 6 + 3} cy={cy - 1 + p.pupilY * 7} r={3} fill="#fff" />
        <rect x={cx - rx - 2} y={cy - ry - 2} width={rx * 2 + 4} height={(ry * 2 + 4) * lid} fill={C.skin} />
      </g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={C.ink} strokeWidth={2.5} />
    </g>
  );
};

const MouthShape: React.FC<{p: Pose}> = ({p}) => {
  const y = -40;
  switch (p.mouth) {
    case 'grin':
      return (
        <g>
          <path d={`M -24 ${y - 6} Q 0 ${y + 30} 24 ${y - 6} Z`} fill="#3A1F1A" />
          <path d={`M -12 ${y + 9} Q 0 ${y + 18} 12 ${y + 9} Q 0 ${y + 4} -12 ${y + 9} Z`} fill="#C96A5E" />
        </g>
      );
    case 'o':
      return <ellipse cx={0} cy={y + 2} rx={9 + p.mouthOpen * 3} ry={11 + p.mouthOpen * 6} fill="#3A1F1A" />;
    case 'yawn':
      return (
        <g>
          <ellipse cx={0} cy={y + 2} rx={14 + p.mouthOpen * 6} ry={6 + p.mouthOpen * 18} fill="#3A1F1A" />
          <ellipse cx={0} cy={y + 8 + p.mouthOpen * 8} rx={8 + p.mouthOpen * 3} ry={3 + p.mouthOpen * 6} fill="#C96A5E" />
        </g>
      );
    case 'flat':
      return <line x1={-14} y1={y} x2={14} y2={y} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />;
    case 'worry':
      return <path d={`M -16 ${y + 6} Q 0 ${y - 6} 16 ${y + 6}`} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
    default:
      return <path d={`M -19 ${y - 5} Q 0 ${y + 13} 19 ${y - 5}`} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
  }
};

export const Trader: React.FC<{
  pose: Pose;
  x: number; // feet centre
  y: number;
  scale?: number;
  frame: number;
  id: string;
  blinkOffset?: number;
  shadow?: boolean;
}> = ({pose, x, y, scale = 1, frame, id, blinkOffset = 0, shadow = true}) => {
  const p = pose;
  // gentle breathing
  const breath = Math.sin((frame / 30) * ((Math.PI * 2) / 2.8));
  const squash = p.squash + breath * 0.008;
  const lid = Math.max(p.lid, p.lid < 0.5 ? blinkAmount(frame, blinkOffset) : 0);
  const headTilt = p.head + breath * 0.8;
  return (
    <g transform={`translate(${x + p.x} ${y}) scale(${scale})`}>
      {shadow ? <ellipse cx={0} cy={4} rx={95 - Math.min(40, -p.y * 0.3)} ry={16} fill="#000" opacity={0.4} /> : null}
      <g transform={`translate(0 ${p.y})`}>
        {/* legs */}
        <g filter="url(#paper)">
          <rect x={-50} y={-205} width={42} height={192} rx={10} fill={C.trousers} />
          <rect x={8} y={-205} width={42} height={192} rx={10} fill={C.trousers} />
          <ellipse cx={-34} cy={-10} rx={36} ry={15} fill={C.shoe} />
          <ellipse cx={34} cy={-10} rx={36} ry={15} fill={C.shoe} />
        </g>
        {/* upper body pivots at the hips */}
        <g transform={`rotate(${p.rot} 0 -195) translate(0 -195) scale(1 ${squash}) translate(0 195)`}>
          {/* torso */}
          <g filter="url(#paper)">
            <path d="M -74 -188 L -86 -338 Q -82 -370 -50 -374 L 50 -374 Q 82 -370 86 -338 L 74 -188 Q 0 -178 -74 -188 Z" fill={JACKET} />
          </g>
          <g filter="url(#paperSm)">
            <path d="M -32 -374 L 0 -292 L 32 -374 Z" fill={C.cream} />
            <path d="M -9 -364 L 9 -364 L 13 -296 L 0 -278 L -13 -296 Z" fill={C.ink} />
            <path d="M -32 -374 L 0 -292 L -22 -300 L -46 -362 Z" fill={JACKET_SHADE} />
            <path d="M 32 -374 L 0 -292 L 22 -300 L 46 -362 Z" fill={JACKET_SHADE} />
            <circle cx={0} cy={-250} r={6} fill={C.goldDeep} />
            <circle cx={0} cy={-220} r={6} fill={C.goldDeep} />
            <rect x={36} y={-300} width={28} height={8} rx={3} fill={C.cream} />
          </g>
          {/* head pivots at the neck */}
          <g transform={`translate(0 -370) rotate(${headTilt})`}>
            <rect x={-15} y={-20} width={30} height={28} rx={8} fill={C.skinShade} filter="url(#paperSm)" />
            <g filter="url(#paper)">
              <circle cx={-72} cy={-76} r={15} fill={C.skin} />
              <circle cx={72} cy={-76} r={15} fill={C.skin} />
              <circle cx={0} cy={-80} r={76} fill={C.skin} />
            </g>
            <g filter="url(#paperSm)">
              <path d="M -76 -84 Q -80 -160 0 -160 Q 72 -162 78 -96 Q 60 -128 18 -122 Q -30 -134 -52 -104 Q -64 -96 -76 -84 Z" fill={C.hair} />
            </g>
            {/* face */}
            <circle cx={-46} cy={-54} r={11} fill="#E59C80" opacity={0.45} />
            <circle cx={46} cy={-54} r={11} fill="#E59C80" opacity={0.45} />
            <Eye cx={-27} p={p} id={`${id}-eL`} lid={lid} />
            <Eye cx={27} p={p} id={`${id}-eR`} lid={lid} />
            <rect
              x={-27 - 15}
              y={-124 - p.brow * 1 - (p.eye - 1) * 20}
              width={30}
              height={7}
              rx={3.5}
              fill={C.hair}
              transform={`rotate(${-p.browTilt} -27 ${-120 - p.brow})`}
            />
            <rect
              x={27 - 15}
              y={-124 - p.brow * 1 - (p.eye - 1) * 20}
              width={30}
              height={7}
              rx={3.5}
              fill={C.hair}
              transform={`rotate(${p.browTilt} 27 ${-120 - p.brow})`}
            />
            <ellipse cx={0} cy={-64} rx={8} ry={6} fill={C.skinShade} />
            <MouthShape p={p} />
          </g>
          {/* arms on top */}
          <Arm side="L" sh={p.shL} el={p.elL} hand={p.handL} bodyRot={p.rot} watch={p.watch > 0.5} frame={frame} />
          <Arm side="R" sh={p.shR} el={p.elR} hand={p.handR} bodyRot={p.rot} watch={false} frame={frame} />
        </g>
      </g>
    </g>
  );
};

/** Screen position of a hand (for ripples, props and connector lines). */
export const handPos = (p: Pose, side: 'L' | 'R', x: number, y: number, scale = 1) => {
  const r = (deg: number) => (deg * Math.PI) / 180;
  const upperRot = side === 'L' ? p.shL : -p.shR;
  const foreRot = side === 'L' ? -p.elL : p.elR;
  const sx = side === 'L' ? -76 : 76;
  const ex = sx - UPPER * Math.sin(r(upperRot));
  const ey = -350 + UPPER * Math.cos(r(upperRot));
  const hx = ex - (FORE + 16) * Math.sin(r(upperRot + foreRot));
  const hy0 = ey + (FORE + 16) * Math.cos(r(upperRot + foreRot));
  const hy = (hy0 + 195) * p.squash - 195;
  const c = Math.cos(r(p.rot));
  const s = Math.sin(r(p.rot));
  const rx = hx * c - (hy + 195) * s;
  const ry = hx * s + (hy + 195) * c - 195;
  return {x: x + p.x + rx * scale, y: y + (p.y + ry) * scale};
};
