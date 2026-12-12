import {AbsoluteFill, random, useCurrentFrame} from 'remotion';

// Light depth layer over the still: drifting dust, rain streaks, gold glints or paper scraps.
export const Particles: React.FC<{kind: 'dust' | 'rain' | 'glints' | 'paper' | null; seed: string}> = ({kind, seed}) => {
  const frame = useCurrentFrame();
  if (!kind) return null;
  const n = {dust: 40, rain: 90, glints: 26, paper: 9}[kind];
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {Array.from({length: n}, (_, i) => {
        const r = (k: string) => random(`${seed}-${kind}-${i}-${k}`);
        if (kind === 'rain') {
          const sp = 38 + r('s') * 22, x = r('x') * 1180 - 50, y = ((r('y') * 2100 + frame * sp) % 2100) - 100;
          return <div key={i} style={{position: 'absolute', left: x - y * 0.12, top: y, width: 2, height: 60 + r('h') * 50, background: 'rgba(200,220,230,0.28)', transform: 'rotate(7deg)'}} />;
        }
        if (kind === 'paper') {
          const sp = 3 + r('s') * 5, x = (r('x') * 1300 + frame * sp * (r('d') > 0.5 ? 1 : -1) + 1300) % 1300 - 110;
          const y = 300 + r('y') * 1100 + Math.sin(frame / 9 + i) * 40;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: 70 + r('w') * 50, height: 50 + r('h') * 30, background: 'repeating-linear-gradient(180deg, #efe4c8 0 9px, #d9cfb4 9px 11px)', opacity: 0.6,
            boxShadow: '0 6px 14px rgba(0,0,0,0.25)', transform: `rotate(${frame * (r('r') - 0.5) * 8 + r('a') * 360}deg) skewX(${Math.sin(frame / 6 + i) * 18}deg)`}} />;
        }
        const glint = kind === 'glints';
        const x = r('x') * 1080 + Math.sin(frame / (40 + r('p') * 40) + i) * 30;
        const y = (r('y') * 1920 - frame * (glint ? 0.4 : 0.6 + r('s') * 0.8) + 1920) % 1920;
        const tw = glint ? Math.max(0, Math.sin(frame / (6 + r('t') * 8) + i * 2)) ** 6 : 0.35 + 0.35 * Math.sin(frame / 20 + i);
        const size = glint ? 10 + r('z') * 16 : 3 + r('z') * 5;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', opacity: tw,
          background: glint ? 'radial-gradient(circle, #fff6d0 0%, rgba(255,215,120,0.6) 35%, rgba(255,200,80,0) 70%)' : 'rgba(255,230,180,0.6)', filter: glint ? 'none' : 'blur(1px)'}} />;
      })}
    </AbsoluteFill>
  );
};
