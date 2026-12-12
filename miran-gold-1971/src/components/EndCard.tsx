import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../timeline';
import {SERIF} from '../fonts';

// The logo file is shown exactly as supplied (no crop, recolor or effects), only scaled.
// The card's background matches the logo's own near-black so the square edge disappears.
const LOGO_BG = '#03050b';

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const bg = interpolate(t, [0, 0.45], [0, 1], {extrapolateRight: 'clamp'});
  const logo = interpolate(t, [0.2, 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const word = interpolate(t, [0.6, 1.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const small = interpolate(t, [1.0, 1.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: LOGO_BG, opacity: bg, alignItems: 'center'}}>
      <Img src={staticFile('logo.jpg')} style={{position: 'absolute', top: 330, width: 640, height: 640, opacity: logo, transform: `scale(${0.94 + 0.06 * logo})`}} />
      <div style={{position: 'absolute', top: 1010, fontFamily: SERIF, fontWeight: 700, fontSize: 118, letterSpacing: 2, opacity: word,
        transform: `translateY(${(1 - word) * 20}px)`, background: `linear-gradient(180deg, ${COLORS.goldHi}, ${COLORS.gold} 55%, #a8741f)`,
        WebkitBackgroundClip: 'text', color: 'transparent'}}>Miran Gold</div>
      <div style={{position: 'absolute', top: 1180, width: 900, textAlign: 'center', fontFamily: SERIF, fontSize: 32, lineHeight: 1.45,
        color: COLORS.cream, opacity: 0.78 * small}}>Educational content. Past performance does not guarantee future results.</div>
    </AbsoluteFill>
  );
};
