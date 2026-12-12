import {getStaticFiles, staticFile} from 'remotion';

// Which optional art the user has dropped into public/. Read once per bundle; studio picks up new
// files after a reload. Anything missing falls back to the vector placeholders.
let cache: Set<string> | null = null;
const files = (): Set<string> => {
  if (!cache) {
    try {
      cache = new Set(getStaticFiles().map((f) => f.name.replace(/\\/g, '/')));
    } catch {
      cache = new Set();
    }
  }
  return cache;
};
export const hasFile = (name: string): boolean => files().has(name);
export const fileSrc = (name: string): string | null => (hasFile(name) ? staticFile(name) : null);

export type CharId = 'fomc' | 'cpi' | 'nfp' | 'gold' | 'dollar' | 'bitcoin';

export type CharSpec = {
  /** public/characters/<file>.png ; optional talking frame public/characters/<file>-talk.png */
  file: string;
  /** Width / height of the PNG canvas (see assets/IMAGE_PROMPTS.md for exact sizes). */
  aspect: number;
  /** Eye centres, as fractions of the PNG width / height (glow overlay sits here). */
  eyes: [number, number][];
  /** Vertical position of the mouth line (fraction of height); the jaw mask splits here. */
  mouthY: number;
  eyeColor: string;
  /** Eye glow radius as a fraction of the height. */
  eyeR: number;
};

export const CHARACTERS: Record<CharId, CharSpec> = {
  fomc: {file: 'fomc-building', aspect: 0.8, eyes: [[0.4, 0.36], [0.6, 0.36]], mouthY: 0.47, eyeColor: '#bfe3ff', eyeR: 0.034},
  cpi: {file: 'cpi-calendar', aspect: 0.8, eyes: [[0.38, 0.5], [0.62, 0.5]], mouthY: 0.66, eyeColor: '#ff8a3d', eyeR: 0.04},
  nfp: {file: 'nfp-clipboard', aspect: 0.75, eyes: [[0.39, 0.45], [0.61, 0.45]], mouthY: 0.58, eyeColor: '#ffd36b', eyeR: 0.038},
  gold: {file: 'gold-bar', aspect: 1.25, eyes: [[0.4, 0.55], [0.6, 0.55]], mouthY: 0.7, eyeColor: '#ffcf5a', eyeR: 0.045},
  dollar: {file: 'dollar-sign', aspect: 0.75, eyes: [[0.4, 0.18], [0.6, 0.18]], mouthY: 0.25, eyeColor: '#8dffbd', eyeR: 0.03},
  bitcoin: {file: 'bitcoin-coin', aspect: 1.0, eyes: [[0.39, 0.42], [0.61, 0.42]], mouthY: 0.63, eyeColor: '#ffb347', eyeR: 0.042},
};

export const charPng = (id: CharId) => fileSrc(`characters/${CHARACTERS[id].file}.png`);
export const charTalkPng = (id: CharId) => fileSrc(`characters/${CHARACTERS[id].file}-talk.png`);
export const bgPng = (name: 'trading-floor' | 'skyline' | 'fed-chamber') => fileSrc(`backgrounds/${name}.png`);
export const podiumPng = () => fileSrc('characters/podium.png');
export const logoPng = () => fileSrc('logo.png');
