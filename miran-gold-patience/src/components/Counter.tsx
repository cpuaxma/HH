import {interpolate, useCurrentFrame} from 'remotion';
import {COUNTER, BRAND} from '../strings';
import {FONT} from '../fonts';
import {GOLD, GOLD_TEXT, SAFE, clamp01, ease} from '../theme';
import {FPS, TL} from '../time';

type Key = keyof typeof COUNTER;

// Slim gold counter at the top: the value of the 1971 $1,000 in gold.
// It rolls smoothly between targets; the "+" or "~" marker fades in only once it lands.
export const Counter: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {in: tin, out: tout, keys} = TL.counter;
  if (t < tin - 0.1 || t > tout + 0.6) return null;
  let value = COUNTER[keys[0].to as Key].value;
  let marker = 1;
  let cur = COUNTER[keys[0].to as Key];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.at) break;
    const from = value;
    const target = COUNTER[k.to as Key];
    const p = k.dur > 0 ? clamp01((t - k.at) / k.dur) : 1;
    value = from + (target.value - from) * ease(p);
    cur = target;
    marker = clamp01((t - (k.at + k.dur)) / 0.3);
  }
  const opacity =
    interpolate(t, [tin, tin + 0.6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) *
    interpolate(t, [tout, tout + 0.6], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const digits = '$' + Math.round(value).toLocaleString('en-US');
  return (
    <div style={{position: 'absolute', top: SAFE.top + 20, left: 0, right: 0, opacity, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{fontFamily: FONT, fontWeight: 400, fontSize: 20, letterSpacing: 7, color: GOLD, opacity: 0.85, marginBottom: 6}}>
        {BRAND.toUpperCase()}
      </div>
      <div dir="ltr" style={{display: 'flex', alignItems: 'center', gap: 22}}>
        <div style={{width: 120, height: 1, background: `linear-gradient(90deg, transparent, ${GOLD})`}} />
        <div
          style={{
            fontFamily: FONT, fontWeight: 300, fontSize: 58, letterSpacing: 1, display: 'flex',
            filter: 'drop-shadow(0 2px 10px rgba(0,0,0,0.8))',
          }}
        >
          <span style={{opacity: cur.prefix ? marker : 0, width: cur.prefix ? 34 : 0, ...goldText}}>{cur.prefix}</span>
          {digits.split('').map((c, i) => (
            <span key={i} style={{display: 'inline-block', width: /\d/.test(c) ? 33 : c === ',' ? 14 : 30, textAlign: 'center', ...goldText}}>
              {c}
            </span>
          ))}
          <span style={{opacity: cur.suffix ? marker : 0, width: 34, ...goldText}}>{cur.suffix}</span>
        </div>
        <div style={{width: 120, height: 1, background: `linear-gradient(270deg, transparent, ${GOLD})`}} />
      </div>
    </div>
  );
};

const goldText: React.CSSProperties = {
  backgroundImage: GOLD_TEXT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
};
