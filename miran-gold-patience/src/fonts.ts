import {continueRender, delayRender, staticFile} from 'remotion';
import '@fontsource/cairo/arabic-300.css';
import '@fontsource/cairo/arabic-400.css';
import '@fontsource/cairo/arabic-600.css';
import '@fontsource/cairo/latin-300.css';
import '@fontsource/cairo/latin-400.css';
import '@fontsource/cairo/latin-600.css';

export const FONT = "'Cairo', sans-serif";

// Hold the first frame until Cairo is loaded so no frame renders in a fallback face.
const handle = delayRender('Cairo font');
Promise.all(
  ['300', '400', '600'].map((w) => document.fonts.load(`${w} 64px Cairo`, 'اشتريت ذهبًا $1,000')),
)
  .then(() => continueRender(handle))
  .catch(() => continueRender(handle));

export const LOGO = staticFile('logo.png');
