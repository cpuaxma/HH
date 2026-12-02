import React from 'react';
import {useCurrentFrame} from 'remotion';
import {fact, sourceLine} from '../src/lib/facts';
import {ease} from '../src/lib/motion';
import {PaperScene} from '../src/lib/PaperScene';
import {Card, Gold, Row, SourceLine, Stat} from '../src/lib/Text';
import {COLORS} from '../src/lib/theme';
import {factCue, wordCue} from '../src/lib/timeline';

/** Pulse ring on the no-entry sign (fg layer coords: sign centre 900, 1140). */
const SignRing: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const t = ease(frame, at, at + 20);
  return (
    <div
      style={{
        position: 'absolute',
        left: 900 - 110,
        top: 1140 - 110,
        width: 220,
        height: 220,
        borderRadius: '50%',
        border: `8px solid ${COLORS.cream}`,
        opacity: t * (1 - 0.6 * ease(frame, at + 20, at + 60)),
        transform: `scale(${0.6 + 0.4 * t})`,
      }}
    />
  );
};

export const Scene4FortKnox: React.FC = () => {
  const ozAt = factCue('fortknox', 'fortknox.values.troy_ounces_million');
  const noEntryAt = wordCue('fortknox', 'مسموح');
  const yearAt = factCue('fortknox', 'fortknox.values.last_outside_visit_year');
  return (
    <PaperScene
      drift={70}
      layers={[
        {src: 'layers/s4/sky.png', depth: 0},
        {src: 'layers/s4/far.png', depth: 0.35},
        {src: 'layers/s4/mid.png', depth: 0.7},
        // The round door turns a few degrees as if being locked.
        {src: 'layers/s4/hero.png', depth: 1, breathe: true, move: (f) => ({rotate: -10 * ease(f, noEntryAt - 10, noEntryAt + 40), origin: '50% 52.08%'})},
        {src: 'layers/s4/fg.png', depth: 1.4, children: <SignRing at={noEntryAt} />},
      ]}
    >
      <Row top={150}>
        <Card at={18} size={44}>
          فورت نوكس · ملك الخزانة الأمريكية
        </Card>
      </Row>
      <Row top={262}>
        <Stat at={ozAt} value={fact('fortknox.values.troy_ounces_million', {group: true})} label="مليون أونصة" />
        <Stat at={ozAt + 8} value={`≈ ${fact('fortknox.values.tonnes_approx')}`} label="طن" />
      </Row>
      <Row top={500}>
        <Card at={noEntryAt} size={40}>
          ممنوع دخول الزوار
        </Card>
      </Row>
      <Row top={612}>
        <Card at={yearAt} size={40}>
          آخر زيارة لنواب وصحفيين: <Gold>{fact('fortknox.values.last_outside_visit_year', {})}</Gold>
        </Card>
      </Row>
      <SourceLine at={24} text={sourceLine('fortknox')} />
    </PaperScene>
  );
};
