import React from 'react';
import {Gp, Tube, Circ, Ell, Line, blink} from './kit';
import {LEAD} from '../glass/palette';

export type JesterMood = 'shrug' | 'grin' | 'shock' | 'shiver' | 'faint' | 'wow';
type Props = {t: number; mood: JesterMood};

/** The Jester: harlequin tunic, three-pointed hat with gold bells, big expressive face. Origin = feet. */
export const Jester: React.FC<Props> = ({t, mood}) => {
  const shiver = mood === 'shiver' ? Math.sin(t * 55) * 3 : 0;
  const bob = mood === 'faint' ? 0 : Math.abs(Math.sin(t * 3.2)) * -6;
  const shrug = mood === 'shrug' ? 8 + Math.sin(t * 2.2) * 4 : 0;
  const eye = mood === 'faint' ? 1 : blink(t, 2.6, 1.3);
  const wob = (k: number) => Math.sin(t * 3.4 + k) * (mood === 'shiver' ? 10 : 6);

  let arms: {l: [number, number][]; r: [number, number][]};
  switch (mood) {
    case 'shrug':
      arms = {l: [[-44, -186 - shrug], [-82, -168], [-102, -204 - shrug * 0.6]], r: [[44, -186 - shrug], [82, -168], [102, -204 - shrug * 0.6]]};
      break;
    case 'shiver':
      arms = {l: [[-44, -186], [-40, -146], [22, -170]], r: [[44, -186], [40, -146], [-22, -168]]};
      break;
    case 'shock':
    case 'wow':
      arms = {l: [[-44, -186], [-78, -232], [-64, -282]], r: [[44, -186], [78, -232], [64, -282]]};
      break;
    case 'faint':
      arms = {l: [[-44, -186], [-90, -200], [-128, -196]], r: [[44, -186], [90, -200], [126, -210]]};
      break;
    default:
      arms = {l: [[-44, -186], [-70, -140], [-60, -110]], r: [[44, -186], [84, -150], [96, -186]]};
  }

  const mouth = () => {
    switch (mood) {
      case 'shrug': return <Line d="M -16 -222 Q -8 -228 0 -222 Q 8 -216 16 -222" w={4} />;
      case 'grin': return <Gp fill="#5a0e1a" d="M -22 -228 Q 0 -200 22 -228 Z" sw={4} />;
      case 'wow': return <Gp fill="#5a0e1a" d="M -18 -230 Q 0 -196 18 -230 Q 0 -222 -18 -230 Z" sw={4} />;
      case 'shock': return <Ell x={0} y={-218} rx={10} ry={14} fill="#5a0e1a" sw={4} />;
      case 'shiver': return <Line d="M -16 -222 L -10 -228 L -4 -220 L 2 -228 L 8 -220 L 14 -228" w={3.5} />;
      case 'faint': return <><Line d="M -14 -222 Q 0 -214 14 -222" w={4} /><Gp g="ruby" d="M 2 -220 Q 4 -204 12 -206 Q 14 -214 10 -220 Z" sw={3} /></>;
    }
  };
  const eyes = () => {
    if (mood === 'faint')
      return <Line d="M -24 -262 L -10 -248 M -10 -262 L -24 -248 M 10 -262 L 24 -248 M 24 -262 L 10 -248" w={4} />;
    const big = mood === 'shock' || mood === 'wow' ? 1.25 : 1;
    const py = mood === 'shiver' ? 2 : 0;
    return (
      <>
        <Ell x={-16} y={-255} rx={11 * big} ry={14 * big * eye} fill="#FFF8E6" sw={4} />
        <Ell x={16} y={-255} rx={11 * big} ry={14 * big * eye} fill="#FFF8E6" sw={4} />
        {eye > 0.5 && <><circle cx={-15} cy={-253 + py} r={5} fill={LEAD} /><circle cx={17} cy={-253 + py} r={5} fill={LEAD} /></>}
        <Line d={mood === 'shrug' || mood === 'shock' || mood === 'wow' ? 'M -28 -280 Q -16 -290 -4 -282 M 4 -282 Q 16 -290 28 -280' : mood === 'shiver' ? 'M -28 -272 L -6 -278 M 6 -278 L 28 -272' : 'M -26 -276 Q -16 -282 -6 -276 M 6 -276 Q 16 -282 26 -276'} w={4} />
      </>
    );
  };

  return (
    <g transform={`translate(${shiver} ${bob})`}>
      {/* legs + curled shoes */}
      <Tube pts={[[-17, -108], [-22, -14]]} w={22} g="ruby" />
      <Tube pts={[[17, -108], [24, -14]]} w={22} g="cobalt" />
      <Gp g="gold" d="M -6 0 L -40 0 Q -58 -4 -56 -22 Q -44 -12 -34 -16 L -8 -16 Z" />
      <Gp g="gold" d="M 8 0 L 44 0 Q 62 -4 60 -22 Q 48 -12 38 -16 L 10 -16 Z" />
      <Circ x={-56} y={-24} r={6} g="gold" sw={4} />
      <Circ x={60} y={-24} r={6} g="gold" sw={4} />
      <g transform={`translate(0 ${-shrug * 0.3})`}>
        {/* harlequin tunic */}
        <Gp g="emerald" d="M -48 -200 L 0 -200 L 0 -104 L -18 -96 L -36 -112 L -58 -100 Z" />
        <Gp g="gold" d="M 0 -200 L 48 -200 L 58 -100 L 36 -112 L 18 -96 L 0 -104 Z" />
        <Gp g="ruby" d="M 0 -196 L 22 -150 L 0 -106 L -22 -150 Z" />
        <Gp g="cobalt" d="M -48 -196 L -26 -150 L -50 -110 Z" sw={5} />
        <Gp g="ruby" d="M 48 -196 L 26 -150 L 50 -110 Z" sw={5} />
        {/* arms */}
        <Tube pts={arms.l} w={18} g="cobalt" />
        <Tube pts={arms.r} w={18} g="ruby" />
        <Circ x={arms.l[2][0]} y={arms.l[2][1]} r={11} g="skin" sw={5} />
        <Circ x={arms.r[2][0]} y={arms.r[2][1]} r={11} g="skin" sw={5} />
        {/* ruffled collar */}
        {[-40, -20, 0, 20, 40].map((x, i) => (
          <Gp key={x} g={i % 2 ? 'ruby' : 'gold'} d={`M ${x - 14} -200 L ${x} -182 L ${x + 14} -200 L ${x} -212 Z`} sw={4} />
        ))}
        {/* head */}
        <Circ x={0} y={-246} r={44} g="skin" />
        <circle cx={-26} cy={-232} r={8} fill="#E0475A" opacity={0.5} />
        <circle cx={26} cy={-232} r={8} fill="#E0475A" opacity={0.5} />
        {eyes()}
        <Ell x={0} y={-238} rx={6} ry={5} g="ruby" sw={3} />
        {mouth()}
        {/* three-pointed hat with bells */}
        <g transform={`rotate(${wob(0)} -28 -278)`}>
          <Gp g="ruby" d="M -38 -272 C -72 -318 -96 -300 -104 -258 C -86 -288 -60 -296 -18 -284 Z" />
          <Circ x={-104} y={-256} r={9} g="gold" sw={4} />
        </g>
        <g transform={`rotate(${wob(1.7)} 0 -286)`}>
          <Gp g="emerald" d="M -16 -284 C -14 -336 6 -364 24 -378 C 18 -344 16 -312 16 -284 Z" />
          <Circ x={24} y={-380} r={9} g="gold" sw={4} />
        </g>
        <g transform={`rotate(${wob(3.1)} 28 -278)`}>
          <Gp g="cobalt" d="M 18 -284 C 58 -300 86 -300 104 -258 C 82 -292 56 -296 38 -270 Z" />
          <Circ x={104} y={-256} r={9} g="gold" sw={4} />
        </g>
        <Gp g="gold" d="M -46 -270 Q 0 -300 46 -270 L 42 -256 Q 0 -284 -42 -256 Z" sw={5} />
      </g>
    </g>
  );
};
