import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/cairo/arabic-800.css';
import '@fontsource/cairo/arabic-900.css';
import '@fontsource/cairo/latin-900.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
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
      document.fonts.load("900 40px 'Cairo'", 'من ربح أكثر؟ ١٢٣'),
      document.fonts.load("800 40px 'Cairo'", 'انضم على تيليجرام'),
      document.fonts.load("600 40px 'IBM Plex Sans Arabic'", 'الرصيد'),
      document.fonts.load("400 40px 'IBM Plex Sans Arabic'", 'محتوى تعليمي'),
    ])
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle));
  }, [handle]);
};
