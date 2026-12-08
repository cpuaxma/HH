import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/800.css';
import React, {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import {FONT} from '../config';

// Holds the frame until Montserrat 600/800 are loaded, so text measurement
// (headline fitting) and the first painted frame use the real font.
export const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Loading Montserrat'));
  useEffect(() => {
    Promise.all([
      document.fonts.load(`${FONT.headline} 76px ${FONT.family}`),
      document.fonts.load(`${FONT.label} 22px ${FONT.family}`),
    ])
      .then(() => document.fonts.ready)
      .then(() => {
        setReady(true);
        continueRender(handle);
      });
  }, [handle]);
  return ready ? <>{children}</> : null;
};
