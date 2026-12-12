import {useSeconds} from '../design/time';
import {spring, useVideoConfig} from 'remotion';
import {lerp, ramp, EASE} from '../design/motion';
import {PALETTE} from '../design/palette';
import {BANNER_DROP_S, BANNER_TEASE_S, BANNERS, SAFE, SAFE_CX, type Banner} from '../timeline';
import {pixel} from './style';

const BIG = {fs: 38, badge: 88, top: 318};
const DOCK = {scale: 0.5, top: 256};

const Star: React.FC<{size: number}> = ({size}) => {
  const pts = Array.from({length: 10}, (_, i) => {
    const r = i % 2 === 0 ? size / 2 : size / 4.6;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return `${size / 2 + Math.cos(a) * r},${size / 2 + Math.sin(a) * r}`;
  }).join(' ');
  return (
    <svg width={size} height={size}>
      <polygon points={pts} fill="#fff" />
    </svg>
  );
};

const BannerView: React.FC<{b: Banner; next?: Banner; t: number; fps: number}> = ({b, next, t, fps}) => {
  const local = t - b.t0;
  const drop = spring({frame: local * fps, fps, config: {damping: 10, stiffness: 140, mass: 0.9}});
  const dock = ramp(t, b.t0 + BANNER_DROP_S - 0.35, b.t0 + BANNER_DROP_S + 0.15, EASE.inOut);
  const exit = ramp(t, b.t1 - 0.15, b.t1 + 0.2, EASE.in);
  // open loop: the badge flickers to the next number before the next section starts
  const teaseK = next ? ramp(t, b.t1 - BANNER_TEASE_S, b.t1 - BANNER_TEASE_S + 0.05) : 0;
  const flick = teaseK > 0 && (Math.floor((t - (b.t1 - BANNER_TEASE_S)) * 9) % 2 === 0 || t > b.t1 - 0.3);
  const showN = flick && next ? next.n : b.n;
  const badgeColor = flick && next ? next.accent : PALETTE.red;

  const width = b.label.length * BIG.fs + 56 + BIG.badge * 0.62;
  const scale = lerp(1, DOCK.scale, dock);
  const bigLeft = SAFE_CX - width / 2;
  const left = lerp(bigLeft, SAFE.left + 26, dock);
  const top = lerp(lerp(-260, BIG.top, drop), DOCK.top, dock) - 40 * exit;
  const pulse = flick ? 1 + 0.12 * Math.sin((t - b.t1) * 30) : 1;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        transform: `scale(${scale})`,
        transformOrigin: 'left top',
        opacity: 1 - exit,
      }}
    >
      <div
        style={{
          position: 'relative',
          marginLeft: BIG.badge * 0.38,
          width,
          height: BIG.badge * 0.95,
          background: PALETTE.yellow,
          border: '7px solid #141A33',
          boxShadow: '10px 10px 0 rgba(0,0,0,0.55)',
          display: 'flex',
          alignItems: 'center',
          boxSizing: 'border-box',
          paddingLeft: BIG.badge * 0.62 + 6,
        }}
      >
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 9, background: b.accent}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 5, background: 'rgba(255,255,255,0.55)'}} />
        <div style={{...pixel(BIG.fs, '#141A33'), marginTop: 2}}>{b.label}</div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: -BIG.badge * 0.1,
          top: -BIG.badge * 0.06,
          width: BIG.badge,
          height: BIG.badge,
          borderRadius: '50%',
          background: badgeColor,
          border: '7px solid #141A33',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${pulse})`,
          boxShadow: flick ? `0 0 26px ${badgeColor}` : '6px 6px 0 rgba(0,0,0,0.5)',
        }}
      >
        {showN === 0 ? <Star size={44} /> : <div style={{...pixel(36, '#fff'), marginLeft: 4, marginTop: 4}}>{showN}</div>}
      </div>
    </div>
  );
};

/** Thick-bordered yellow section banners with the red numbered badge. */
export const Banners: React.FC = () => {
  const t = useSeconds();
  const {fps} = useVideoConfig();
  return (
    <>
      {BANNERS.map((b, i) =>
        t >= b.t0 && t < b.t1 + 0.25 ? <BannerView key={b.label} b={b} next={BANNERS[i + 1]} t={t} fps={fps} /> : null,
      )}
    </>
  );
};
