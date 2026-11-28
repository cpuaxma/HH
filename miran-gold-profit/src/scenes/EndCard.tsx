import React from 'react';
import {AbsoluteFill, Img, interpolate, useCurrentFrame} from 'remotion';
import {LightSweep} from '../components/Background';
import {LOGO} from '../components/Brand';
import {Pill, useEnter} from '../components/ui';
import {TEXT} from '../content';
import {cue} from '../timeline';
import {C, EASE} from '../theme';

const SIZE = 440;
const CY = 720;

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const reveal = useEnter(0, 24, EASE.out);
  const follow = useEnter(cue('end', 'تابعنا', 1, 9) - 3, 14);
  const link = useEnter(cue('end', 'والرابط', 1, 46) - 3, 14);
  const ring = (delay: number) => {
    const t = ((frame - delay) % 60) / 60;
    return frame < delay ? 0 : t;
  };
  return (
    <AbsoluteFill>
      <LightSweep at={6} dur={40} strength={0.28} />
      <div style={{position: 'absolute', left: 540 - SIZE / 2, top: CY - SIZE / 2, width: SIZE, height: SIZE}}>
        {/* gold glow and rings behind the logo */}
        <div
          style={{
            position: 'absolute',
            inset: -200,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(212,175,55,0.32) 0%, rgba(212,175,55,0.08) 40%, rgba(212,175,55,0) 68%)',
            opacity: reveal,
          }}
        />
        {[8, 38].map((d) => {
          const t = ring(d);
          return (
            <div
              key={d}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: `3px solid ${C.gold}`,
                transform: `scale(${1 + t * 0.28})`,
                opacity: t === 0 ? 0 : (1 - t) * 0.55 * reveal,
              }}
            />
          );
        })}
        <div
          style={{
            position: 'absolute',
            inset: -10,
            borderRadius: '50%',
            boxShadow: `0 0 ${40 + Math.sin(frame / 12) * 10}px rgba(212,175,55,0.55)`,
            opacity: reveal,
          }}
        />
        {/* The supplied logo file, unaltered. */}
        <Img
          src={LOGO}
          style={{
            position: 'absolute',
            inset: 0,
            width: SIZE,
            height: SIZE,
            opacity: reveal,
            transform: `scale(${interpolate(reveal, [0, 1], [0.82, 1])})`,
          }}
        />
      </div>

      <div
        dir="rtl"
        style={{
          position: 'absolute',
          top: CY + SIZE / 2 + 80,
          left: 60,
          right: 60,
          textAlign: 'center',
          fontSize: 54,
          fontWeight: 800,
          opacity: follow,
          transform: `translateX(${(1 - follow) * 40}px)`,
        }}
      >
        {TEXT.follow}
      </div>
      <div
        style={{
          position: 'absolute',
          top: CY + SIZE / 2 + 200,
          width: '100%',
          textAlign: 'center',
          opacity: link,
          transform: `translateX(${(1 - link) * 40}px)`,
        }}
      >
        <Pill size={44}>{TEXT.link}</Pill>
      </div>
    </AbsoluteFill>
  );
};
