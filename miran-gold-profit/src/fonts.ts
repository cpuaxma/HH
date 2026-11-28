import {continueRender, delayRender, staticFile} from 'remotion';

// Cairo (bundled in public/fonts, from @fontsource/cairo), with Noto Sans Arabic as fallback.
const ARABIC =
  'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-200B,U+2012-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

const faces: [string, string, string, string][] = [];
for (const w of ['400', '600', '700', '800']) {
  faces.push(['Cairo', `fonts/cairo-arabic-${w}-normal.woff2`, w, ARABIC]);
  faces.push(['Cairo', `fonts/cairo-latin-${w}-normal.woff2`, w, LATIN]);
}
for (const w of ['400', '700']) {
  faces.push(['Noto Sans Arabic', `fonts/noto-sans-arabic-arabic-${w}-normal.woff2`, w, ARABIC]);
}

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading fonts');
  Promise.all(
    faces.map(([family, file, weight, unicodeRange]) => {
      const face = new FontFace(family, `url(${staticFile(file)}) format('woff2')`, {weight, unicodeRange});
      (document.fonts as unknown as Set<FontFace>).add(face);
      return face.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
}
