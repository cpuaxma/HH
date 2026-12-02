import {continueRender, delayRender} from 'remotion';
import arabic700 from '@fontsource/cairo/files/cairo-arabic-700-normal.woff2';
import arabic800 from '@fontsource/cairo/files/cairo-arabic-800-normal.woff2';
import arabic900 from '@fontsource/cairo/files/cairo-arabic-900-normal.woff2';
import latin700 from '@fontsource/cairo/files/cairo-latin-700-normal.woff2';
import latin800 from '@fontsource/cairo/files/cairo-latin-800-normal.woff2';
import latin900 from '@fontsource/cairo/files/cairo-latin-900-normal.woff2';

// Cairo Bold/ExtraBold/Black from @fontsource (bundled, no network at render time).
const ARABIC = 'U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const faces: [string, string, string][] = [
  [arabic700, '700', ARABIC], [arabic800, '800', ARABIC], [arabic900, '900', ARABIC],
  [latin700, '700', LATIN], [latin800, '800', LATIN], [latin900, '900', LATIN],
];

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading Cairo');
  Promise.all(
    faces.map(([url, weight, unicodeRange]) => {
      const f = new FontFace('Cairo', `url(${url}) format('woff2')`, {weight, unicodeRange});
      (document.fonts as unknown as {add: (f: FontFace) => void}).add(f);
      return f.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
}
