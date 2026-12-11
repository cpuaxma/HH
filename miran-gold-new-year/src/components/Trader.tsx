import React from 'react';
import {C, SHADOW} from '../theme';

export type TraderProps = {
  x: number;
  y: number; // feet line
  s?: number;
  armL?: number; // degrees, 0 = hanging down, 180 = straight up
  armR?: number;
  lift?: number; // jump height in px (unscaled)
  tilt?: number;
  mouth?: 'smile' | 'flat' | 'open';
  suit?: string;
  tie?: string;
  hair?: string;
  hairStyle?: 0 | 1 | 2;
  glasses?: boolean;
  squash?: number; // 1 = normal; <1 squashed on landing
  rightHand?: React.ReactNode; // drawn in the right hand's local frame (hand at 0,62)
  blink?: boolean;
  shadow?: string;
};

/** Front-facing papercut trader. Origin at the feet. About 205 px tall at s = 1. */
export const Trader: React.FC<TraderProps> = ({
  x,
  y,
  s = 1,
  armL = 12,
  armR = 12,
  lift = 0,
  tilt = 0,
  mouth = 'smile',
  suit = C.ink2,
  tie = C.gold,
  hair = C.ink,
  hairStyle = 0,
  glasses = false,
  squash = 1,
  rightHand,
  blink = false,
  shadow = SHADOW,
}) => {
  const arm = (side: -1 | 1, angle: number, hand?: React.ReactNode) => (
    <g transform={`translate(${side * 29},-130) rotate(${side === -1 ? angle : -angle})`}>
      <rect x={-7.5} y={-4} width={15} height={60} rx={7.5} fill={suit} />
      <rect x={-7.5} y={44} width={15} height={8} fill={C.paperWhite} />
      <circle cx={0} cy={62} r={9.5} fill={C.cream} />
      {hand ? <g transform="translate(0,62)">{hand}</g> : null}
    </g>
  );
  const hairPath = [
    'M-30,-176 Q-31,-206 0,-207 Q31,-206 30,-176 Q22,-192 0,-190 Q-20,-191 -30,-176 Z',
    'M-31,-172 Q-34,-210 2,-208 Q34,-205 30,-170 Q26,-190 10,-186 L14,-196 Q-4,-186 -22,-190 Q-28,-182 -31,-172 Z',
    'M-30,-178 Q-28,-204 0,-206 Q28,-204 30,-178 L24,-186 L16,-180 L8,-188 L0,-181 L-8,-188 L-16,-180 L-24,-186 Z',
  ][hairStyle];
  const mouthEl =
    mouth === 'open' ? (
      <path d="M-11,-161 Q0,-140 11,-161 Z" fill={C.ink} />
    ) : mouth === 'flat' ? (
      <path d="M-8,-157 L8,-157" stroke={C.ink} strokeWidth={3.2} strokeLinecap="round" />
    ) : (
      <path d="M-10,-160 Q0,-150 10,-160" stroke={C.ink} strokeWidth={3.2} strokeLinecap="round" fill="none" />
    );
  const shadowScale = Math.max(0.35, 1 - lift / 260);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={3} rx={36 * shadowScale} ry={7 * shadowScale} fill="rgba(0,0,0,0.22)" />
      <g transform={`translate(0,${-lift}) rotate(${tilt}) scale(${1 / Math.sqrt(squash)},${squash})`} style={{filter: shadow}}>
        {/* legs */}
        <rect x={-21} y={-74} width={15} height={70} rx={6} fill={C.ink} />
        <rect x={6} y={-74} width={15} height={70} rx={6} fill={C.ink} />
        <ellipse cx={-16} cy={-4} rx={14} ry={6.5} fill="#121117" />
        <ellipse cx={16} cy={-4} rx={14} ry={6.5} fill="#121117" />
        {/* torso */}
        <path d="M-31,-134 Q-32,-143 -22,-144 L22,-144 Q32,-143 31,-134 L29,-72 Q29,-66 23,-66 L-23,-66 Q-29,-66 -29,-72 Z" fill={suit} />
        <path d="M-13,-144 L0,-110 L13,-144 Z" fill={C.paperWhite} />
        <path d="M-4.5,-138 L4.5,-138 L6.5,-106 L0,-97 L-6.5,-106 Z" fill={tie} />
        <path d="M-22,-144 L-6,-112 L-12,-144 Z M22,-144 L6,-112 L12,-144 Z" fill="rgba(255,255,255,0.10)" />
        {/* arms */}
        {arm(-1, armL)}
        {arm(1, armR, rightHand)}
        {/* head */}
        <rect x={-7} y={-152} width={14} height={12} fill={C.cream} />
        <circle cx={0} cy={-174} r={31} fill={C.cream} />
        <path d={hairPath} fill={hair} />
        {blink ? (
          <>
            <path d="M-14,-174 L-6,-174 M6,-174 L14,-174" stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx={-10} cy={-174} r={3.6} fill={C.ink} />
            <circle cx={10} cy={-174} r={3.6} fill={C.ink} />
          </>
        )}
        {glasses ? (
          <g stroke={C.ink} strokeWidth={2.4} fill="none">
            <circle cx={-10} cy={-174} r={8} />
            <circle cx={10} cy={-174} r={8} />
            <path d="M-2,-174 L2,-174" />
          </g>
        ) : null}
        <ellipse cx={-19} cy={-163} rx={5} ry={3} fill="rgba(212,175,55,0.35)" />
        <ellipse cx={19} cy={-163} rx={5} ry={3} fill="rgba(212,175,55,0.35)" />
        {mouthEl}
      </g>
    </g>
  );
};

/** A papercut candlestick (body + wick), origin at the bottom of the lower wick. */
export const Candle: React.FC<{x: number; y: number; w: number; h: number; color: string; wick?: number; grow?: number}> = ({
  x,
  y,
  w,
  h,
  color,
  wick = 0.22,
  grow = 1,
}) => {
  const wh = h * wick;
  return (
    <g transform={`translate(${x},${y}) scale(1,${grow})`}>
      <rect x={-2.5} y={-h - 2 * wh} width={5} height={h + 2 * wh} rx={2} fill={color} />
      <rect x={-w / 2} y={-h - wh} width={w} height={h} rx={3} fill={color} />
      <rect x={-w / 2 + 3} y={-h - wh + 3} width={w * 0.28} height={h - 6} rx={2} fill="rgba(255,255,255,0.22)" />
    </g>
  );
};
