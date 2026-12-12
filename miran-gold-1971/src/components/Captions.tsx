import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {CAPTIONS, COLORS} from '../timeline';
import {ARABIC, SERIF} from '../fonts';

// Burned-in italic Arabic captions, one chunk at a time, timed to the voice (data/captions.json).
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const c = CAPTIONS.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const a = interpolate(t, [c.start, c.start + 0.18, c.end - 0.12, c.end], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const latin = /^[A-Za-z .]+$/.test(c.text);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 360}}>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 760,
        background: 'linear-gradient(180deg, rgba(8,12,20,0) 0%, rgba(8,12,20,0.55) 45%, rgba(8,12,20,0.75) 100%)'}} />
      <div dir={latin ? 'ltr' : 'rtl'} style={{position: 'relative', maxWidth: 1000, textAlign: 'center', opacity: a,
        transform: `translateY(${(1 - a) * 14}px)`, fontFamily: latin ? SERIF : ARABIC, fontStyle: 'italic', fontWeight: 700,
        fontSize: latin ? 68 : 66, lineHeight: 1.45, color: latin ? COLORS.goldHi : COLORS.cream,
        textShadow: '0 3px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.8)', unicodeBidi: 'plaintext'}}>
        {c.text}
      </div>
    </AbsoluteFill>
  );
};
