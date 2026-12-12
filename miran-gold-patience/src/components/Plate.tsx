import {AbsoluteFill, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';
import P from '../plates.json';
import {CHARCOAL} from '../theme';
import {FPS} from '../time';

type PlateCfg = {file: string | null; trim: number; rate: number};

// Look of each placeholder: where the gold hero light sits, the era's grade, and the shot note.
const LOOK: Record<number, {light: [number, number]; tint: string; grade: string; note: string}> = {
  1: {light: [50, 46], tint: '#d4af37', grade: 'none', note: 'Macro: coin spins, falls flat, rack focus to the Investor'},
  2: {light: [58, 52], tint: '#e0a64a', grade: 'sepia(0.45) saturate(1.1)', note: '1971: hands count bills, small gold bar slides in'},
  3: {light: [40, 38], tint: '#e9b85a', grade: 'saturate(1.15)', note: '1980 floor chaos. Trader sells and grins; Investor still'},
  4: {light: [64, 30], tint: '#7d93a8', grade: 'saturate(0.35) hue-rotate(-8deg)', note: '2000: rain on glass, dusty vault, red CRT; Trader smirks'},
  5: {light: [50, 58], tint: '#f0c45a', grade: 'saturate(1.1)', note: '2010-2020: screens turn green, vault door opens on gold'},
  6: {light: [36, 44], tint: '#d4af37', grade: 'saturate(0.9)', note: '2025 night office: phones flash green, Trader stunned'},
  7: {light: [70, 40], tint: '#f2d08a', grade: 'saturate(0.95)', note: 'Today: morning, Investor sips coffee, small dip behind'},
  8: {light: [50, 52], tint: '#d4af37', grade: 'none', note: 'Slow push-in on a gold bar in darkness, final thud'},
};

export const Plate: React.FC<{shot: number; length: number}> = ({shot, length}) => {
  const frame = useCurrentFrame();
  const cfg = (P as unknown as Record<string, PlateCfg>)[String(shot)];
  const look = LOOK[shot];
  if (cfg?.file) {
    return (
      <AbsoluteFill style={{backgroundColor: CHARCOAL}}>
        <OffthreadVideo
          src={staticFile(cfg.file)}
          startFrom={Math.round(cfg.trim * FPS)}
          playbackRate={cfg.rate}
          muted
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
        />
      </AbsoluteFill>
    );
  }
  // Placeholder: a slow push-in on a pool of gold light, in the era's grade. Not final footage.
  const t = frame / length;
  const scale = interpolate(t, [0, 1], [1.0, 1.08]);
  const [lx, ly] = look.light;
  const flicker = shot === 4 ? 0.85 + 0.15 * Math.sin(frame * 1.7) * Math.sin(frame * 0.37) : 1;
  return (
    <AbsoluteFill style={{backgroundColor: CHARCOAL, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${scale})`, filter: look.grade}}>
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse 46% 30% at ${lx}% ${ly}%, ${look.tint}cc 0%, ${look.tint}33 38%, transparent 70%),
              radial-gradient(ellipse 90% 60% at 50% 110%, #2a2318 0%, transparent 70%),
              linear-gradient(180deg, #101012 0%, #070708 100%)`,
            opacity: flicker,
          }}
        />
        {/* anamorphic streak */}
        <div
          style={{
            position: 'absolute', left: 0, right: 0, top: `${ly}%`, height: 3,
            background: `linear-gradient(90deg, transparent, ${look.tint}88 30%, #fff6 50%, ${look.tint}88 70%, transparent)`,
            filter: 'blur(2px)', opacity: 0.7,
          }}
        />
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute', left: 60, right: 60, bottom: 130, textAlign: 'center',
          fontFamily: 'monospace', fontSize: 26, color: '#ffffff55', letterSpacing: 1,
        }}
      >
        PLACEHOLDER PLATE {String(shot).padStart(2, '0')} · {look.note}
      </div>
    </AbsoluteFill>
  );
};
