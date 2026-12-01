import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/inter/400.css';
import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

// Fonts are bundled from @fontsource (no network at render time); hold the render until they are ready.
export const useFonts = () => {
  const [handle] = useState(() => delayRender('Loading fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load("400 40px 'Anton'", 'SAME $1,000.'),
      document.fonts.load("400 40px 'Bebas Neue'", 'TRADE EXECUTED'),
      document.fonts.load("400 40px 'Inter'", 'Illustrative'),
    ])
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle));
  }, [handle]);
};
