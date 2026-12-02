import React from 'react';
import {useCurrentFrame} from 'remotion';
import {fact, sourceLine} from '../src/lib/facts';
import {ease} from '../src/lib/motion';
import {Glow, PaperScene} from '../src/lib/PaperScene';
import {Card, Gold, Ltr, Row, SourceLine, Stat} from '../src/lib/Text';
import {COLORS} from '../src/lib/theme';
import {factCue, wordCue} from '../src/lib/timeline';

/** Spotlight + gold ring on the museum pedestal (fg layer coords: case centre 250, 1186). */
const Spotlight: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const t = ease(frame, at, at + 18);
  const r = 150;
  const C = 2 * Math.PI * r;
  return (
    <>
      <Glow x={250} y={1186} r={260} color="rgba(255, 226, 150, 0.95)" opacity={0.85 * t} />
      <svg width={360} height={360} style={{position: 'absolute', left: 250 - 180, top: 1186 - 180, overflow: 'visible'}}>
        <circle cx={180} cy={180} r={r} fill="none" stroke={COLORS.gold} strokeWidth={8} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - t)} transform="rotate(-90 180 180)" />
      </svg>
    </>
  );
};

export const Scene3London: React.FC = () => {
  const barsAt = factCue('london', 'boe.values.bars');
  const rankAt = wordCue('london', 'ثاني');
  const ownAt = wordCue('london', 'سبيكتين');
  return (
    <PaperScene
      drift={70}
      layers={[
        {src: 'layers/s3/sky.png', depth: 0},
        {src: 'layers/s3/far.png', depth: 0.35},
        {src: 'layers/s3/mid.png', depth: 0.7},
        {src: 'layers/s3/hero.png', depth: 1, breathe: true},
        {src: 'layers/s3/fg.png', depth: 1.4, children: <Spotlight at={ownAt} />},
      ]}
    >
      <Row top={150}>
        <Card at={18} size={44}>
          لندن · بنك إنجلترا
        </Card>
      </Row>
      <Row top={262}>
        <Stat at={barsAt} value={fact('boe.values.bars')} label="سبيكة تقريباً" />
        <Stat at={rankAt} value={<Ltr>#{fact('boe.values.custodian_rank')}</Ltr>} label="أكبر حارس ذهب بالعالم" />
      </Row>
      <Row top={500}>
        <Card at={ownAt} size={40}>
          وهو بيملك منها <Gold>{fact('boe.values.bars_owned_by_bank')}</Gold> بس… بالمتحف
        </Card>
      </Row>
      <SourceLine at={24} text={sourceLine('boe')} />
    </PaperScene>
  );
};
