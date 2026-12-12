import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {loadLogo} from './three/objects/props';
import {World} from './three/World';
import {Captions} from './overlay/Captions';
import {Flash, Scrim} from './overlay/Flash';
import {CtaOverlay} from './scenes/S8Cta';

export type VideoProps = {
  hasLogo: boolean;
  withAudio: boolean;
};

/** The canvas only redraws on frame changes, so textures must be ready before it mounts. */
const useAssetsReady = (hasLogo: boolean) => {
  const [ready, setReady] = useState(!hasLogo);
  const [handle] = useState(() => (hasLogo ? delayRender('Loading logo texture') : null));
  useEffect(() => {
    if (!hasLogo || handle === null) return;
    loadLogo()
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [hasLogo, handle]);
  return ready;
};

export const Video: React.FC<VideoProps> = ({hasLogo, withAudio}) => {
  const ready = useAssetsReady(hasLogo);
  return (
  <AbsoluteFill style={{backgroundColor: '#02040f'}}>
    {ready && <World hasLogo={hasLogo} />}
    <CtaOverlay hasLogo={hasLogo} />
    <Scrim />
    <Captions />
    <Flash />
    {withAudio && <Audio src={staticFile('audio/sfx.wav')} />}
  </AbsoluteFill>
  );
};
