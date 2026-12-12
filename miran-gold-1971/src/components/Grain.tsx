import {AbsoluteFill, useCurrentFrame} from 'remotion';

// Gouache paper texture (static), film grain (changes every frame) and a warm vignette.
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width="1080" height="1920" style={{position: 'absolute', mixBlendMode: 'multiply', opacity: 0.22}}>
        <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves={4} seed={3} /><feColorMatrix values="0 0 0 0 0.83  0 0 0 0 0.72  0 0 0 0 0.55  0 0 0 0.9 0" /></filter>
        <rect width="100%" height="100%" filter="url(#paper)" />
      </svg>
      <svg width="1080" height="1920" style={{position: 'absolute', mixBlendMode: 'overlay', opacity: 0.32}}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 12} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(12,10,6,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
