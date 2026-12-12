// Jewel-toned glass on charcoal. Every glass colour has a light, base and deep tone.
export const LEAD = '#0b0a09';
export const BG = '#121012';

export const GLASS = {
  gold: ['#F6DC86', '#D4AF37', '#8E6E14'],
  amber: ['#F0A84A', '#C8731E', '#7A3F0C'],
  ruby: ['#E0475A', '#9B1B30', '#560A18'],
  cobalt: ['#5B86E5', '#1F3F9B', '#0E1F57'],
  emerald: ['#4CC489', '#116B47', '#063B26'],
  steel: ['#D2DEEA', '#8FA3B8', '#4E6175'],
  skin: ['#F7D3A6', '#E2A774', '#9A6338'],
  pearl: ['#FFF8E6', '#EADDBB', '#A89A76'],
  violet: ['#A47BD6', '#5A2E8F', '#2E1550'],
} as const;
export type GlassName = keyof typeof GLASS;
export const G = (n: GlassName) => `url(#g-${n})`;

export const hexToRgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const mix = (a: string, b: string, t: number) => {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
/** 0..1 progress of t through [a,b], eased */
export const prog = (t: number, a: number, b: number, fn = ease) => fn(clamp((t - a) / (b - a)));
export const backOut = (t: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  t = clamp(t);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
