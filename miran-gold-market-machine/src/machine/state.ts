/**
 * Derived machine state as a pure function of time (seconds). Both the 3D scene and the
 * HUD read from here, so a gauge, a glow and a callout always agree.
 */
import {bump, clamp, damped, flickerOn, integral, kick, lerp, ramp, springAt, track, EASE} from '../design/motion';
import {DURATION_S, GAUGE_SHUDDER, GAUGES, MACHINE, SLOWMO, SYNC_WAVE} from '../timeline';

/* ---------------- time warp (slow motion) ---------------- */

export const speedAt = (t: number) => {
  const {t0, t1, ramp: r, speed} = SLOWMO;
  const k = ramp(t, t0 - r / 2, t0 + r / 2) * (1 - ramp(t, t1 - r / 2, t1 + r / 2));
  return lerp(1, speed, k);
};
/** Animation time: real time with the slow-motion window stretched. Mechanical motion runs on this. */
export const animTime = integral(speedAt, DURATION_S + 1);
export const slowmoAmount = (t: number) => (1 - speedAt(t)) / (1 - SLOWMO.speed);

/* ---------------- gauges ---------------- */

const gTracks = {gold: track(GAUGES.gold), usd: track(GAUGES.usd), btc: track(GAUGES.btc)};

const syncWave = (t: number) => {
  const {t0, t1, amp, freq} = SYNC_WAVE;
  const env = ramp(t, t0, t0 + 0.6) * (1 - ramp(t, t1 - 0.9, t1));
  return amp * env * Math.sin(2 * Math.PI * freq * (t - t0));
};

export const gauge = (k: 'gold' | 'usd' | 'btc', t: number) => {
  let v = gTracks[k](t);
  for (const s of GAUGE_SHUDDER) v += s.amp * damped(t, s.t0, 7, 3.5) * (k === 'gold' ? -1 : 1);
  v += syncWave(t);
  return clamp(v, 0.04, 1);
};

/* ---------------- structure ---------------- */

export const explodeAt = (t: number) => {
  const {apart, together} = MACHINE.explode;
  const out = springAt(t, apart, {damping: 16, stiffness: 70});
  const back = springAt(t, together, {damping: 9, stiffness: 170, mass: 0.8});
  return out - back;
};

const shellTrack = track(MACHINE.shellOpacity);
export const shellOpacity = (t: number) => shellTrack(t);
/** Scan ring that sweeps up the shell as it turns to glass (and back down at the loop). */
export const scanRing = (t: number) => {
  const up = ramp(t, 1.3, 2.5, EASE.inOut);
  const down = ramp(t, 55.3, 56.9, EASE.inOut);
  if (up > 0 && up < 1) return {k: up, on: Math.sin(Math.PI * up)};
  if (down > 0 && down < 1) return {k: 1 - down, on: Math.sin(Math.PI * down)};
  return {k: 0, on: 0};
};

/** Accent light level of module i (0..~1.3). */
export const moduleLevel = (i: number, t: number) => {
  const standby = 0.32 * flickerOn(t, MACHINE.moduleStandby[i], 0.3);
  const tease = flickerOn(t, MACHINE.moduleTease[i], 0.55);
  const rest = ramp(t, MACHINE.moduleRest[i], MACHINE.moduleRest[i] + 0.8);
  const active = 0.7 * tease * (1 - rest) + 0.15 * rest;
  const finale = 0.75 * flickerOn(t, MACHINE.finaleLight[i], 0.3);
  const dim = dimAt(t);
  // Fades out for the loop: the opening frame has the modules dark.
  return (standby + active + finale) * (1 - 0.85 * dim) * (1 - ramp(t, 55.6, 56.8));
};

/* ---------------- rates ---------------- */

const rateTrack = track(MACHINE.rate);
/** Dial level 0..1, stepping in ratchet clicks while it turns. */
export const rateLevel = (t: number) => {
  const raw = rateTrack(t);
  for (const s of MACHINE.rateSteps) {
    if (t > s.t0 && t < s.t1) {
      const a = rateTrack(s.t0);
      const b = rateTrack(s.t1);
      const k = (t - s.t0) / (s.t1 - s.t0);
      const stepped = Math.floor(k * s.n) / s.n;
      const local = (k * s.n) % 1;
      const snap = stepped + EASE.out(clamp(local * 3)) / s.n;
      return lerp(a, b, Math.min(1, snap));
    }
  }
  return raw;
};

/** Gavel arm angle (radians, negative = raised). */
export const gavelAngle = (t: number) => {
  const {lift, strike} = MACHINE.gavel;
  const raise = -0.95 * ramp(t, lift, strike - 0.12, EASE.inOut);
  const hit = ramp(t, strike - 0.12, strike, EASE.in);
  const base = lerp(raise, 0.12, hit);
  const rebound = t > strike ? -0.22 * Math.abs(damped(t, strike, 2.2, 6)) : 0;
  const settle = ramp(t, strike + 0.3, strike + 1.2);
  return lerp(base + rebound, 0, settle * (t > strike ? 1 : 0));
};

/* ---------------- inflation ---------------- */

const pressureTrack = track(MACHINE.pressure);
export const pressure = (t: number) => pressureTrack(t) + 0.04 * damped(t, 24.7, 9, 3);

/* ---------------- jobs ---------------- */

export const caseOpen = (t: number) => {
  const open = springAt(t, MACHINE.caseOpen, {damping: 13, stiffness: 80});
  const close = springAt(t, 46.7, {damping: 18, stiffness: 140});
  return clamp(open - close, -0.05, 1.1);
};
const jobsTrack = track(MACHINE.jobs);
export const jobsLevel = (t: number) => jobsTrack(t);

