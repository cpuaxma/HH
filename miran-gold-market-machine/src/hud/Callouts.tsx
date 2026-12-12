import {useSeconds} from '../design/time';
import {spring, useVideoConfig} from 'remotion';
import {clamp, ramp, EASE} from '../design/motion';
import {cameraAt, project} from '../machine/camera';
import {anchorAt, type AnchorId} from '../machine/layout';
import {balance, explodeAt} from '../machine/state';
import {balanceY} from '../three/Balance';
import {CALLOUTS, CHIPS, SAFE} from '../timeline';
import {pixel, PixelArrow} from './style';

/** HUD zone that never overlaps the top bar, banners or the subtitles. */
const ZONE = {top: 330, bottom: 1130};

const screenAnchor = (id: AnchorId, t: number) => {
  const by = balanceY(balance(t).up);
  return project(anchorAt(id, explodeAt(t), by), cameraAt(t));
};

const FS = 20;

/** Thin leader lines from 3D parts to small English label tags. */
export const Callouts: React.FC = () => {
  const t = useSeconds();
  const {fps} = useVideoConfig();
  const active = CALLOUTS.filter((c) => t >= c.t0 && t < c.t1 + 0.3);
  if (active.length === 0) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      {active.map((c) => {
        const a = screenAnchor(c.anchor, t);
        const draw = ramp(t, c.t0, c.t0 + 0.32, EASE.out);
        const pop = spring({frame: (t - c.t0 - 0.18) * fps, fps, config: {damping: 12, stiffness: 200}});
        const out = ramp(t, c.t1 - 0.05, c.t1 + 0.25);
        const w = c.label.length * FS + 34;
        const h = FS + 26;
        const dir = c.side === 'left' ? -1 : 1;
        let lx = a.x + dir * 150;
        let ly = a.y + (c.dy ?? -140);
        lx = c.side === 'left' ? clamp(lx, SAFE.left + w, SAFE.right - 20) : clamp(lx, SAFE.left + 20, SAFE.right - w);
        ly = clamp(ly, ZONE.top + h / 2, ZONE.bottom - h / 2);
        const ax = clamp(a.x, SAFE.left, SAFE.right);
        const ay = clamp(a.y, ZONE.top, ZONE.bottom + 120);
        const ex = lx;
        const elbowX = ax + (ex - ax) * 0.35;
        const path = `M ${ax} ${ay} L ${elbowX} ${ly} L ${ex} ${ly}`;
        const len = Math.hypot(elbowX - ax, ly - ay) + Math.abs(ex - elbowX);
        const boxX = c.side === 'left' ? lx - w : lx;
        const ring = 10 + 14 * ((t * 1.4) % 1);
        return (
          <g key={c.label} opacity={1 - out}>
            <path d={path} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={6} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
            <path d={path} fill="none" stroke={c.accent} strokeWidth={3} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
            <circle cx={ax} cy={ay} r={7 * draw} fill="#fff" stroke={c.accent} strokeWidth={3} />
            <circle cx={ax} cy={ay} r={ring} fill="none" stroke={c.accent} strokeWidth={2} opacity={(1 - ((t * 1.4) % 1)) * draw} />
            <g transform={`translate(${boxX + (c.side === 'left' ? w : 0)} ${ly}) scale(${pop}) translate(${c.side === 'left' ? -w : 0} ${-h / 2})`}>
              <rect x={5} y={5} width={w} height={h} fill="rgba(0,0,0,0.55)" />
              <rect x={0} y={0} width={w} height={h} fill="#0d1330" stroke={c.accent} strokeWidth={3} />
              <rect x={0} y={0} width={8} height={h} fill={c.accent} />
              <foreignObject x={0} y={0} width={w} height={h}>
                <div style={{...pixel(FS, '#fff'), height: h, display: 'flex', alignItems: 'center', paddingLeft: 21, paddingTop: 3}}>{c.label}</div>
              </foreignObject>
            </g>
          </g>
        );
      })}
    </svg>
  );
};

/** Small stat chips ("+1 STEP", arrows) that pop beside parts when something changes. */
export const StatChips: React.FC = () => {
  const t = useSeconds();
  const {fps} = useVideoConfig();
  const active = CHIPS.filter((c) => t >= c.t0 && t < c.t1 + 0.25);
  return (
    <>
      {active.map((c, i) => {
        const a = screenAnchor(c.anchor, t);
        const pop = spring({frame: (t - c.t0) * fps, fps, config: {damping: 9, stiffness: 220, mass: 0.7}});
        const out = ramp(t, c.t1 - 0.05, c.t1 + 0.25);
        const rise = (t - c.t0) * 14;
        const w = c.text.length * 18 + (c.dir ? 50 : 26);
        const x = clamp(a.x + (c.dx ?? 40), SAFE.left, SAFE.right - w);
        const y = clamp(a.y + (c.dy ?? -100) - rise, ZONE.top, ZONE.bottom - 50);
        return (
          <div
            key={`${c.text}-${c.t0}-${i}`}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: `scale(${pop})`,
              transformOrigin: 'left center',
              opacity: 1 - out,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 13px 9px',
              background: 'rgba(10,14,36,0.86)',
              border: `3px solid ${c.color}`,
              boxShadow: `5px 5px 0 rgba(0,0,0,0.55), 0 0 18px ${c.color}66`,
            }}
          >
            {c.dir ? <PixelArrow dir={c.dir} size={18} color={c.dir === 'up' ? '#5CFF9D' : '#FF5A5A'} /> : null}
            <div style={pixel(18, '#fff')}>{c.text}</div>
          </div>
        );
      })}
    </>
  );
};
