/** Shared colour system for the 3D machine and the HUD. */
export const PALETTE = {
  bg: '#0B1026',
  bgDeep: '#050816',
  grid: '#1C2C63',
  gridHot: '#2F4AA8',
  gold: '#FFC83D',
  goldDeep: '#C9871B',
  goldHot: '#FFE7A0',
  orange: '#FF8A1F',
  yellow: '#FFD23F',
  steel: '#A9B4CC',
  steelDark: '#2B3454',
  marble: '#EEF0F6',
  violet: '#8B5CF6',
  crimson: '#FF4A2E',
  emerald: '#12D68F',
  cyan: '#22D3EE',
  usd: '#4F8BFF',
  btc: '#F7931A',
  red: '#E5383B',
  ink: '#141A33',
  white: '#F5F7FF',
} as const;

/** Accent per module, top to bottom: rates, inflation, jobs, crypto. */
export const MODULE_ACCENTS = [PALETTE.violet, PALETTE.crimson, PALETTE.emerald, PALETTE.cyan] as const;

export const FONTS = {
  arabic: '"Cairo", sans-serif',
  pixel: '"Press Start 2P", monospace',
  brand: '"Playfair Display", serif',
  ui: '"Cairo", sans-serif',
} as const;
