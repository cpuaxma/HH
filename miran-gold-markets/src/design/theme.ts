/** Shared design system: palettes per scene, brand colours, type and the social safe area. */
import type {SceneId} from '../timeline';

export interface Palette {
  /** Background gradient, top → bottom. */
  top: string;
  bottom: string;
  /** Soft glow behind the hero and the light rays radiating from it. */
  glow: string;
  rays: string;
  /** Rim lights (left / right, from behind) and key-light tint. */
  rimA: string;
  rimB: string;
  key: string;
  /** Accent for pills and sparkles. */
  accent: string;
}

export const PALETTES: Record<SceneId, Palette> = {
  hook: {top: '#0b1f4d', bottom: '#02040f', glow: '#2f6bff', rays: '#7fb0ff', rimA: '#4f8dff', rimB: '#9fd0ff', key: '#ffffff', accent: '#8fc1ff'},
  // same light as the hook: the two scenes are one continuous shot
  grid: {top: '#0b1f4d', bottom: '#02040f', glow: '#2f6bff', rays: '#7fb0ff', rimA: '#4f8dff', rimB: '#9fd0ff', key: '#ffffff', accent: '#5ff2c8'},
  fomc: {top: '#d9826a', bottom: '#240b4d', glow: '#c98bd6', rays: '#ffcfae', rimA: '#b78cff', rimB: '#ffb07a', key: '#fff3ea', accent: '#ffcaa6'},
  cpi: {top: '#7d0a1a', bottom: '#050003', glow: '#ff3b2f', rays: '#ff7a4d', rimA: '#ff4a3d', rimB: '#ffb36b', key: '#ffe8e0', accent: '#ff8a6b'},
  nfp: {top: '#0c6448', bottom: '#040b24', glow: '#2fe0a0', rays: '#8affd0', rimA: '#33e6a6', rimB: '#5aa0ff', key: '#f2fff9', accent: '#6dffc4'},
  crypto: {top: '#0d5966', bottom: '#010506', glow: '#21d4e8', rays: '#8ff6ff', rimA: '#2be3f2', rimB: '#ffb347', key: '#ffffff', accent: '#7ff3ff'},
  caution: {top: '#c2791c', bottom: '#141518', glow: '#ffb347', rays: '#ffd28a', rimA: '#ffbf5e', rimB: '#8a9bb5', key: '#fff6e6', accent: '#ffcf7a'},
  cta: {top: '#16110a', bottom: '#030304', glow: '#b8862f', rays: '#ffd98a', rimA: '#ffcf6b', rimB: '#ffe9b8', key: '#fff8ea', accent: '#f3c969'},
};

export const BRAND = {
  gold: '#f5c451',
  goldDeep: '#b8860b',
  bitcoin: '#f7931a',
  dollar: '#19c37d',
  white: '#ffffff',
};

export const FONTS = {
  arabic: 'Cairo',
  wordmark: 'Cormorant Garamond',
};

/**
 * Safe area for Reels / TikTok / Shorts at 1080×1920: keep text clear of the right-hand
 * action column and the bottom caption/handle zone.
 */
export const SAFE = {
  left: 80,
  right: 170,
  /** Lower-third caption band (top edge, and the max bottom edge of the pill). */
  captionTop: 1190,
  captionBottom: 1520,
};

/**
 * Where the 3D "stage" sits on screen. The camera uses a lens shift so the world origin
 * lands at this fraction of the frame height (from the top), leaving the lower third for text.
 */
export const STAGE_Y = 0.39;