/* ---------------- crypto ---------------- */

const btcMult = track(MACHINE.btcMultiply);
export const btcMultiply = (t: number) => btcMult(t);
const fanTrack = track(MACHINE.fan);
export const fanAngle = integral((t) => 14 * fanTrack(t) * speedAt(t), DURATION_S + 1);
export const energyFlow = (t: number) => {
  const {t0, t1} = MACHINE.energyFlow;
  return ramp(t, t0, t0 + 0.4) * (1 - ramp(t, t1 - 0.6, t1));
};

/* ---------------- balance ---------------- */

export const balance = (t: number) => {
  const {rise, plates, tip, glint, sink} = MACHINE.balance;
  const up = springAt(t, rise, {damping: 12, stiffness: 90}) * (1 - ramp(t, sink, sink + 0.9));
  const platesIn = ramp(t, plates, plates + 0.65, EASE.outBack);
  const tilt = -0.12 * springAt(t, tip, {damping: 7, stiffness: 110});
  const glow = t > glint ? 0.55 + 0.45 * Math.sin(2 * Math.PI * 1.4 * (t - glint) - Math.PI / 2) : 0;
  return {up, platesIn, tilt, glint: glow * up};
};

/* ---------------- outputs ---------------- */

const dimTrack = track(MACHINE.dim);
export const dimAt = (t: number) => dimTrack(t);

/** Hook ignition (t=0) and the matching recharge into the loop. */
export const ignition = (t: number) => {
  const fire = kick(t, MACHINE.ignite, 2.2);
  const recharge = ramp(t, MACHINE.recharge, DURATION_S, EASE.in);
  return Math.max(fire, recharge);
};
/** Output jolt: a sharp damped kick at the hook, the finale snap and the shudder moments. */
export const jolt = (t: number) =>
  damped(t, 0, 4.5, 4.5) + 0.45 * damped(t, 47.15, 5, 5) + 0.6 * damped(t, 25.75, 9, 4) + 0.35 * damped(t, 36.05, 6, 5);

export const goldGlow = (t: number) => {
  const g = gauge('gold', t);
  return (0.25 + 1.7 * clamp((g - 0.15) / 0.8)) * (1 - 0.75 * dimAt(t)) + 1.5 * ignition(t);
};
export const usdGlow = (t: number) => (0.2 + 1.5 * clamp((gauge('usd', t) - 0.3) / 0.65)) * (1 - 0.8 * dimAt(t)) + 1.2 * ignition(t);
export const btcGlow = (t: number) => (0.25 + 1.4 * clamp((gauge('btc', t) - 0.3) / 0.65)) * (1 - 0.8 * dimAt(t)) + 1.2 * ignition(t);

const LOOP_END = DURATION_S;
/** Rotation that ends on an exact multiple of `period` at the loop point, so the last frame matches the first. */
const looped = (raw: (t: number) => number, period: number) => {
  const endRaw = raw(LOOP_END);
  const target = Math.round(endRaw / period) * period;
  return (t: number) => raw(t) + (target - endRaw) * ramp(t, LOOP_END - 2.2, LOOP_END, EASE.inOut);
};

const spinBoost = (t: number) => 9 * kick(t, 0, 1.6);
export const turbineAngle = looped(
  integral((t) => (1.2 + 9 * gauge('usd', t) ** 2 + spinBoost(t)) * speedAt(t), DURATION_S + 1),
  (2 * Math.PI) / 9,
);
export const btcOutAngle = looped(
  integral((t) => (0.6 + 2.6 * gauge('btc', t) ** 2 + 0.7 * spinBoost(t)) * speedAt(t), DURATION_S + 1),
  2 * Math.PI,
);
/** Gold bar spin on its piston (only the hook spin and a slow turn). */
export const goldSpin = looped(integral((t) => (0.15 + 0.7 * spinBoost(t)) * speedAt(t), DURATION_S + 1), Math.PI);
/** Gold piston stroke: its speed follows the gold gauge (slows and dims when gold is hurt). */
const goldPhase = integral((t) => (0.25 + 1.3 * gauge('gold', t)) * speedAt(t), DURATION_S + 1);
export const goldPistonLift = (t: number) => {
  const p = goldPhase(t);
  const endP = goldPhase(LOOP_END);
  const fix = (Math.round(endP) - endP) * ramp(t, LOOP_END - 2.2, LOOP_END);
  return 0.16 + 0.12 * Math.sin(2 * Math.PI * (p + fix) - Math.PI / 2);
};
export const coreSpin = looped(integral((t) => (0.8 + 5 * kick(t, 0, 1.4)) * speedAt(t), DURATION_S + 1), 2 * Math.PI);

/** Gear rotation shared by all modules (radians), always moving. */
export const driveAngle = looped(integral((t) => (0.9 + 0.6 * bump(t, 46.6, 2)) * speedAt(t), DURATION_S + 1), Math.PI / 6);

/** Gold particle stream in the CTA and the logo reveal. */
export const cta = (t: number) => {
  const {goldFlow, logo} = MACHINE;
  return {
    flow: ramp(t, goldFlow.t0, goldFlow.t1, EASE.inOut),
    flowOn: ramp(t, goldFlow.t0, goldFlow.t0 + 0.3) * (1 - ramp(t, logo.in + 0.4, logo.in + 1.0)),
    logoIn: ramp(t, logo.in, logo.in + 0.9, EASE.out),
    sweep: ramp(t, logo.sweep, logo.sweep + 1.1, EASE.inOut),
    logoOut: ramp(t, logo.out, logo.gone, EASE.in),
    returnFlow: ramp(t, logo.out, logo.gone + 0.4, EASE.inOut),
  };
};
