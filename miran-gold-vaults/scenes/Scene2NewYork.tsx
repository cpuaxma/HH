import React from 'react';
import {useCurrentFrame} from 'remotion';
import {fact, factLatin, sourceLine} from '../src/lib/facts';
import {ease, rise} from '../src/lib/motion';
import {PaperScene} from '../src/lib/PaperScene';
import {Card, Row, SourceLine, Stat} from '../src/lib/Text';
import {COLORS, FONT} from '../src/lib/theme';
import {factCue, wordCue} from '../src/lib/timeline';

// Layer coordinates (1080x1920): street level y=470, vault floor y=1370.
const STREET = 470;
const FLOOR = 1370;

/** "80 ft" depth marker, drawn into the mid layer so it moves with it. */
const DepthMarker: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const grow = ease(frame, at, at + 24);
  const tag = rise(frame, at + 14);
  return (
    <>
      <div style={{position: 'absolute', left: 150, top: STREET, width: 6, height: (FLOOR - STREET) * grow, background: `repeating-linear-gradient(${COLORS.cream} 0 22px, transparent 22px 36px)`}} />
      {[STREET, FLOOR].map((y) => (
        <div key={y} style={{position: 'absolute', left: 128, top: y - 3, width: 50, height: 6, borderRadius: 3, background: COLORS.cream, opacity: y === STREET ? 1 : grow}} />
      ))}
      <div style={{position: 'absolute', left: 178, top: (STREET + FLOOR) / 2 - 40, ...tag}}>
        <div dir="ltr" style={{fontFamily: FONT, fontWeight: 900, fontSize: 50, color: COLORS.navy, background: COLORS.gold, borderRadius: 18, padding: '0 20px 4px', boxShadow: '0 8px 16px rgba(30,8,2,0.45)'}}>
          {factLatin('nyfed.values.depth_below_street_ft')} ft
        </div>
      </div>
    </>
  );
};

export const Scene2NewYork: React.FC = () => {
  const depthAt = factCue('ny', 'nyfed.values.depth_below_street_ft');
  const barsAt = factCue('ny', 'nyfed.values.bars');
  const tonsAt = factCue('ny', 'nyfed.values.metric_tons');
  const ownersAt = wordCue('ny', 'لدول');
  const pushFrom = wordCue('ny', 'دفعت');
  const pushTo = wordCue('ny', 'لغرفة!') + 12;
  return (
    <PaperScene
      drift={70}
      layers={[
        {src: 'layers/s2/sky.png', depth: 0},
        {src: 'layers/s2/far.png', depth: 0.35},
        {src: 'layers/s2/mid.png', depth: 0.7, children: <DepthMarker at={depthAt} />},
        // The cart is pushed from the right-hand cage towards the left-hand one.
        {src: 'layers/s2/hero.png', depth: 1, breathe: true, move: (f) => ({x: 190 - 380 * ease(f, pushFrom, pushTo)})},
        {src: 'layers/s2/fg.png', depth: 1.4},
      ]}
    >
      <Row top={150}>
        <Card at={18} size={44}>
          نيويورك · بنك الاحتياطي الفيدرالي
        </Card>
      </Row>
      <Row top={262}>
        <Stat at={barsAt} value={fact('nyfed.values.bars')} label="سبيكة" />
        <Stat at={tonsAt} value={fact('nyfed.values.metric_tons')} label="طن ذهب" />
      </Row>
      <Row top={500}>
        <Card at={ownersAt} size={38} weight={700}>
          مش إلهم… لدول وبنوك مركزية
        </Card>
      </Row>
      <SourceLine at={24} text={sourceLine('nyfed')} />
    </PaperScene>
  );
};
