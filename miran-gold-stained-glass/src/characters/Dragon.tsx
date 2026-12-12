import React from 'react';
import {Gp, Circ, Ell, Line, lerp, lerpP} from './kit';
import {LEAD, rng, clamp} from '../glass/palette';

type P = [number, number];
type Props = {
  t: number;
  wake: number; // 0 asleep .. 1 head up, eyes open
  wings: number; // 0 folded .. 1 spread
  jaw?: number; // 0 shut .. 1 open
  fire?: number; // 0 .. 1 flame length
  webs?: number; // cobweb opacity
  glow?: number; // eye/hoard glow
};

const cubic = (a: P, b: P, c: P, d: P, k: number): P => {
  const u = 1 - k;
  return [
    u * u * u * a[0] + 3 * u * u * k * b[0] + 3 * u * k * k * c[0] + k * k * k * d[0],
    u * u * u * a[1] + 3 * u * u * k * b[1] + 3 * u * k * k * c[1] + k * k * k * d[1],
  ];
};

// The hoard: a fixed mound of coins, bars and gems.
const R = rng(77);
const HOARD = Array.from({length: 70}, () => {
  const a = R() * Math.PI, rr = Math.sqrt(R());
  return {x: Math.cos(a) * 340 * rr, y: -Math.sin(a) * 120 * rr, k: R()};
}).sort((a, b) => a.y - b.y);

