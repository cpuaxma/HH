import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import '@fontsource/cairo/900.css';
import {cancelRender, continueRender, delayRender} from 'remotion';

// Cairo ships in the bundle (@fontsource), so nothing is fetched at render time.
// Hold rendering until every weight (Arabic + Latin subsets) is ready.
const handle = delayRender('Loading Cairo');
const SAMPLE = 'وول ستريت 23 Miran Gold 8:00';
Promise.all([600, 700, 800, 900].map((w) => document.fonts.load(`${w} 40px "Cairo"`, SAMPLE)))
  .then(() => continueRender(handle))
  .catch((err) => cancelRender(err));
