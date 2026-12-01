import React from 'react';
import {clamp as cl, draw, lerp} from '../anim';
import {interpolate} from 'remotion';
import {useLook} from '../look';
import {C, HEIGHT, LINE_GLOW, STROKE, WIDTH} from '../theme';

type V = [number, number];

/**
 * Seated stick-figure pose, side view, facing +x (towards the desk).
 * Local coords: hip at (0,0), y down, floor at y=92.
 */
export type Pose = {
  lean: number; // torso angle from vertical, degrees (+ = forward)
  hunch: number; // 0..1 spine curvature
  head: number; // extra head tilt, degrees (+ = down/forward)
  near: V; // near-hand target
  far: V; // far-hand target
  legs: number; // 0 = feet under knees, 1 = stretched out
  recline: number; // chair back angle (degrees, negative = reclined)
};

export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  lean: lerp(a.lean, b.lean, t),
  hunch: lerp(a.hunch, b.hunch, t),
  head: lerp(a.head, b.head, t),
  near: [lerp(a.near[0], b.near[0], t), lerp(a.near[1], b.near[1], t)],
  far: [lerp(a.far[0], b.far[0], t), lerp(a.far[1], b.far[1], t)],
  legs: lerp(a.legs, b.legs, t),
  recline: lerp(a.recline, b.recline, t),
});

const SPINE = 118;
const UPPER = 66;
const FORE = 64;
const rad = (d: number) => (d * Math.PI) / 180;
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];

const spinePts = (p: Pose) => {
  const a = rad(p.lean);
  const neck: V = [Math.sin(a) * SPINE, -Math.cos(a) * SPINE];
  const mid: V = [neck[0] / 2, neck[1] / 2];
  const back: V = [-Math.cos(a), -Math.sin(a)];
  const ctrl: V = [mid[0] + back[0] * p.hunch * 40, mid[1] + back[1] * p.hunch * 40];
  const at = (t: number): V => [
    2 * (1 - t) * t * ctrl[0] + t * t * neck[0],
    2 * (1 - t) * t * ctrl[1] + t * t * neck[1],
  ];
  return {neck, ctrl, shoulder: at(0.86)};
};

/** Two-bone IK, picks the lower elbow */
const ik = (s: V, t: V, a = UPPER, b = FORE): {elbow: V; hand: V} => {
  let dx = t[0] - s[0];
  let dy = t[1] - s[1];
  let d = Math.hypot(dx, dy);
  const maxD = a + b - 0.5;
  if (d > maxD) {
    dx *= maxD / d;
    dy *= maxD / d;
    d = maxD;
  }
  d = Math.max(d, Math.abs(a - b) + 1);
  const base = Math.atan2(dy, dx);
  const cosA = (a * a + d * d - b * b) / (2 * a * d);
  const off = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const e1: V = [s[0] + a * Math.cos(base + off), s[1] + a * Math.sin(base + off)];
  const e2: V = [s[0] + a * Math.cos(base - off), s[1] + a * Math.sin(base - off)];
  const elbow = e1[1] > e2[1] ? e1 : e2;
  return {elbow, hand: [s[0] + dx, s[1] + dy]};
};

const P = (v: V) => `${v[0].toFixed(2)} ${v[1].toFixed(2)}`;

/** Path with draw-on; hidden completely at 0 so round caps don't leave dots */
const Stroke: React.FC<{d: string; p: number; o?: number; w?: number; color?: string}> = ({d, p, o = 1, w = STROKE, color = C.white}) =>
  p <= 0.001 ? null : (
    <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} {...draw(p)} />
  );

const seg = (d: number, a: number, b: number) => interpolate(d, [a, b], [0, 1], cl);

type Placement = {x: number; y: number; s: number; d?: number; opacity?: number};

/** The seated figure + office chair. `d` = draw-on progress 0..1. */
export const Figure: React.FC<Placement & {pose: Pose}> = ({x, y, s, d = 1, pose, opacity = 1}) => {
  const {neck, ctrl, shoulder} = spinePts(pose);
  const ha = rad(pose.lean + pose.head);
  const hr = 25;
  const headC: V = add(neck, [Math.sin(ha) * (hr + 9), -Math.cos(ha) * (hr + 9)]);
  const neckTop: V = add(neck, [Math.sin(ha) * 9, -Math.cos(ha) * 9]);

  const nearArm = ik(shoulder, pose.near);
  const farShoulder: V = add(shoulder, [-4, 2]);
  const farArm = ik(farShoulder, pose.far);

  const knee: V = [lerp(80, 88, pose.legs), lerp(4, -2, pose.legs)];
  const foot: V = [knee[0] + lerp(6, 46, pose.legs), 90];
  const knee2: V = add(knee, [-12, 1]);
  const foot2: V = add(foot, [lerp(-20, 14, pose.legs), 0]);

  const r = rad(pose.recline);
  const backTop: V = [-42 + Math.sin(r) * 108, 10 - Math.cos(r) * 108];
  const sw = STROKE / s;

  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: LINE_GLOW, opacity}}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* chair (behind the figure) */}
        <g opacity={0.8}>
          <Stroke w={sw} p={seg(d, 0.45, 0.7)} d={`M-44 12 L36 12`} />
          <Stroke w={sw} p={seg(d, 0.55, 0.8)} d={`M-42 12 L${P(backTop)}`} />
          <Stroke w={sw} p={seg(d, 0.6, 0.85)} d={`M-2 14 L-2 66 M-2 66 L-36 88 M-2 66 L32 88`} />
          <Stroke w={sw} p={seg(d, 0.7, 0.9)} d={`M-44 88 L-30 88 M26 88 L40 88`} />
        </g>
        {/* far limbs, dimmer */}
        <Stroke w={sw} o={0.5} p={seg(d, 0.35, 0.6)} d={`M0 2 L${P(knee2)} L${P(foot2)} l16 0`} />
        <Stroke w={sw} o={0.5} p={seg(d, 0.3, 0.55)} d={`M${P(farShoulder)} L${P(farArm.elbow)} L${P(farArm.hand)}`} />
        {/* body */}
        <Stroke w={sw} p={seg(d, 0.1, 0.35)} d={`M0 0 Q${P(ctrl)} ${P(neck)} L${P(neckTop)}`} />
        {d > 0.001 ? (
          <circle
            cx={headC[0]}
            cy={headC[1]}
            r={hr}
            fill="#000"
            stroke={C.white}
            strokeWidth={sw}
            {...draw(seg(d, 0, 0.22))}
            transform={`rotate(-90 ${headC[0]} ${headC[1]})`}
          />
        ) : null}
        <Stroke w={sw} p={seg(d, 0.3, 0.58)} d={`M0 0 L${P(knee)} L${P(foot)} l18 0`} />
        <Stroke w={sw} p={seg(d, 0.28, 0.55)} d={`M${P(shoulder)} L${P(nearArm.elbow)} L${P(nearArm.hand)}`} />
      </g>
    </svg>
  );
};

