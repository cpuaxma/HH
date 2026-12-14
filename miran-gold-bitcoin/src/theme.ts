// The six brand colours of the brief, and nothing else. The extra shades below are the
// same hues made lighter or darker, for paper depth and lighting.
export const C = {
  indigo: '#1B1B4B', // backgrounds
  gold: '#F5B82E', // gold
  cream: '#FFF4DC', // paper and text
  teal: '#2EE6D6', // holograms, Bitcoin glow
  coral: '#FF5C8A', // accents, emphasis
  orange: '#FF9F43', // Bitcoin coin core
} as const;

export const S = {
  indigoDeep: '#11112F',
  indigoDark: '#151540',
  indigoMid: '#26266A',
  indigoLight: '#34348A',
  indigoMist: '#4A4AA6',
  goldLight: '#FFE08A',
  goldPale: '#FFEDB8',
  goldDark: '#D9951A',
  goldDeep: '#A86C0A',
  creamDark: '#EEDCB6',
  creamShade: '#D9C59C',
  tealDark: '#14A89C',
  tealDeep: '#0B6E68',
  orangeLight: '#FFC27A',
  orangeDark: '#E07B22',
  coralDark: '#D93D6C',
  coralLight: '#FF8FAE',
} as const;

export const W = 1080;
export const H = 1920;
export const FPS = 24;
export const DURATION = 1440; // 60 s

// The book page, in frame pixels. Scenes draw in page coordinates (PW x PH).
export const PAGE = {x: 50, y: 116, w: 980, h: 1688};
export const PW = PAGE.w;
export const PH = PAGE.h;

export const FONT = '"Baloo Bhaijaan 2", sans-serif';
