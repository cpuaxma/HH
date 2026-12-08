import React from 'react';
import {COLORS, FONT} from '../../config';
import {EASE_OUT, prog} from '../../lib/anim';
import {hexA} from '../Background';

const POST_H = 452;
const FLICK_EVERY = 12;
const FLICK_LEN = 9;
const MEDIA = [
  `linear-gradient(135deg, ${COLORS.peach}, ${COLORS.red})`,
  `repeating-linear-gradient(45deg, #2a2a2a 0 18px, #222 18px 36px)`,
  `radial-gradient(circle at 30% 40%, ${COLORS.cream} 0 22%, #3a3a3a 23%)`,
  `linear-gradient(180deg, ${COLORS.red}, #5a160d)`,
  `linear-gradient(135deg, #e7e4df, #a9a59f)`,
  `radial-gradient(circle at 70% 60%, ${COLORS.red} 0 26%, ${COLORS.peach} 27%)`,
];

const scrollAt = (local: number) => {
  let y = 0;
  for (let k = 0; k < 10; k++) y += POST_H * prog(local, 2 + k * FLICK_EVERY, FLICK_LEN, EASE_OUT);
  return y;
};

const Bar: React.FC<{w: number; h?: number; a?: number}> = ({w, h = 10, a = 0.18}) => (
  <div style={{width: w, height: h, borderRadius: h / 2, background: hexA(COLORS.cream, a)}} />
);

// A generic social feed flick-scrolling fast, with vertical motion blur.
export const FeedScreen: React.FC<{local: number; w: number; h: number}> = ({local, w, h}) => {
  const y = scrollAt(local);
  const v = Math.abs(y - scrollAt(local - 1));
  const blur = Math.min(16, v * 0.12);
  const first = Math.floor(y / POST_H);
  const posts = [first - 1, first, first + 1, first + 2].filter((i) => i >= 0);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="feed-vblur" x="0" y="-10%" width="100%" height="120%">
          <feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} />
        </filter>
      </svg>
      <div style={{position: 'absolute', inset: 0, filter: blur > 0.3 ? 'url(#feed-vblur)' : undefined}}>
        {posts.map((i) => (
          <div key={i} style={{position: 'absolute', left: 0, top: 70 + i * POST_H - y, width: w, height: POST_H}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px'}}>
              <div style={{width: 40, height: 40, borderRadius: 20, background: i % 2 ? COLORS.peach : COLORS.red}} />
              <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                <Bar w={110 + (i % 3) * 20} a={0.35} />
                <Bar w={70} h={8} />
              </div>
            </div>
            <div style={{height: 300, background: MEDIA[i % MEDIA.length]}} />
            <div style={{display: 'flex', gap: 14, padding: '14px 16px'}}>
              {[0, 1, 2].map((k) => (
                <div key={k} style={{width: 24, height: 24, borderRadius: 12, border: `3px solid ${hexA(COLORS.cream, 0.5)}`}} />
              ))}
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 8, padding: '0 16px'}}>
              <Bar w={w - 60} h={9} />
              <Bar w={w - 120} h={9} />
            </div>
          </div>
        ))}
      </div>
      {/* app header */}
      <div style={{position: 'absolute', left: 0, top: 0, width: w, height: 70, background: `linear-gradient(${COLORS.screen} 70%, ${hexA('#121212', 0)})`}}>
        <div style={{position: 'absolute', left: 22, top: 18, fontFamily: FONT.family, fontWeight: FONT.label, fontSize: 15, color: hexA(COLORS.cream, 0.8)}}>9:41</div>
      </div>
    </div>
  );
};
