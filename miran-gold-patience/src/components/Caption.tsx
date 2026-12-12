import {interpolate, useCurrentFrame} from 'remotion';
import {FONT} from '../fonts';
import {GOLD_TEXT} from '../theme';
import {FPS} from '../time';

// One caption line: thin gold Cairo, soft shadow, revealed by a soft wipe that runs
// right-to-left (the reading direction), then a gentle fade out. The line is one
// bidi paragraph (dir="rtl"), so English digits and $ amounts sit correctly in it.
export const Caption: React.FC<{text: string; start: number; end: number; y: number; size?: number; hold?: boolean}> = ({
  text, start, end, y, size = 64, hold = false,
}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < start - 0.05 || (!hold && t > end + 0.05)) return null;
  const reveal = interpolate(t, [start, start + 0.75], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const out = hold ? 1 : interpolate(t, [end - 0.35, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const rise = interpolate(reveal, [0, 1], [14, 0]);
  const blur = interpolate(reveal, [0, 1], [6, 0]);
  // Wipe: a soft-edged mask sweeping from the right edge to the left.
  const edge = interpolate(reveal, [0, 1], [-30, 130]);
  const mask = `linear-gradient(270deg, #000 ${edge - 30}%, transparent ${edge}%)`;
  return (
    <div
      style={{
        position: 'absolute', left: 70, right: 70, top: y, display: 'flex', justifyContent: 'center',
        transform: `translateY(${rise}px)`, opacity: out,
        filter: `blur(${blur}px) drop-shadow(0 3px 14px rgba(0,0,0,0.85)) drop-shadow(0 0 2px rgba(0,0,0,0.6))`,
      }}
    >
      <div
        dir="rtl"
        lang="ar"
        style={{
          fontFamily: FONT, fontWeight: 400, fontSize: size, lineHeight: 1.45, textAlign: 'center',
          backgroundImage: GOLD_TEXT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
          WebkitMaskImage: mask, maskImage: mask, textWrap: 'balance' as never, maxWidth: 940,
        }}
      >
        {text}
      </div>
    </div>
  );
};
