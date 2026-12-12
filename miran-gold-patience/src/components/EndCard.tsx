import {AbsoluteFill, Img, interpolate, useCurrentFrame} from 'remotion';
import {DISCLAIMER} from '../strings';
import {FONT, LOGO} from '../fonts';
import {FPS, TL} from '../time';

// The supplied logo, unaltered (no recolour, crop or mask), on black, with the disclaimer.
export const EndCard: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {logoIn, disclaimerIn} = TL.endCard;
  if (t < logoIn - 0.8) return null;
  const black = interpolate(t, [logoIn - 0.8, logoIn], [0, 0.92], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const logo = interpolate(t, [logoIn, logoIn + 0.7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const scale = interpolate(t, [logoIn, TL.duration], [0.96, 1.0]);
  const disc = interpolate(t, [disclaimerIn, disclaimerIn + 0.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: `rgba(0,0,0,${black})`}} />
      <Img src={LOGO} style={{position: 'absolute', width: 500, height: 500, left: 290, top: 600, opacity: logo, transform: `scale(${scale})`}} />
      <div style={{position: 'absolute', left: 110, right: 110, top: 1470, textAlign: 'center', fontFamily: FONT, fontWeight: 400, fontSize: 27, lineHeight: 1.5, color: '#c9b98a', opacity: disc * 0.9}}>
        {DISCLAIMER}
      </div>
    </AbsoluteFill>
  );
};
