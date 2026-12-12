import React from 'react';
import {Gp, Tube, Circ, Ell, Line, blink, lerpP} from './kit';

export type KnightPose = 'rest' | 'hold' | 'tea' | 'guard';
type Props = {t: number; pose?: KnightPose; sip?: number; hand?: (x: number, y: number) => React.ReactNode; seated?: boolean};

/** Sir Ounce: calm knight, steel armour, emerald tabard, ruby cape and plume, gold coin shield. Origin = feet. */
export const Knight: React.FC<Props> = ({t, pose = 'rest', sip = 0, hand}) => {
  const bob = Math.sin(t * 2.0) * 3;
  const br = Math.sin(t * 2.4);
  const eye = blink(t, 3.4, 0.7);
  const sway = Math.sin(t * 1.3) * 6;

  // right arm (viewer's right): shoulder -> elbow -> hand
  const sh: [number, number] = [62, -266];
  let el: [number, number] = [80, -200];
  let hd: [number, number] = [84, -142];
  if (pose === 'hold') ((el = [96, -206]), (hd = [118, -176]));
  if (pose === 'guard') ((el = [70, -205]), (hd = [30, -196]));
  if (pose === 'tea') {
    el = lerpP([100, -205], [92, -262], sip);
    hd = lerpP([104, -176], [30, -318], sip);
  }

  return (
    <g transform={`translate(0 ${bob})`}>
      {/* cape */}
      <Gp g="ruby" d={`M -58 -280 L 58 -280 C 80 -200 96 -110 ${100 + sway} -18 Q 50 ${-6 + sway * 0.5} 0 -16 Q -50 ${-6 - sway * 0.5} ${-100 + sway} -18 C -96 -110 -80 -200 -58 -280 Z`} />
      {/* legs + boots */}
      <Gp g="steel" d="M -44 -128 L -12 -128 L -14 -24 L -44 -24 Z" />
      <Gp g="steel" d="M 12 -128 L 44 -128 L 44 -24 L 14 -24 Z" />
      <Gp g="cobalt" d="M -50 -30 L -10 -30 L -8 0 L -60 0 Q -62 -18 -50 -30 Z" />
      <Gp g="cobalt" d="M 10 -30 L 50 -30 Q 62 -18 60 0 L 8 0 Z" />
      <g transform={`translate(0 -140) scale(${1 + br * 0.006} ${1 + br * 0.014}) translate(0 140)`}>
        {/* torso */}
        <Gp g="steel" d="M -62 -284 Q 0 -300 62 -284 L 58 -150 Q 0 -132 -58 -150 Z" />
        <Gp g="emerald" d="M -34 -278 L 34 -278 L 40 -106 L 0 -90 L -40 -106 Z" />
        <Gp g="gold" d="M 0 -240 L 16 -214 L 0 -188 L -16 -214 Z" sw={5} />
        <Gp g="gold" d="M -58 -160 Q 0 -146 58 -160 L 58 -142 Q 0 -128 -58 -142 Z" sw={5} />
        <Ell x={-66} y={-272} rx={28} ry={21} g="steel" />
        <Ell x={66} y={-272} rx={28} ry={21} g="steel" />
        {/* head */}
        <Gp g="skin" d="M -28 -335 a 28 33 0 1 0 56 0 a 28 33 0 1 0 -56 0 Z" />
        <Ell x={-11} y={-340} rx={4.5} ry={5 * eye} fill="#0b0a09" sw={0} />
        <Ell x={11} y={-340} rx={4.5} ry={5 * eye} fill="#0b0a09" sw={0} />
        <Line d="M -18 -352 L -6 -350 M 6 -350 L 18 -352" w={3.5} />
        <Line d={pose === 'tea' && sip > 0.85 ? 'M -6 -318 Q 0 -314 6 -318' : 'M -10 -320 Q 0 -312 10 -320'} w={3.5} />
        <Gp g="steel" rule="evenodd" d="M -52 -298 L -52 -345 C -52 -396 -28 -414 0 -414 C 28 -414 52 -396 52 -345 L 52 -298 L 30 -298 L 30 -335 A 30 35 0 0 0 -30 -335 L -30 -298 Z" />
        <Line d="M 0 -414 L 0 -372" w={4} />
        <Gp g="ruby" d={`M 4 -410 C 30 ${-454 + sway * 0.5} ${84 + sway} -446 ${98 + sway} -400 C 76 -424 46 -418 30 -396 Z`} />
        {/* shield: the gold coin */}
        <g transform="translate(-80 -205)">
          <Circ x={0} y={0} r={76} fill="url(#g-coin)" sw={8} />
          {Array.from({length: 40}, (_, i) => {
            const a = (i / 40) * Math.PI * 2;
            return <line key={i} x1={Math.cos(a) * 66} y1={Math.sin(a) * 66} x2={Math.cos(a) * 74} y2={Math.sin(a) * 74} stroke="#7E5F10" strokeWidth={3} />;
          })}
          <Circ x={0} y={0} r={56} fill="none" sw={5} />
          <Gp g="ruby" d="M -30 14 L -30 -14 L -15 2 L 0 -22 L 15 2 L 30 -14 L 30 14 Z" sw={5} />
          <Gp g="amber" d="M -32 16 L 32 16 L 32 28 L -32 28 Z" sw={5} />
        </g>
        {/* right arm */}
        <Tube pts={[sh, el, hd]} w={24} g="steel" />
        {hand?.(hd[0], hd[1])}
        <Circ x={hd[0]} y={hd[1]} r={13} g="steel" />
      </g>
    </g>
  );
};
