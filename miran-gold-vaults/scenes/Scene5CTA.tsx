import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease, rise} from '../src/lib/motion';
import {Glow, PaperScene} from '../src/lib/PaperScene';
import {Card, Ltr, Row} from '../src/lib/Text';
import {COLORS, FONT} from '../src/lib/theme';
import {wordCue} from '../src/lib/timeline';

// Logo rises out of the gold stack (hero layer, top of the pile at y≈1210).
const LOGO = 440;
const LOGO_Y = 820; // final centre
const STACK_TOP = 1236; // the logo is hidden below this line, so it emerges from the pile

const RisingLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - 22, fps, config: {damping: 18, stiffness: 70, mass: 1}});
  const y = interpolate(s, [0, 1], [STACK_TOP + LOGO / 2 + 10, LOGO_Y]);
  const glow = ease(frame, 30, 70);
  return (
    <>
      <Glow x={540} y={LOGO_Y} r={420} color="rgba(255, 220, 140, 0.95)" opacity={0.7 * glow} />
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: STACK_TOP, overflow: 'hidden'}}>
        <div
          style={{
            position: 'absolute',
            left: 540 - LOGO / 2,
            top: y - LOGO / 2,
            width: LOGO,
            height: LOGO,
            transform: `scale(${interpolate(s, [0, 1], [0.86, 1])})`,
            filter: 'drop-shadow(0 18px 22px rgba(40, 10, 2, 0.55))',
          }}
        >
          <Img src={staticFile('logo.png')} style={{width: '100%', height: '100%', borderRadius: '50%'}} />
        </div>
      </div>
    </>
  );
};

export const Scene5CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const bioAt = wordCue('cta', 'بالبايو');
  return (
    <PaperScene
      drift={50}
      layers={[
        {src: 'layers/s5/sky.png', depth: 0},
        {src: 'layers/s5/far.png', depth: 0.35},
        {src: 'layers/s5/mid.png', depth: 0.7},
        {node: <RisingLogo />, depth: 0.85},
        {src: 'layers/s5/hero.png', depth: 1, breathe: true},
        {src: 'layers/s5/fg.png', depth: 1.4},
      ]}
    >
      <div style={{position: 'absolute', top: 170, left: 0, right: 0, textAlign: 'center', ...rise(frame, 48)}}>
        <Ltr
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 112,
            letterSpacing: 1,
            color: COLORS.gold,
            textShadow: '0 6px 0 #8A5A16, 0 16px 26px rgba(30, 8, 2, 0.5)',
          }}
        >
          Miran Gold
        </Ltr>
      </div>
      <Row top={362}>
        <Card at={60} size={44}>
          تابعنا لتعرف كيف يتحرك الذهب
        </Card>
      </Row>
      <Row top={1250}>
        <Card at={bioAt} size={44} style={{background: COLORS.gold, color: COLORS.navy}}>
          الرابط بالبايو ↓
        </Card>
      </Row>
    </PaperScene>
  );
};
