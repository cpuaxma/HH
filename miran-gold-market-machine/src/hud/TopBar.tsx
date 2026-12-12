import {useSeconds} from '../design/time';
import {spring, useVideoConfig} from 'remotion';
import {clamp, ramp} from '../design/motion';
import {PALETTE} from '../design/palette';
import {gauge, slowmoAmount} from '../machine/state';
import {SAFE, SLOWMO} from '../timeline';
import {hardBox, pixel, PixelArrow} from './style';

const SEGMENTS = 10;
const METERS = [
  {key: 'gold', label: 'GOLD', color: PALETTE.gold},
  {key: 'usd', label: 'USD', color: PALETTE.usd},
  {key: 'btc', label: 'BTC', color: PALETTE.btc},
] as const;

const Meter: React.FC<{label: string; color: string; value: number; delta: number}> = ({label, color, value, delta}) => {
  const lit = value * SEGMENTS;
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
      <div style={{...pixel(16, color), width: 66}}>{label}</div>
      <div style={{display: 'flex', gap: 3, alignItems: 'flex-end'}}>
        {Array.from({length: SEGMENTS}, (_, i) => {
          const k = clamp(lit - i);
          const isTop = k > 0 && lit - i < 1.0001;
          return (
            <div key={i} style={{position: 'relative', width: 14, height: 15 + i * 1.7, background: '#1a2148'}}>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: color,
                  opacity: k,
                  boxShadow: isTop ? `0 0 12px ${color}` : undefined,
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{width: 16, opacity: clamp(Math.abs(delta) * 30)}}>
        <PixelArrow dir={delta >= 0 ? 'up' : 'down'} size={16} color={delta >= 0 ? '#5CFF9D' : '#FF5A5A'} />
      </div>
    </div>
  );
};

/** "MARKET PULSE": slim pixel gauge strip with live GOLD / USD / BTC meters and the slow-motion badge. */
export const TopBar: React.FC = () => {
  const t = useSeconds();
  const {fps} = useVideoConfig();
  const slow = slowmoAmount(t);
  const badgeIn = spring({frame: (t - SLOWMO.t0) * fps, fps, config: {damping: 11, stiffness: 180}});
  const badgeOut = ramp(t, SLOWMO.t1 - 0.1, SLOWMO.t1 + 0.25);
  const badge = t >= SLOWMO.t0 ? badgeIn * (1 - badgeOut) : 0;
  const blink = Math.floor(t * 2.5) % 2 === 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.left,
        top: 112,
        width: SAFE.right - SAFE.left,
        padding: '14px 18px 14px',
        boxSizing: 'border-box',
        ...hardBox('#141A33', 'rgba(9,13,36,0.78)'),
        outline: `3px solid ${PALETTE.yellow}`,
        outlineOffset: -9,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 26, padding: '2px 6px 0'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <div style={{width: 12, height: 12, background: blink ? PALETTE.red : '#5a1a22', boxShadow: blink ? `0 0 10px ${PALETTE.red}` : undefined}} />
          <div style={pixel(21, PALETTE.yellow)}>MARKET PULSE</div>
        </div>
        <div
          style={{
            ...pixel(15, PALETTE.white),
            background: PALETTE.red,
            padding: '6px 10px',
            border: '3px solid #141A33',
            transform: `scale(${badge})`,
            opacity: badge > 0.02 ? 1 : 0,
            boxShadow: `0 0 ${18 * slow}px rgba(229,56,59,0.8)`,
          }}
        >
          {SLOWMO.badge}
        </div>
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 12, padding: '0 6px'}}>
        {METERS.map((m) => (
          <Meter key={m.key} label={m.label} color={m.color} value={gauge(m.key, t)} delta={gauge(m.key, t) - gauge(m.key, t - 0.2)} />
        ))}
      </div>
    </div>
  );
};

export const TOPBAR_BOTTOM = 112 + 128;
