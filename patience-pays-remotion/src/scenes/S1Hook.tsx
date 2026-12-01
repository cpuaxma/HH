import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, ramp, shake} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Desk, Figure, relaxedPose, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Label, Slam} from '../components/Text';
import {BEAT} from '../timeline';
import {SAFE} from '../theme';

// 0–2.5s: "SAME WEEK." / "SAME $1,000." slam in over two faint traders drawing on.
export const S1Hook: React.FC = () => {
  const {f} = useShot();
  const sh = shake(f, [BEAT.hook1, BEAT.hook2], 11);
  const figs = ramp(f, 4, 60);
  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={0.45}>
        <FloorGrid y={1330} opacity={0.07 * ramp(f, 0, 30)} />
      </Depth>
      <Depth z={0.95}>
        <Desk x={150} y={1290} s={0.78} d={figs} opacity={0.5} screen={0.6} />
        <Desk x={600} y={1290} s={0.78} d={figs} opacity={0.5} screen={0.6} />
      </Depth>
      <Depth z={1}>
        <Figure x={150} y={1290} s={0.78} d={figs} opacity={0.5} pose={typingPose(f * 0.9, 0.8)} />
        <Figure x={600} y={1290} s={0.78} d={figs} opacity={0.5} pose={relaxedPose(f)} />
      </Depth>
      <Depth z={1.4}>
        <div
          style={{
            position: 'absolute',
            left: SAFE.left,
            width: SAFE.right - SAFE.left,
            top: 560,
            display: 'flex',
            justifyContent: 'center',
            opacity: interpolate(f, [0, 8], [0, 1], clamp),
          }}
        >
          <Label size={38} tracking={0.4} opacity={0.6}>
            TWO TRADERS
          </Label>
        </div>
        <Slam f={f} at={BEAT.hook1} y={640} size={156}>
          SAME WEEK.
        </Slam>
        <Slam f={f} at={BEAT.hook2} y={815} size={156}>
          SAME $1,000.
        </Slam>
      </Depth>
    </AbsoluteFill>
  );
};