/** Golden Dragon on its hoard. Origin = centre of the hoard's base. Head faces right. */
export const Dragon: React.FC<Props> = ({t, wake, wings, jaw = 0, fire = 0, webs = 0, glow = 0}) => {
  const breathe = Math.sin(t * (wake > 0.5 ? 2.2 : 1.4));
  const swish = Math.sin(t * 2.1) * 26;
  // spine control points: asleep (curled on the hoard) -> awake (neck raised)
  const A0: P = [-410, -40 + swish], A1: P = [-340, -170], A2: P = [-180, -235], A3: P = [-20, -205];
  const B1s: P = [120, -175], B2s: P = [210, -130], B3s: P = [280, -112];
  const B1a: P = [110, -265], B2a: P = [150, -390], B3a: P = [200, -410];
  const w = wake;
  const B1 = lerpP(B1s, B1a, w), B2 = lerpP(B2s, B2a, w), B3 = lerpP(B3s, B3a, w);
  const N = 26;
  const spine: P[] = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    spine.push(k < 0.5 ? cubic(A0, A1, A2, A3, k * 2) : cubic(A3, B1, B2, B3, (k - 0.5) * 2));
  }
  const width = (k: number) => (k < 0.45 ? lerp(6, 64, Math.pow(k / 0.45, 0.8)) : lerp(64, 50, (k - 0.45) / 0.55)) * (1 + breathe * 0.04);
  const normals = spine.map((p, i) => {
    const a = spine[Math.max(0, i - 1)], b = spine[Math.min(N, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    return [-dy / L, dx / L] as P;
  });
  const side = (i: number, s: number): P => [spine[i][0] + normals[i][0] * width(i / N) * s, spine[i][1] + normals[i][1] * width(i / N) * s];

  // head pose
  const hp = spine[N];
  const headAng = lerp(12, -38, w);
  const jawA = lerp(0, 28, jaw);

  // wing bones from the shoulder
  const root: P = side(15, -0.6);
  const folded: P[] = [[-150, -280], [-110, -296], [-70, -300], [-30, -292]];
  const flap = Math.sin(t * 3) * 14 * wings;
  const spread: P[] = [[-360, -560 + flap], [-230, -640 + flap], [-90, -630 + flap], [20, -540 + flap]];
  const tips = folded.map((f, i) => lerpP([f[0] + root[0] + 60, f[1] + root[1] + 240], spread[i], wings));

  const wing = (dx: number, dy: number, sc: number, dark: boolean) => (
    <g transform={`translate(${dx} ${dy}) translate(${root[0]} ${root[1]}) scale(${sc}) translate(${-root[0]} ${-root[1]})`} opacity={dark ? 0.85 : 1}>
      {tips.slice(0, -1).map((tp, i) => {
        const n = tips[i + 1];
        const mid: P = [(tp[0] + n[0]) / 2 + (root[0] - (tp[0] + n[0]) / 2) * 0.25, (tp[1] + n[1]) / 2 + (root[1] - (tp[1] + n[1]) / 2) * 0.25];
        return <Gp key={i} g={dark ? 'violet' : i % 2 ? 'amber' : 'ruby'} d={`M ${root[0]} ${root[1]} L ${tp[0]} ${tp[1]} Q ${mid[0]} ${mid[1]} ${n[0]} ${n[1]} Z`} sw={6} />;
      })}
      {tips.map((tp, i) => <Line key={i} d={`M ${root[0]} ${root[1]} L ${tp[0]} ${tp[1]}`} w={9} />)}
    </g>
  );

  // fire: flame tongues out of the mouth, in head-local space
  const flames = fire > 0.01
    ? Array.from({length: 9}, (_, k) => {
        const spread = (k - 4) * 5.5;
        const len = (330 + 110 * Math.sin(t * 11 + k * 1.9)) * fire;
        const a = (spread * Math.PI) / 180;
        const x0 = 118, y0 = 14;
        const xe = x0 + Math.cos(a) * len, ye = y0 + Math.sin(a) * len;
        const wv = 22 + 18 * fire;
        const nx = -Math.sin(a) * wv, ny = Math.cos(a) * wv;
        return {d: `M ${x0} ${y0} Q ${(x0 + xe) / 2 + nx} ${(y0 + ye) / 2 + ny} ${xe} ${ye} Q ${(x0 + xe) / 2 - nx} ${(y0 + ye) / 2 - ny} ${x0} ${y0} Z`, k};
      })
    : [];

  return (
    <g>
      {/* back wing */}
      {wings > 0.05 && wing(70, 10, 0.78, true)}
      {/* hoard */}
      {HOARD.map((c, i) => (
        <ellipse key={i} cx={c.x} cy={c.y} rx={24} ry={15} fill="url(#g-coin)" stroke={LEAD} strokeWidth={4} />
      ))}
      <Gp g="amber" d="M -250 -30 L -170 -30 L -180 -6 L -260 -6 Z" sw={5} />
      <Gp g="amber" d="M 180 -22 L 260 -22 L 250 0 L 170 0 Z" sw={5} />
      <Gp g="ruby" d="M -90 -78 L -76 -96 L -62 -78 L -76 -64 Z" sw={4} />
      <Gp g="emerald" d="M 90 -66 L 104 -84 L 118 -66 L 104 -52 Z" sw={4} />
      {glow > 0 && <ellipse cx={0} cy={-70} rx={360} ry={130} fill="#FFE9A0" opacity={0.28 * glow} style={{mixBlendMode: 'screen'}} />}
      {/* legs */}
      {[[9, -1], [18, 1]].map(([si, dir]) => {
        const b = spine[si];
        const fx = b[0] + dir * 24, fy = Math.min(-8, b[1] + 150);
        return (
          <g key={si}>
            <Gp g="amber" d={`M ${b[0] - 30} ${b[1]} L ${b[0] + 26} ${b[1]} L ${fx + 18} ${fy} L ${fx - 22} ${fy} Z`} />
            {[-22, -6, 10].map((o) => <Gp key={o} g="pearl" d={`M ${fx + o} ${fy - 2} L ${fx + o + 6} ${fy + 14} L ${fx + o + 13} ${fy - 2} Z`} sw={3} />)}
          </g>
        );
      })}
      {/* body: segmented scales (back = gold/amber, belly = pearl) and ruby spines */}
      {spine.slice(0, -1).map((_, i) => {
        const a1 = side(i, 1), a2 = side(i + 1, 1), b1 = side(i, -1), b2 = side(i + 1, -1);
        const m1: P = spine[i], m2: P = spine[i + 1];
        return (
          <g key={i}>
            <Gp g={i % 2 ? 'gold' : 'amber'} d={`M ${b1[0]} ${b1[1]} L ${b2[0]} ${b2[1]} L ${m2[0]} ${m2[1]} L ${m1[0]} ${m1[1]} Z`} sw={5} />
            <Gp fill={i % 2 ? '#F6DC86' : '#EFC867'} d={`M ${m1[0]} ${m1[1]} L ${m2[0]} ${m2[1]} L ${a2[0]} ${a2[1]} L ${a1[0]} ${a1[1]} Z`} sw={4} />
          </g>
        );
      })}
      {spine.slice(2, -2).map((_, j) => {
        const i = j + 2;
        if (i % 2) return null;
        const b = side(i, -1), n = normals[i], s = 22 + width(i / N) * 0.25;
        const tip: P = [b[0] - n[0] * s, b[1] - n[1] * s];
        const b2 = side(i + 1, -1);
        return <Gp key={i} g="ruby" d={`M ${b[0]} ${b[1]} L ${tip[0]} ${tip[1]} L ${b2[0]} ${b2[1]} Z`} sw={4} />;
      })}
      {/* tail spade */}
      <g transform={`translate(${spine[0][0]} ${spine[0][1]}) rotate(${swish * 0.6 - 30})`}>
        <Gp g="ruby" d="M 0 0 L -30 -22 L -52 4 L -26 10 L -36 36 Z" sw={5} />
      </g>
      {/* front wing */}
      {wing(0, 0, 1, false)}
      {/* head */}
      <g transform={`translate(${hp[0]} ${hp[1]}) rotate(${headAng}) scale(1.45)`}>
        {flames.map((f) => (
          <path key={f.k} d={f.d} fill={f.k % 3 === 0 ? '#FFF6D0' : f.k % 3 === 1 ? 'url(#g-flame)' : '#F2B33A'} stroke={LEAD} strokeWidth={5} strokeLinejoin="round" opacity={0.95} />
        ))}
        <Gp g="pearl" d="M 4 -32 C -26 -84 -60 -96 -84 -88 C -56 -72 -36 -54 -14 -26 Z" />
        <Gp g="pearl" d="M 30 -36 C 20 -70 0 -86 -18 -88 C 0 -70 8 -54 14 -32 Z" />
        <g transform={`rotate(${jawA} 0 12)`}>
          <Gp g="amber" d="M -6 12 L 112 10 L 98 32 C 60 44 20 44 -6 32 Z" />
          {jaw > 0.2 && [30, 54, 78].map((x) => <Gp key={x} g="pearl" d={`M ${x} 12 L ${x + 8} 2 L ${x + 16} 12 Z`} sw={3} />)}
        </g>
        <Gp g="gold" d="M -14 -38 C 30 -54 72 -42 114 -14 L 120 8 C 80 12 40 14 -14 20 Z" />
        {jaw > 0.2 && [34, 58, 82].map((x) => <Gp key={x} g="pearl" d={`M ${x} 12 L ${x + 8} 22 L ${x + 16} 12 Z`} sw={3} />)}
        <Gp g="ruby" d="M -14 -38 L -34 -56 L -22 -20 L -44 -24 L -16 4 Z" sw={4} />
        <Circ x={104} y={-6} r={4} fill={LEAD} sw={0} />
        {w < 0.3 ? (
          <Line d="M 30 -18 Q 44 -10 58 -18" w={5} />
        ) : (
          <>
            {glow > 0 && <circle cx={44} cy={-18} r={26} fill="#FFE27A" opacity={0.35 * glow} />}
            <Ell x={44} y={-18} rx={14} ry={11 * clamp((w - 0.3) / 0.3)} g="gold" sw={4} />
            <Ell x={46} y={-18} rx={3} ry={9 * clamp((w - 0.3) / 0.3)} fill={LEAD} sw={0} />
          </>
        )}
        {/* sleepy smoke puffs */}
        {w < 0.4 && [0, 0.33, 0.66].map((k) => {
          const p = (t * 0.45 + k) % 1;
          return <circle key={k} cx={120 + p * 40} cy={-10 - p * 70} r={6 + p * 14} fill="#EADDBB" opacity={(1 - p) * 0.5 * (1 - w)} />;
        })}
      </g>
      {/* cobwebs */}
      {webs > 0 && (
        <g opacity={webs} stroke="#F3EBD8" strokeWidth={2.2} fill="none">
          {[[-160, -250, 95], [120, -205, 80], [hp[0] + 30, hp[1] - 30, 70]].map(([x, y, r], j) => (
            <g key={j}>
              {Array.from({length: 7}, (_, i) => {
                const a = (i / 7) * Math.PI * 2 + j;
                return <line key={i} x1={x} y1={y} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r} />;
              })}
              {[0.35, 0.65, 0.95].map((f) => (
                <polygon key={f} points={Array.from({length: 7}, (_, i) => {
                  const a = (i / 7) * Math.PI * 2 + j;
                  return `${x + Math.cos(a) * r * f},${y + Math.sin(a) * r * f}`;
                }).join(' ')} />
              ))}
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
