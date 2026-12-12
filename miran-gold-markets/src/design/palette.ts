/** Shared palette. Dark premium base so the gold glows; one accent per diorama. */
export const PALETTE = {
  black: '#030407',
  deep: '#050913',
  navy: '#0A1430',
  navyHi: '#13234F',
  charcoal: '#15171E',
  plinth: '#171B26',
  plinthTop: '#20242F',
  ceramic: '#D8D2C6',
  ceramicShade: '#BDB6AA',
  marble: '#E2DED6',
  gold: '#F7B640',
  goldDeep: '#D8962E',
  goldHot: '#FFE3A1',
  btc: '#FFA43A',
  silver: '#DCE6E4',
  white: '#FFFFFF',
  // accents (one per diorama)
  violet: '#9B6BFF',
  crimson: '#FF5A2A',
  emerald: '#1FDB98',
  cyan: '#2FE3FF',
} as const;

export const ACCENT = {
  rates: PALETTE.violet,
  cpi: PALETTE.crimson,
  jobs: PALETTE.emerald,
  crypto: PALETTE.cyan,
} as const;

export type PlinthId = keyof typeof ACCENT;
export const PLINTH_IDS: PlinthId[] = ['rates', 'cpi', 'jobs', 'crypto'];
