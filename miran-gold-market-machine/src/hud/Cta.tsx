import {useSeconds} from '../design/time';
import {getStaticFiles, Img, staticFile} from 'remotion';
import {lerp} from '../design/motion';
import {FONTS, PALETTE} from '../design/palette';
import {cameraAt, project} from '../machine/camera';
import {OUT} from '../machine/layout';
import {cta} from '../machine/state';
import {LOGO_SCREEN} from '../three/Atmosphere';

/** public/logo.png is used when it exists; otherwise the brand mark is the "Miran Gold" wordmark alone. */
const hasLogo = () => getStaticFiles().some((f) => f.name === 'logo.png');

/** CTA brand mark: forms from the gold stream, takes a slow light sweep, then shrinks back into the core. */
export const Cta: React.FC = () => {
  const t = useSeconds();
  const c = cta(t);
  if (c.logoIn <= 0.001 || c.logoOut >= 0.999) return null;
  const logo = hasLogo();
  const core = project(OUT.core, cameraAt(t));
  const k = c.logoOut;
  const cx = lerp(LOGO_SCREEN.x, core.x, k * k);
  const cy = lerp(LOGO_SCREEN.y, core.y, k * k);
  const scale = (0.86 + 0.14 * c.logoIn) * (1 - 0.85 * k);
  const op = c.logoIn * (1 - k);
  const size = LOGO_SCREEN.r * 2;
  const sweepX = lerp(-1.2, 1.2, c.sweep);
  const wordY = logo ? LOGO_SCREEN.y + LOGO_SCREEN.r + 105 : LOGO_SCREEN.y;
  const sweepGrad = `linear-gradient(105deg, rgba(255,255,255,0) ${40 + sweepX * 50}%, rgba(255,248,220,0.85) ${50 + sweepX * 50}%, rgba(255,255,255,0) ${60 + sweepX * 50}%)`;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: op}}>
      {/* dark backdrop so the mark reads over the machine silhouette */}
      <div
        style={{
          position: 'absolute',
          left: cx - size * 1.6,
          top: cy - size * 1.3,
          width: size * 3.2,
          height: size * 3.2,
          background: 'radial-gradient(closest-side, rgba(5,8,22,0.82) 0%, rgba(5,8,22,0.6) 55%, rgba(5,8,22,0) 100%)',
          transform: `scale(${0.6 + 0.4 * scale})`,
        }}
      />
      {/* warm glow behind the mark */}
      <div
        style={{
          position: 'absolute',
          left: cx - size,
          top: cy - size,
          width: size * 2,
          height: size * 2,
          background: 'radial-gradient(circle, rgba(255,200,61,0.35) 0%, rgba(255,160,40,0.12) 35%, rgba(0,0,0,0) 65%)',
          transform: `scale(${scale})`,
        }}
      />
      {logo ? (
        <div
          style={{
            position: 'absolute',
            left: cx - size / 2,
            top: cy - size / 2,
            width: size,
            height: size,
            borderRadius: '50%',
            overflow: 'hidden',
            transform: `scale(${scale})`,
            boxShadow: '0 0 60px rgba(255,190,60,0.45), 0 20px 50px rgba(0,0,0,0.6)',
            filter: c.logoIn < 1 ? `blur(${(1 - c.logoIn) * 10}px)` : undefined,
            clipPath: `circle(${Math.min(50, c.logoIn * 62)}% at 50% 50%)`,
          }}
        >
          <Img src={staticFile('logo.png')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <div style={{position: 'absolute', inset: 0, background: sweepGrad, mixBlendMode: 'screen'}} />
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: LOGO_SCREEN.x * 2,
          top: wordY - 50,
          textAlign: 'center',
          transform: `translateY(${(1 - c.logoIn) * 24}px) scale(${1 - 0.6 * k})`,
          opacity: Math.min(1, c.logoIn * 1.4),
        }}
      >
        <span
          dir="ltr"
          style={{
            fontFamily: FONTS.brand,
            fontWeight: 700,
            fontSize: logo ? 92 : 120,
            letterSpacing: 1,
            wordSpacing: 10,
            whiteSpace: 'pre',
            backgroundImage: `${sweepGrad}, linear-gradient(180deg, #FFF1B8 0%, ${PALETTE.gold} 45%, #B9791A 100%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))',
          }}
        >
          Miran Gold
        </span>
      </div>
    </div>
  );
};
