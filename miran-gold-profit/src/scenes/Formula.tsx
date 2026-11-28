import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Num, Pill, useEnter} from '../components/ui';
import {TEXT, TRADE} from '../content';
import {cue} from '../timeline';
import {C, EASE, GOLD_FILL} from '../theme';

const COL = 292;
const TOP = 600;

export const Formula: React.FC = () => {
  const frame = useCurrentFrame();
  const blockAt = [cue('formula', 'حجم', 1, 6), cue('formula', 'مئة', 1, 36), cue('formula', 'حركة', 1, 53)];
  const explainAt = [cue('formula', 'اللوت', 2, 88), cue('formula', 'وكل', 1, 127), cue('formula', 'والحركة', 1, 167)];
  const active = explainAt.reduce((acc, at, i) => (frame >= at ? i : acc), -1);

  const title = useEnter(0, 14);
  const eq = useEnter(2, 16);

  const explain = [
    <>{TEXT.explain[0]}</>,
    <>
      كل لوت يمثل <Num style={{color: C.goldLight, fontWeight: 800}}>{TRADE.contract}</Num> أونصة ذهب
    </>,
    <>{TEXT.explain[2]}</>,
  ];

  return (
    <AbsoluteFill dir="rtl">
      <div style={{position: 'absolute', top: TOP, width: '100%', textAlign: 'center', opacity: title}}>
        <Pill>{TEXT.formulaTitle}</Pill>
      </div>

      <div
        style={{
          position: 'absolute',
          top: TOP + 110,
          width: '100%',
          textAlign: 'center',
          fontSize: 92,
          fontWeight: 800,
          opacity: eq,
          transform: `translateX(${(1 - eq) * 40}px)`,
        }}
      >
        {TEXT.profit} <span style={{color: C.gold}}>=</span>
      </div>

      {/* Three gold blocks; in RTL the first one sits on the right. */}
      <div
        style={{
          position: 'absolute',
          top: TOP + 280,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
        }}
      >
        {TEXT.blocks.map((label, i) => {
          const p = interpolate(frame, [blockAt[i], blockAt[i] + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: EASE.out,
          });
          const e = interpolate(frame, [explainAt[i], explainAt[i] + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: EASE.out,
          });
          const isActive = active === i;
          const glow = isActive ? 1 : 0.35;
          const isNum = i === 1;
          return (
            <React.Fragment key={i}>
              {i > 0 && (
                <div
                  style={{
                    width: 50,
                    height: 150,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 64,
                    fontWeight: 700,
                    color: C.gold,
                    opacity: p,
                  }}
                >
                  ×
                </div>
              )}
              <div style={{width: COL, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                <div
                  style={{
                    width: COL,
                    height: 150,
                    borderRadius: 26,
                    background: GOLD_FILL,
                    color: '#16120A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: isNum ? 76 : 48,
                    fontWeight: 800,
                    opacity: p,
                    transform: `translateX(${(1 - p) * 90}px) scale(${isActive ? 1.04 : 1})`,
                    boxShadow: `0 0 ${30 + glow * 40}px rgba(212,175,55,${0.25 + glow * 0.35}), inset 0 2px 0 rgba(255,255,255,0.45)`,
                  }}
                >
                  {isNum ? <Num>{label}</Num> : label}
                </div>
                {/* connector + plain explanation under the block */}
                <div
                  style={{
                    width: 3,
                    height: 70 * e,
                    marginTop: 10,
                    background: `linear-gradient(${C.gold}, rgba(212,175,55,0.15))`,
                  }}
                />
                <div
                  style={{
                    marginTop: 16,
                    width: COL - 10,
                    textAlign: 'center',
                    fontSize: 40,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    color: isActive ? C.white : C.soft,
                    opacity: e,
                    transform: `translateX(${(1 - e) * 30}px)`,
                  }}
                >
                  {explain[i]}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
