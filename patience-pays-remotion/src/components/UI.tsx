import React from 'react';
import {interpolate, spring} from 'remotion';
import {clamp, draw, ramp, rand} from '../anim';
import {useCopy, useLook} from '../look';
import {C, FONT_TITLE, rgbOf} from '../theme';
import {Label} from './Text';

/** Dark glass panel whose thin cyan border draws on (stroke-dashoffset), then the glass fills in. */
export const Glass: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  p: number; // 0..1 draw progress
  r?: number;
  color?: string;
  title?: string;
  tag?: string;
  bob?: number; // floating offset in px
  children?: React.ReactNode;
  style?: React.CSSProperties;
  glow?: number;
}> = ({x, y, w, h, p, r = 22, color: colorProp, title, tag, bob = 0, children, style, glow = 1}) => {
  const look = useLook();
  if (p <= 0.001) return null;
  const color = colorProp ?? look.accent;
  const fill = interpolate(p, [0.35, 1], [0, 1], clamp);
  const rgb = rgbOf(color);
  return (
    <div style={{position: 'absolute', left: x, top: y + bob, width: w, height: h, ...style}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: r,
          opacity: fill,
          background: `linear-gradient(170deg, rgba(${rgb},0.10) 0%, rgba(14,22,30,0.55) 38%, rgba(4,6,9,0.78) 100%)`,
          boxShadow: `0 0 ${36 * glow}px rgba(${rgb},${0.22 * glow}), inset 0 0 30px rgba(${rgb},0.07), inset 0 1px 0 rgba(255,255,255,0.08)`,
        }}
      />
      <svg
        width={w + 8}
        height={h + 8}
        style={{position: 'absolute', left: -4, top: -4, overflow: 'visible', filter: `drop-shadow(0 0 6px rgba(${rgb},0.9))`}}
      >
        <rect
          x={4}
          y={4}
          width={w}
          height={h}
          rx={r}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          {...draw(p)}
        />
      </svg>
      <div style={{position: 'absolute', inset: 0, opacity: fill}}>
        {title ? (
          <div style={{position: 'absolute', [look.dir === 'rtl' ? 'right' : 'left']: 22, top: 18, display: 'flex', gap: 10, alignItems: 'center'}}>
            <Label size={24} opacity={0.7}>
              {title}
            </Label>
          </div>
        ) : null}
        {tag ? (
          <div style={{position: 'absolute', [look.dir === 'rtl' ? 'left' : 'right']: 22, top: 18}}>
            <Label size={24} color={color} opacity={0.85}>
              {tag}
            </Label>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
};

/** Up/down arrow that draws on */
export const Arrow: React.FC<{dir: 'up' | 'down'; color: string; size: number; p?: number; style?: React.CSSProperties}> = ({
  dir,
  color,
  size,
  p = 1,
  style,
}) => {
  const d = dir === 'up' ? 'M20 46 L20 8 M7 21 L20 8 L33 21' : 'M20 6 L20 44 M7 31 L20 44 L33 31';
  return (
    <svg
      viewBox="0 0 40 52"
      width={size * 0.77}
      height={size}
      style={{overflow: 'visible', filter: `drop-shadow(0 0 8px rgba(${rgbOf(color)},0.8))`, ...style}}
    >
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" {...draw(p)} />
    </svg>
  );
};

/** "TRADE EXECUTED" toast */
export const Toast: React.FC<{
  age: number; // frames since it popped
  x: number;
  y: number;
  side: 'BUY' | 'SELL';
  life?: number;
  rise?: number;
  scale?: number;
}> = ({age, x, y, side, life = 34, rise = 150, scale = 1}) => {
  const {look, t} = useCopy();
  if (age < 0 || age > life) return null;
  const pop = spring({frame: age, fps: 30, config: {damping: 13, stiffness: 260, mass: 0.5}});
  const op = interpolate(age, [0, 2, life - 9, life], [0, 1, 1, 0], clamp);
  const dy = -rise * interpolate(age, [0, life], [0, 1], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 1.6)});
  const col = side === 'BUY' ? C.green : C.red;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y + dy,
        transform: `translate(-50%, -50%) scale(${(0.7 + 0.3 * pop) * scale})`,
        opacity: op,
        filter: age < 4 ? `blur(${(4 - age) * 2}px)` : undefined,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 18px 8px 14px',
        borderRadius: 14,
        border: `1.5px solid ${look.accent}`,
        background: 'rgba(6,12,18,0.82)',
        boxShadow: `0 0 18px rgba(${rgbOf(look.accent)},0.35)`,
        whiteSpace: 'nowrap',
        direction: look.dir,
      }}
    >
      <svg width={20} height={20} viewBox="0 0 20 20">
        <circle cx={10} cy={10} r={8} fill="none" stroke={col} strokeWidth={2.5} />
        <path d="M6 10.5 L9 13.5 L14.5 7" fill="none" stroke={col} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{fontFamily: look.fontUI, fontWeight: look.uiWeight, fontSize: look.lang === 'ar' ? 23 : 28, letterSpacing: `${0.08 * look.tracking}em`, color: C.white, lineHeight: 1}}>
        {t.executed}
      </span>
      <span
        style={{
          fontFamily: look.fontUI,
          fontWeight: look.uiWeight,
          fontSize: look.lang === 'ar' ? 21 : 24,
          letterSpacing: `${0.08 * look.tracking}em`,
          color: col,
          lineHeight: 1,
          textShadow: `0 0 8px rgba(${rgbOf(col)},0.7)`,
        }}
      >
        {side === 'BUY' ? t.buy : t.sell}
      </span>
    </div>
  );
};

