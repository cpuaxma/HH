import React from 'react';
import {Gp, Tube, Circ, Ell, Line, blink} from './kit';
import {LEAD} from '../glass/palette';

export type MerchantMood = 'sly' | 'grin' | 'mock' | 'jealous' | 'weep';
export type MerchantPose = 'rest' | 'sell' | 'point' | 'wipe' | 'reach';
type Props = {t: number; mood: MerchantMood; pose?: MerchantPose; hand?: (x: number, y: number) => React.ReactNode};

/** Greedy Merchant: rotund, ruby robe, amber turban with an emerald jewel, curled moustache. Origin = feet. */
export const Merchant: React.FC<Props> = ({t, mood, pose = 'rest', hand}) => {
  const laugh = mood === 'mock' ? Math.abs(Math.sin(t * 9)) * 5 : 0;
  const bob = Math.sin(t * 2.6) * 3 - laugh;
  const br = Math.sin(t * 2.1);
  const eye = blink(t, 2.9, 0.2);
  const tilt = mood === 'mock' ? -6 : mood === 'weep' ? 5 : 0;

  const sh = {l: [-66, -224] as [number, number], r: [66, -224] as [number, number]};
  let l: [number, number][] = [sh.l, [-92, -160], [-60, -120]];
  let r: [number, number][] = [sh.r, [92, -160], [60, -120]];
  if (pose === 'sell') r = [sh.r, [112, -268], [104, -330 + Math.sin(t * 5) * 6]];
  if (pose === 'point') l = [sh.l, [-118, -216], [-168, -230]];
  if (pose === 'reach') l = [sh.l, [-112, -196], [-150, -176]];
  if (pose === 'wipe') ((l = [sh.l, [-70, -250], [-20, -290]]), (r = [sh.r, [70, -250], [20, -290]]));

  const face = () => {
    const tear = (k: number) => ((t * 1.4 + k) % 1);
    switch (mood) {
      case 'grin':
        return (
          <>
            <Line d="M -24 -296 Q -15 -304 -6 -296 M 6 -296 Q 15 -304 24 -296" w={4} />
            <Gp fill="#FFF8E6" d="M -26 -268 Q 0 -238 26 -268 Q 0 -260 -26 -268 Z" sw={4} />
            <Line d="M -10 -262 L -10 -254 M 0 -260 L 0 -250 M 10 -262 L 10 -254" w={2.5} />
          </>
        );
      case 'mock':
        return (
          <>
            <Line d="M -24 -294 Q -15 -302 -6 -294 M 6 -294 Q 15 -302 24 -294" w={4} />
            <Gp fill="#5a0e1a" d={`M -22 -268 Q 0 ${-236 - laugh} 22 -268 Z`} sw={4} />
          </>
        );
      case 'jealous':
        return (
          <>
            <Ell x={-14} y={-294} rx={8} ry={4 * eye + 1} fill="#FFF8E6" sw={3} />
            <Ell x={14} y={-294} rx={8} ry={4 * eye + 1} fill="#FFF8E6" sw={3} />
            <circle cx={-19} cy={-294} r={3} fill={LEAD} />
            <circle cx={9} cy={-294} r={3} fill={LEAD} />
            <Line d="M -26 -306 L -6 -300 M 6 -300 L 26 -306" w={4} />
            <Line d="M -16 -258 Q 0 -270 16 -258" w={4} />
          </>
        );
      case 'weep':
        return (
          <>
            <Line d="M -24 -296 L -8 -292 M 8 -292 L 24 -296" w={4} />
            <Line d="M -28 -308 L -6 -302 M 6 -302 L 28 -308" w={3.5} />
            <Gp fill="#5a0e1a" d="M -18 -256 Q 0 -276 18 -256 Q 0 -262 -18 -256 Z" sw={4} />
            {[0, 0.5].map((k) => (
              <g key={k}>
                <Gp g="cobalt" d={`M -20 ${-288 + tear(k) * 70} q -6 10 0 14 q 6 -4 0 -14 Z`} sw={3} op={1 - tear(k)} />
                <Gp g="cobalt" d={`M 20 ${-288 + tear(k + 0.25) * 70} q -6 10 0 14 q 6 -4 0 -14 Z`} sw={3} op={1 - tear(k + 0.25)} />
              </g>
            ))}
          </>
        );
      default:
        return (
          <>
            <Ell x={-14} y={-294} rx={7} ry={4 * eye + 0.5} fill={LEAD} sw={0} />
            <Ell x={14} y={-294} rx={7} ry={4 * eye + 0.5} fill={LEAD} sw={0} />
            <Line d="M -12 -262 Q 4 -256 16 -266" w={4} />
          </>
        );
    }
  };

  return (
    <g transform={`translate(0 ${bob})`}>
      <Gp g="amber" d="M -60 -12 L -14 -12 L -18 0 L -74 0 Q -82 -8 -60 -12 Z" />
      <Gp g="amber" d="M 14 -12 L 60 -12 Q 82 -8 74 0 L 18 0 Z" />
      <g transform={`translate(0 -120) scale(${1 + br * 0.018} ${1 + br * 0.01}) translate(0 120)`}>
        {/* robe */}
        <Gp g="ruby" d="M -70 -232 Q -98 -120 -94 -8 L 94 -8 Q 98 -120 70 -232 Q 0 -256 -70 -232 Z" />
        <Gp g="amber" d="M -18 -244 L 18 -244 L 24 -8 L -24 -8 Z" sw={5} />
        <Gp g="gold" d="M -94 -40 Q 0 -24 94 -40 L 94 -8 L -94 -8 Z" sw={5} />
        <Gp g="gold" d="M -90 -136 Q 0 -110 90 -136 L 88 -112 Q 0 -86 -88 -112 Z" sw={5} />
        <Circ x={0} y={-112} r={11} g="emerald" sw={4} />
        {/* arms */}
        <Tube pts={l} w={26} g="ruby" />
        <Tube pts={r} w={26} g="ruby" />
        {hand?.(r[2][0], r[2][1])}
        <Circ x={l[2][0]} y={l[2][1]} r={13} g="skin" sw={5} />
        <Circ x={r[2][0]} y={r[2][1]} r={13} g="skin" sw={5} />
        {/* head */}
        <g transform={`rotate(${tilt} 0 -260)`}>
          <Circ x={0} y={-282} r={42} g="skin" />
          {mood === 'jealous' && <circle cx={0} cy={-282} r={40} fill="#2E9E68" opacity={0.35} />}
          <Gp g="amber" fill="#7A3F0C" d="M -22 -256 Q 0 -206 22 -256 Q 0 -246 -22 -256 Z" sw={4} />
          {face()}
          <Gp fill="#3a1c06" d="M 0 -274 C -14 -282 -30 -278 -38 -266 C -26 -270 -14 -268 0 -270 C 14 -268 26 -270 38 -266 C 30 -278 14 -282 0 -274 Z" sw={3} />
          <Ell x={0} y={-282} rx={6} ry={8} g="skin" sw={3} />
          {/* turban */}
          <Gp g="amber" d="M -52 -296 C -64 -352 -22 -376 0 -376 C 22 -376 64 -352 52 -296 Q 0 -312 -52 -296 Z" />
          <Line d="M -48 -318 Q 0 -340 48 -318 M -40 -342 Q 0 -360 40 -342" w={4} />
          <Gp g="pearl" d={`M 4 -340 C 10 -380 30 ${-404 + Math.sin(t * 2) * 4} 44 -402 C 32 -384 22 -366 14 -338 Z`} sw={4} />
          <Gp g="emerald" d="M 0 -346 L 12 -330 L 0 -314 L -12 -330 Z" sw={4} />
        </g>
      </g>
    </g>
  );
};
