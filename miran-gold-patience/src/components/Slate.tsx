import {interpolate, useCurrentFrame} from 'remotion';
import {FONT} from '../fonts';
import {CHARCOAL, GOLD, SAFE} from '../theme';
import {FPS, TL} from '../time';

// Era stamp styled as a film slate: the clapper stick snaps shut on each new era
// (with the camera-shutter SFX) and the year rolls up.
export const Slate: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {in: tin, out: tout, keys} = TL.slate;
  if (t < tin - 0.4 || t > tout + 0.6) return null;
  let idx = 0;
  for (let i = 0; i < keys.length; i++) if (t >= keys[i].at - 0.02) idx = i;
  const k = keys[idx];
  const next = keys[idx + 1];
  // Stick opens in the 0.3 s before a change, snaps shut on it.
  const toNext = next ? next.at - t : 99;
  const sinceThis = t - k.at;
  const open = toNext < 0.3 ? interpolate(toNext, [0, 0.3], [1, 0]) : sinceThis < 0.12 ? interpolate(sinceThis, [0, 0.12], [0.35, 0]) : 0;
  const roll = interpolate(sinceThis, [0, 0.35], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const opacity =
    interpolate(t, [tin - 0.4, tin], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) *
    interpolate(t, [tout, tout + 0.6], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const stripes = `repeating-linear-gradient(-55deg, ${GOLD} 0 14px, ${CHARCOAL} 14px 28px)`;
  return (
    <div dir="ltr" style={{position: 'absolute', top: SAFE.top + 128, right: 64, width: 196, opacity, filter: 'drop-shadow(0 6px 18px rgba(0,0,0,0.7))'}}>
      <div style={{height: 22, background: stripes, border: `1px solid ${GOLD}`, transformOrigin: '0% 100%', transform: `rotate(${-20 * open}deg)`}} />
      <div style={{height: 22, background: stripes, border: `1px solid ${GOLD}`, borderTop: 'none', marginTop: 2}} />
      <div style={{background: 'rgba(11,11,13,0.82)', border: `1px solid ${GOLD}aa`, borderTop: 'none', padding: '8px 14px 6px', fontFamily: FONT, color: GOLD}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 15, letterSpacing: 3, opacity: 0.8}}>
          <span>SCENE</span><span>{k.scene}</span>
        </div>
        <div style={{height: 1, background: `${GOLD}66`, margin: '5px 0 2px'}} />
        <div style={{height: 58, overflow: 'hidden'}}>
          <div style={{fontSize: 50, fontWeight: 300, lineHeight: '58px', letterSpacing: 4, textAlign: 'center', transform: `translateY(${roll * 58}px)`, opacity: 1 - roll * 0.6}}>
            {k.year}
          </div>
        </div>
        <div style={{fontSize: 12, letterSpacing: 4, textAlign: 'center', opacity: 0.6}}>MIRAN GOLD</div>
      </div>
    </div>
  );
};
