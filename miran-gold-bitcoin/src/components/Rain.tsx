// Rain streaks (canvas) that fall continuously, plus splash ripples on a wet floor line.
import React, {useLayoutEffect, useRef} from 'react';
import {VIDEO} from '../theme';
import {hash} from '../motion';

const W = VIDEO.width;
const H = VIDEO.height;

type Drop = {x: number; speed: number; len: number; phase: number; w: number; a: number; tint: number; z: number};
const DROPS: Drop[] = Array.from({length: 260}, (_, i) => {
  const z = hash(i * 3.3 + 1); // depth 0 far .. 1 near
  return {
    x: hash(i * 7.1) * (W + 300) - 150,
    speed: 1700 + z * 2300,
    len: 40 + z * 150,
    phase: hash(i * 1.9 + 4) * (H + 400),
    w: 0.8 + z * 2.6,
    a: 0.12 + z * 0.33,
    tint: hash(i * 5.7 + 2),
    z,
  };
});

const SLANT = 0.13; // horizontal drift per unit fall

export const Rain: React.FC<{t: number; intensity: number; floorY?: number; splashes?: boolean}> = ({
  t,
  intensity,
  floorY = 1580,
  splashes = true,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    if (intensity <= 0.001) return;
    ctx.lineCap = 'round';
    const n = Math.floor(DROPS.length * Math.min(1, intensity));
    for (let i = 0; i < n; i++) {
      const d = DROPS[i];
      const span = H + d.len + 200;
      const y = ((d.phase + t * d.speed) % span) - d.len - 100;
      const x = d.x + y * SLANT;
      const col = d.tint > 0.9 ? '0,240,255' : d.tint > 0.82 ? '255,43,214' : d.tint > 0.78 ? '255,200,61' : '190,215,255';
      const g = ctx.createLinearGradient(x, y, x + d.len * SLANT, y + d.len);
      g.addColorStop(0, `rgba(${col},0)`);
      g.addColorStop(1, `rgba(${col},${d.a * intensity})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = d.w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + d.len * SLANT, y + d.len);
      ctx.stroke();
    }
    if (splashes) {
      // Splash ripples on the wet floor: expanding flat ellipses.
      for (let i = 0; i < 46 * intensity; i++) {
        const period = 0.55 + hash(i * 2.7) * 0.6;
        const local = (t + hash(i * 8.1) * period) % period;
        const cycle = Math.floor((t + hash(i * 8.1) * period) / period);
        const sx = hash(i * 4.4 + cycle * 1.3) * W;
        const sy = floorY + hash(i * 6.2 + cycle * 2.1) * (H - floorY);
        const k = local / period;
        const depth = (sy - floorY) / (H - floorY);
        const r = (6 + 34 * k) * (0.5 + depth);
        ctx.strokeStyle = `rgba(170,220,255,${(1 - k) * 0.35 * intensity})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }, [t, intensity, floorY, splashes]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}} />;
};
