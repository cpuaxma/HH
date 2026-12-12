export const GOLD = '#D4AF37';
export const GOLD_HI = '#F3DE9A';
export const GOLD_LO = '#9C7A1E';
export const CHARCOAL = '#0B0B0D';
export const GOLD_TEXT = `linear-gradient(180deg, ${GOLD_HI} 0%, ${GOLD} 55%, ${GOLD_LO} 100%)`;

// Social-app safe zones for 1080x1920: keep text out of the top 180 px and bottom 380 px.
export const SAFE = {top: 180, bottom: 1920 - 380};

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
