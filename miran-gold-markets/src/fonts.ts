import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Bundled locally (public/fonts, SIL OFL): rendering never fetches fonts.
export const ARABIC = 'Cairo';
export const SERIF = 'Cormorant Garamond';

loadFont({family: ARABIC, url: staticFile('fonts/Cairo-Variable.ttf'), weight: '200 1000', format: 'truetype'});
loadFont({family: SERIF, url: staticFile('fonts/CormorantGaramond-Variable.ttf'), weight: '300 700', format: 'truetype'});