/** BUY / SELL button. `press` is frames since the press (negative = not yet). */
export const TradeButton: React.FC<{
  side: 'BUY' | 'SELL';
  w: number;
  h: number;
  press?: number;
  dim?: boolean;
  size?: number;
  style?: React.CSSProperties;
}> = ({side, w, h, press = -99, dim = false, size = 40, style}) => {
  const {look, t} = useCopy();
  const col = side === 'BUY' ? C.green : C.red;
  const rgb = rgbOf(col);
  const down = press >= 0 && press < 5 ? interpolate(press, [0, 1.5, 5], [1, 0.9, 1], clamp) : 1;
  const flash = press >= 0 ? interpolate(press, [0, 2, 22], [1, 1, 0.25], clamp) : 0;
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: h * 0.28,
        border: `2px solid ${col}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${down})`,
        opacity: dim ? 0.45 : 1,
        background: `rgba(${rgb},${0.1 + 0.55 * flash})`,
        boxShadow: `0 0 ${10 + 40 * flash}px rgba(${rgb},${0.35 + 0.5 * flash})`,
        fontFamily: look.fontTitle,
        fontWeight: look.titleWeight,
        fontSize: size * look.titleScale,
        letterSpacing: `${0.06 * look.tracking}em`,
        color: flash > 0.5 ? '#000' : col,
        textShadow: flash > 0.5 ? undefined : `0 0 10px rgba(${rgb},0.6)`,
        ...style,
      }}
    >
      {side === 'BUY' ? t.buy : t.sell}
    </div>
  );
};

// ---------------------------------------------------------------- charts

export type Candle = {o: number; h: number; l: number; c: number};

/** Build candles from a list of closes with deterministic wicks */
export const candlesFrom = (closes: number[], seed: number, wick = 0.6, start?: number): Candle[] => {
  const out: Candle[] = [];
  let prev = start ?? closes[0];
  closes.forEach((c, i) => {
    const o = prev;
    const body = Math.abs(c - o);
    const h = Math.max(o, c) + (0.15 + rand(seed + i * 3.1) * wick) * (body * 0.5 + 0.6);
    const l = Math.min(o, c) - (0.15 + rand(seed + i * 5.7) * wick) * (body * 0.5 + 0.6);
    out.push({o, h, l, c});
    prev = c;
  });
  return out;
};

/** Candlestick chart; `reveal` = how many candles are visible (fractional grows the last one). */
export const Candles: React.FC<{
  data: Candle[];
  w: number;
  h: number;
  min: number;
  max: number;
  reveal: number;
  gap?: number;
  slots?: number; // total horizontal slots (defaults to data length)
  overrides?: Record<number, Partial<Candle>>;
}> = ({data, w, h, min, max, reveal, gap = 0.36, slots}) => {
  const n = slots ?? data.length;
  const cw = w / n;
  const y = (v: number) => h - ((v - min) / (max - min)) * h;
  return (
    <g>
      {data.map((k, i) => {
        const grow = Math.max(0, Math.min(1, reveal - i));
        if (grow <= 0) return null;
        const col = k.c >= k.o ? C.green : C.red;
        // the forming candle grows from its open towards its close
        const c = k.o + (k.c - k.o) * grow;
        const hi = Math.max(k.o, c) + (k.h - Math.max(k.o, k.c)) * grow;
        const lo = Math.min(k.o, c) - (Math.min(k.o, k.c) - k.l) * grow;
        const x = i * cw + cw / 2;
        const top = y(Math.max(k.o, c));
        const bh = Math.max(2, Math.abs(y(k.o) - y(c)));
        return (
          <g key={i} opacity={Math.min(1, grow * 3)}>
            <line x1={x} x2={x} y1={y(hi)} y2={y(lo)} stroke={col} strokeWidth={2.5} strokeLinecap="round" />
            <rect x={x - (cw * (1 - gap)) / 2} y={top} width={cw * (1 - gap)} height={bh} rx={2} fill={col} />
          </g>
        );
      })}
    </g>
  );
};

/** Checklist row with a green tick that draws on */
export const CheckRow: React.FC<{label: string; at: number; f: number; size?: number}> = ({label, at, f, size = 46}) => {
  const d = f - at;
  const p = ramp(f, at, at + 8);
  const box = ramp(f, at - 6, at);
  const glow = interpolate(d, [0, 3, 18], [0, 1, 0.35], clamp);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: interpolate(d, [-6, -2], [0.35, 1], clamp)}}>
      <svg width={size} height={size} viewBox="0 0 46 46" style={{overflow: 'visible', filter: `drop-shadow(0 0 ${4 + 10 * glow}px rgba(${rgbOf(C.green)},${0.4 + 0.5 * glow}))`}}>
        <rect x={3} y={3} width={40} height={40} rx={10} fill="none" stroke={d >= 0 ? C.green : C.white} strokeOpacity={d >= 0 ? 1 : 0.5} strokeWidth={2.5} {...draw(box)} />
        <path d="M12 24 L20 32 L35 14" fill="none" stroke={C.green} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" {...draw(p)} />
      </svg>
      <span
        style={{
          fontFamily: FONT_TITLE,
          fontSize: size * 0.92,
          letterSpacing: '0.04em',
          color: C.white,
          lineHeight: 1,
          textShadow: `0 0 12px rgba(255,255,255,${0.25 + 0.3 * glow})`,
          filter: d >= 0 && d < 6 ? `blur(${(6 - d) * 1.2}px)` : undefined,
        }}
      >
        {label}
      </span>
    </div>
  );
};
