import React from 'react';
import {Img, staticFile} from 'remotion';
import {BRAND, COLORS, END_CARD_TIMING, EndCard as EndCardCfg, FONT, LAYOUT, MOTION} from '../config';
import {mix, prog, springAt} from '../lib/anim';
import {ChiliStem} from './ChiliStem';
import {Headline} from './Headline';

// Red end card: big cream logo, "Marketing / with a kick.", DM pill,
// handle and email. The background shift itself happens in <Background>.
export const EndCard: React.FC<{cfg: EndCardCfg; local: number}> = ({cfg, local}) => {
  const T = END_CARD_TIMING;
  const logoS = springAt(local, T.logo, MOTION.cardSpring);
  const logoO = prog(local, T.logo, 10);
  const ctaS = springAt(local, T.cta, MOTION.popSpring);
  const ctaO = prog(local, T.cta, 6);
  const hasCta = !!cfg.cta;
  const handle = prog(local, hasCta ? T.handle : T.handleNoCta, 12);
  const email = prog(local, hasCta ? T.email : T.emailNoCta, 12);
  const logoW = 540;
  const logoH = logoW / BRAND.logoAspect;
  // Without the pill the block is shorter; drop it to stay optically centred.
  const logoTop = hasCta ? 350 : 420;
  const headTop = logoTop + logoH + 70;
  const headSize = 104;
  const ctaTop = headTop + headSize * LAYOUT.headline.lineHeight * 2 + (hasCta ? 60 : 50);
  const ctaH = 104;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <ChiliStem
        variant="end"
        progress={prog(local, T.stem, 50)}
        width={760}
        height={760}
        strokeWidth={10}
        color={COLORS.cream}
        opacity={cfg.stemOpacity}
        style={{position: 'absolute', right: -30, bottom: -20}}
      />
      <Img
        data-qa="end-logo"
        data-qa-block=""
        src={staticFile(BRAND.logo)}
        style={{position: 'absolute', left: (1080 - logoW) / 2, top: logoTop, width: logoW, height: logoH, opacity: logoO, transform: `scale(${mix(0.9, 1, logoS)})`}}
      />
      <Headline lines={cfg.headline} frame={local - T.headline} top={headTop} align="center" maxSize={headSize} hotColor={cfg.highlightColor} />
      <div style={{position: 'absolute', left: 0, width: '100%', top: ctaTop, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        {hasCta ? (
        <div
          data-qa="end-cta"
          data-qa-block=""
          style={{
            height: ctaH,
            padding: '0 56px',
            borderRadius: ctaH / 2,
            background: COLORS.cream,
            display: 'flex',
            alignItems: 'center',
            fontFamily: FONT.family,
            fontWeight: FONT.headline,
            fontSize: 48,
            color: COLORS.red,
            whiteSpace: 'nowrap',
            opacity: ctaO,
            transform: `scale(${mix(0.7, 1, ctaS)})`,
            boxShadow: '0 18px 40px rgba(80,10,0,0.35)',
          }}
        >
          {cfg.cta}
        </div>
        ) : null}
        <div
          data-qa="end-handle"
          data-qa-block=""
          style={{marginTop: hasCta ? 40 : 0, fontFamily: FONT.family, fontWeight: FONT.headline, fontSize: 44, color: COLORS.cream, opacity: handle, transform: `translateY(${(1 - handle) * 8}px)`}}
        >
          {BRAND.instagram}
        </div>
        <div
          data-qa="end-email"
          data-qa-block=""
          style={{marginTop: 14, fontFamily: FONT.family, fontWeight: FONT.label, fontSize: 30, color: COLORS.cream, opacity: 0.88 * email, transform: `translateY(${(1 - email) * 8}px)`}}
        >
          {BRAND.email}
        </div>
      </div>
    </div>
  );
};
