/**
 * Pure geometry of the machine (no three.js objects): module heights for a given
 * explode amount, part offsets, and the world-space anchors the HUD callouts point at.
 * Front of the machine faces +Z; the camera azimuth 0 looks at it head-on.
 */

export type V3 = [number, number, number];

export const MODULE_H = 2.4;
export const MODULE_R = 2.0;
export const BASE_TOP = 1.65;
export const FLOOR_Y = -1.45;
const GAP_ASM = 0.14;
const GAP_EXP = 1.4;

export const MODULE_IDS = ['rate', 'inflation', 'jobs', 'crypto'] as const;
export type ModuleId = (typeof MODULE_IDS)[number];

/** Gap between modules: explode 0 = assembled, 1 = exploded. Overshoot allowed (springs). */
export const gapFor = (explode: number) => Math.max(0.03, GAP_ASM + (GAP_EXP - GAP_ASM) * explode);

/** Centre height of module i (0 = rates at the top … 3 = crypto just above the base). */
export const moduleY = (i: number, explode: number) => {
  const g = gapFor(explode);
  return BASE_TOP + g + MODULE_H / 2 + (3 - i) * (MODULE_H + g);
};

const ys = (e: number) => ({
  rate: moduleY(0, e),
  inflation: moduleY(1, e),
  jobs: moduleY(2, e),
  crypto: moduleY(3, e),
});
/** Module centres when assembled / exploded, for camera keyframes. */
export const Y_ASM = ys(0);
export const Y_EXP = ys(1);

/** Output stage at the base (world coordinates; the base never moves). */
export const OUT = {
  goldPiston: [-1.32, -0.95, 0.7] as V3, // foot of the piston housing
  goldBarRest: -0.02, // bar height above the foot when the piston is down
  turbine: [0, -0.05, 1.0] as V3,
  btc: [1.36, 0.02, 0.7] as V3,
  core: [0, 0.95, -0.45] as V3,
};

/** Main pipes: one per module, running down the sides into the base (angle around Y, degrees). */
export const PIPE_ANGLE = [-102, 102, -132, 132];
export const PIPE_R = 2.28;
/** Link pipes between consecutive modules (front right). */
export const LINK_ANGLE = 38;
export const LINK_R = 2.12;

export const polar = (deg: number, r: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * r, Math.cos(a) * r];
};

/** Local part offsets inside each module (relative to the module centre). */
export const PART = {
  rate: {
    building: [0, 0.05, -0.55] as V3,
    pediment: [0, 1.0, -0.35] as V3,
    dial: [0, -0.32, 0.95] as V3,
    gavelPivot: [1.25, 0.15, 0.15] as V3,
    gavelHead: [1.25, -0.05, 0.75] as V3,
    coil: [-1.25, -0.2, 0.35] as V3,
  },
  inflation: {
    conveyor: [0, -0.62, 0.95] as V3,
    vessel: [-0.15, 0.25, -0.45] as V3,
    coinGear: [1.2, 0.35, 0.45] as V3,
    gauge: [-0.15, 0.55, 0.38] as V3,
  },
  jobs: {
    briefcase: [0, 0.02, -0.15] as V3,
    gears: [0, 0.35, -0.15] as V3,
    belt: [0, -0.78, 1.05] as V3,
    towers: [-1.25, -0.6, 0.35] as V3,
  },
  crypto: {
    core: [0, 0.12, 0] as V3,
    fan: [0, -0.88, 0] as V3,
    inlet: [0, 1.1, 0.6] as V3,
  },
};

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export type AnchorId =
  | 'fed'
  | 'rateDial'
  | 'gavel'
  | 'coil'
  | 'priceTag'
  | 'vessel'
  | 'coinGear'
  | 'jobsGear'
  | 'towers'
  | 'belt'
  | 'coinCore'
  | 'cryptoInlet'
  | 'goldPiston'
  | 'turbine'
  | 'btcOut'
  | 'core'
  | 'balance';

/** World position of a callout anchor at the given explode amount and balance-scale height. */
export const anchorAt = (id: AnchorId, explode: number, balanceY = 4.6): V3 => {
  const y = ys(explode);
  const m = (k: ModuleId, p: V3): V3 => add([0, y[k], 0], p);
  switch (id) {
    case 'fed':
      return m('rate', [0, 0.95, -0.3]);
    case 'rateDial':
      return m('rate', add(PART.rate.dial, [0.55, 0.35, 0.05]));
    case 'gavel':
      return m('rate', PART.rate.gavelHead);
    case 'coil':
      return m('rate', PART.rate.coil);
    case 'priceTag':
      return m('inflation', add(PART.inflation.conveyor, [-0.35, 0.3, 0.12]));
    case 'vessel':
      return m('inflation', add(PART.inflation.vessel, [0.35, 0.55, 0.3]));
    case 'coinGear':
      return m('inflation', PART.inflation.coinGear);
    case 'jobsGear':
      return m('jobs', add(PART.jobs.gears, [0.35, 0.15, 0.1]));
    case 'towers':
      return m('jobs', add(PART.jobs.towers, [0, 0.9, 0]));
    case 'belt':
      return m('jobs', PART.jobs.belt);
    case 'coinCore':
      return m('crypto', add(PART.crypto.core, [0.3, 0.3, 0.2]));
    case 'cryptoInlet':
      return m('crypto', PART.crypto.inlet);
    case 'goldPiston':
      return [OUT.goldPiston[0], 0.25, OUT.goldPiston[2] + 0.1];
    case 'turbine':
      return [OUT.turbine[0] + 0.35, OUT.turbine[1] + 0.45, OUT.turbine[2]];
    case 'btcOut':
      return [OUT.btc[0], OUT.btc[1] + 0.4, OUT.btc[2]];
    case 'core':
      return OUT.core;
    case 'balance':
      return [1.75, balanceY - 0.75, 3.7];
  }
};

export const BALANCE_Z = 3.7;
export const BALANCE_SCALE = 1.3;