/** Desk, laptop and floor line, in the same local space as the figure. `screen` = laptop glow 0..1 */
export const Desk: React.FC<Placement & {screen?: number; flash?: number; flashColor?: string}> = ({
  x,
  y,
  s,
  d = 1,
  screen = 1,
  flash = 0,
  flashColor,
  opacity = 1,
}) => {
  const sw = STROKE / s;
  const accent = useLook().accent;
  const hinge: V = [196, -30];
  const top: V = [222, -116];
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity}}>
      <defs>
        <linearGradient id={`beam${x}`} x1={hinge[0]} y1={-70} x2={20} y2={-150} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={flash > 0 ? flashColor ?? accent : accent} stopOpacity={0.32 * screen + 0.3 * flash} />
          <stop offset="1" stopColor={accent} stopOpacity={0} />
        </linearGradient>
      </defs>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* screen light falling on the figure */}
        <polygon points={`${P(hinge)} ${P(top)} 10,-210 -10,-60`} fill={`url(#beam${x})`} opacity={Math.min(1, d * 1.5)} />
        <g style={{filter: LINE_GLOW}}>
          <Stroke w={sw} o={0.35} p={seg(d, 0, 0.5)} d={`M-150 92 L380 92`} />
          <Stroke w={sw} p={seg(d, 0.1, 0.5)} d={`M96 -22 L330 -22`} />
          <Stroke w={sw} p={seg(d, 0.3, 0.65)} d={`M318 -22 L318 92 M300 -22 L300 30`} />
          {/* laptop */}
          <Stroke w={sw} p={seg(d, 0.4, 0.7)} d={`M112 -28 L${P(hinge)}`} />
          <Stroke w={sw * 1.15} p={seg(d, 0.5, 0.8)} d={`M${P(hinge)} L${P(top)}`} color={C.white} />
          <Stroke w={sw * 0.7} o={0.7} p={seg(d, 0.65, 0.9)} d={`M214 -40 L232 -104`} color={accent} />
          {/* mug */}
          <Stroke w={sw * 0.85} o={0.8} p={seg(d, 0.55, 0.9)} d={`M262 -24 L264 -60 L290 -60 L288 -24 M290 -52 q12 2 10 14 q-2 8 -12 8`} />
        </g>
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------- stock poses

/** Hunched over the keyboard; `t` drives the frantic typing jitter */
export const typingPose = (t: number, intensity = 1): Pose => {
  const a = Math.sin(t * 2.1) * intensity;
  const b = Math.sin(t * 2.1 + 2.2) * intensity;
  const liftA = Math.max(0, Math.sin(t * 4.3)) * 9 * intensity;
  const liftB = Math.max(0, Math.sin(t * 4.3 + 1.7)) * 9 * intensity;
  return {
    lean: 31 + Math.sin(t * 0.9) * 1.5 * intensity,
    hunch: 0.85,
    head: 26 + Math.sin(t * 1.3) * 3 * intensity,
    near: [150 + a * 9, -36 - liftA],
    far: [130 + b * 9, -36 - liftB],
    legs: 0,
    recline: -6,
  };
};

/** Leaning back, arms crossed */
export const relaxedPose = (t: number): Pose => {
  const br = Math.sin(t * 0.18) * 1.2; // slow breathing
  const {shoulder} = spinePts({lean: -13 + br * 0.4, hunch: 0, head: 0, near: [0, 0], far: [0, 0], legs: 1, recline: -15});
  return {
    lean: -13 + br * 0.4,
    hunch: 0.05,
    head: -4 + Math.sin(t * 0.1) * 2,
    near: [shoulder[0] + 34, shoulder[1] + 40 + br],
    far: [shoulder[0] + 26, shoulder[1] + 36 + br],
    legs: 1,
    recline: -15,
  };
};

/** Leaning in, near hand on the laptop key */
export const clickPose = (press: number): Pose => ({
  lean: 20,
  hunch: 0.25,
  head: 14,
  near: [152, -38 + press * 6],
  far: [98, -26],
  legs: 0.45,
  recline: -10,
});
