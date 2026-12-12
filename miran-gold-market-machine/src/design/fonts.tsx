import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

/**
 * Fonts are bundled in public/fonts (copied from @fontsource, no network):
 * Cairo for the Arabic subtitles and pills, Press Start 2P for the HUD,
 * Playfair Display for the "Miran Gold" wordmark.
 */
const ARABIC_RANGE =
  'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';
const LATIN_RANGE =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

type Face = {family: string; file: string; weight: string; range?: string};

const FACES: Face[] = [
  ...(['600', '700', '800'] as const).flatMap((w) => [
    {family: 'Cairo', file: `fonts/cairo-arabic-${w}-normal.woff2`, weight: w, range: ARABIC_RANGE},
    {family: 'Cairo', file: `fonts/cairo-latin-${w}-normal.woff2`, weight: w, range: LATIN_RANGE},
  ]),
  {family: 'Press Start 2P', file: 'fonts/press-start-2p-latin-400-normal.woff2', weight: '400'},
  {family: 'Playfair Display', file: 'fonts/playfair-display-latin-600-normal.woff2', weight: '600'},
  {family: 'Playfair Display', file: 'fonts/playfair-display-latin-700-normal.woff2', weight: '700'},
];

let promise: Promise<void> | null = null;

/** Loads every bundled face once; resolves when all are ready (errors are logged, never block). */
export const fontsReady = (): Promise<void> => {
  if (promise) return promise;
  if (typeof document === 'undefined') return Promise.resolve();
  promise = Promise.all(
    FACES.map(async (f) => {
      const face = new FontFace(f.family, `url(${staticFile(f.file)}) format('woff2')`, {
        weight: f.weight,
        style: 'normal',
        display: 'block',
        unicodeRange: f.range,
      });
      await face.load();
      (document.fonts as unknown as Set<FontFace>).add(face);
    }),
  )
    .then(() => undefined)
    .catch((err) => console.error('Font loading failed', err));
  return promise;
};

/** Renders children only once the fonts are loaded (canvas textures and HUD need them). */
export const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Loading bundled fonts'));
  useEffect(() => {
    fontsReady().then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready ? <>{children}</> : null;
};
