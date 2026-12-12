import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, TAGS} from '../timeline';
import {SERIF} from '../fonts';

// Rubber-stamp style tags under the counter (scene 2 facts, scene 7 multiple).
export const Tags: React.FC<{scene: string; from: number; until: number}> = ({scene, from, until}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const tags = TAGS.filter((x) => x.scene === scene);
  const big = scene === 's7';
  if (t < from || t >= until) return null;
  const out = interpolate(t, [until - 0.3, until], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{top: big ? 470 : 480, flexDirection: 'row', justifyContent: 'center', gap: 22, direction: 'ltr', opacity: out}}>
      {tags.map((g, i) => {
        const s = spring({frame: frame - Math.round(g.at * fps), fps, config: {damping: 11, stiffness: 180}});
        if (t < g.at) return <div key={i} />;
        return (
          <div key={i} style={{height: big ? 120 : 92, padding: big ? '0 40px' : '0 26px', display: 'flex', alignItems: 'center',
            fontFamily: SERIF, fontWeight: 700, fontSize: big ? 84 : 54, color: big ? COLORS.ink : COLORS.cream,
            background: big ? `linear-gradient(180deg, ${COLORS.goldHi}, ${COLORS.gold})` : 'rgba(47,111,115,0.9)',
            border: `3px solid ${big ? '#8a5e1c' : COLORS.cream}`, borderRadius: 14,
            boxShadow: '0 10px 26px rgba(0,0,0,0.45)', fontVariantNumeric: 'lining-nums',
            transform: `scale(${interpolate(s, [0, 1], [1.6, 1])}) rotate(${(i % 2 ? 1 : -1) * (big ? 4 : 2.5)}deg)`, opacity: Math.min(1, s * 1.5)}}>
            {g.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
