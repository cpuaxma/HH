import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {World} from './three/World';
import {Overlay} from './overlay/Overlay';

const FONTS = ['500 40px Cairo', '700 40px Cairo', '800 40px Cairo', '600 40px "Cormorant Garamond"', '700 40px "Cormorant Garamond"'];

/** Waits for the bundled fonts (Arabic + Latin) before anything is drawn, including canvas textures. */
const useFontsReady = () => {
  const [handle] = useState(() => delayRender('Loading bundled fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all(FONTS.map((f) => document.fonts.load(f, 'ابجد Miran Gold 0123456789%$')))
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [handle]);
  return ready;
};

export const Main: React.FC = () => {
  const ready = useFontsReady();
  return (
    <AbsoluteFill style={{backgroundColor: '#030407'}}>
      {ready && <World />}
      {ready && <Overlay />}
      <Audio src={staticFile('audio/sfx.wav')} />
    </AbsoluteFill>
  );
};
