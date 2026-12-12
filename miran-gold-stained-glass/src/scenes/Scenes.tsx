import React from 'react';
import {GlassDefs, GlassWindow, Mood, SW, SH} from '../glass/Window';
import {clamp, prog, easeIn, easeOut, backOut} from '../glass/palette';
import {Place} from '../characters/kit';
import {Knight} from '../characters/Knight';
import {Jester} from '../characters/Jester';
import {Merchant} from '../characters/Merchant';
import {Dragon} from '../characters/Dragon';
import {MoneyBag, Coin, CoinStack, Cash, GoldBar, Scale, TeaCup, Scroll, Rain} from '../characters/props';
import {TL, SCROLL_PATH} from '../data';

type SP = {t: number; T: number; dur: number};
const E = TL.events;

/** One window: the glass panes (back layer) and the figures (mid layer), each with its own parallax. */
const Stage: React.FC<SP & {
  seed: number; mood: Mood; litOrigin?: [number, number]; dim?: number; sweep?: number;
  relight?: {mood: Mood; at: number; origin: [number, number]; dur: number}; children?: React.ReactNode;
}> = ({t, T, dur, seed, mood, litOrigin, dim, sweep, relight, children}) => {
  const k = clamp(t / dur);
  const px = Math.sin(T * 0.55) * 12, py = Math.cos(T * 0.43) * 7;
  const back = `translate(${SW / 2 + px * 0.35} ${SH / 2 + py * 0.35}) scale(${1.05 + k * 0.02}) translate(${-SW / 2} ${-SH / 2})`;
  const mid = `translate(${SW / 2 + px} ${SH / 2 + py}) scale(${1 + k * 0.045}) translate(${-SW / 2} ${-SH * 0.62})`;
  const charLit = 0.25 + 0.75 * prog(t, 0.2, 0.65);
  return (
    <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{position: 'absolute', inset: 0}}>
      <GlassDefs />
      <g clipPath="url(#window-clip)">
        <g transform={back}>
          <GlassWindow seed={seed} mood={mood} t={t} T={T} litOrigin={litOrigin} dim={dim} sweep={sweep} relight={relight} />
        </g>
        <g transform={mid} opacity={charLit}>
          <g transform={`translate(0 ${SH * 0.12})`}>{children}</g>
        </g>
      </g>
    </svg>
  );
};

// 1. HOOK: Sir Ounce holds the $1,000 bag, the Jester shrugs.
const S1: React.FC<SP> = (p) => (
  <Stage {...p} seed={11} mood="dawn" litOrigin={[0.5, 0.3]}>
    <Place x={330} y={960} s={1.05}>
      <Knight t={p.t} pose="hold" hand={(x, y) => <MoneyBag x={x} y={y + 6} s={0.95} swing={Math.sin(p.t * 2.4) * 6} />} />
    </Place>
    <Place x={700} y={960} s={1.05}>
      <Jester t={p.t} mood="shrug" />
    </Place>
  </Stage>
);

// 2. The golden scale: the $1,000 bag balances 27 coins (ounces).
const S2: React.FC<SP> = (p) => {
  const {t} = p;
  const landAt = (i: number) => 0.85 + i * 0.06;
  const landed = Array.from({length: 27}, (_, i) => t >= landAt(i)).filter(Boolean).length;
  const fill = landed / 27;
  const settle = t > 2.45 ? Math.sin((t - 2.45) * 9) * 4 * Math.exp(-(t - 2.45) * 2.5) : 0;
  const tilt = -14 * (1 - fill) + settle;
  const coins = (
    <g>
      {Array.from({length: 27}, (_, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        const x = (col - 1) * 46, yLand = -14 - row * 9;
        const fall = clamp((t - (landAt(i) - 0.16)) / 0.16);
        if (fall <= 0) return null;
        return <Coin key={i} x={x} y={yLand - (1 - easeIn(fall)) * 160} r={22} />;
      })}
    </g>
  );
  return (
    <Stage {...p} seed={22} mood="balance" litOrigin={[0.5, 0.32]}>
      <Scale x={490} y={600} tilt={tilt} left={<MoneyBag x={0} y={-118} s={0.85} />} right={coins} />
      <Place x={170} y={960} s={0.86}>
        <Knight t={t} pose="rest" />
      </Place>
      <Place x={845} y={960} s={0.86}>
        <Merchant t={t} mood="sly" pose="reach" />
      </Place>
    </Stage>
  );
};

// 3. 1980: the Merchant sells everything and grins; Sir Ounce holds on.
const S3: React.FC<SP> = (p) => {
  const {t} = p;
  return (
    <Stage {...p} seed={33} mood="market" litOrigin={[0.5, 0.3]}>
      <Place x={95} y={960} s={0.8}>
        <CoinStack x={-30} y={0} n={9} />
        <CoinStack x={22} y={4} n={9} />
        <CoinStack x={-4} y={-90} n={9} />
      </Place>
      <Place x={265} y={960} s={0.95}>
        <Knight t={t} pose="guard" />
      </Place>
      {/* the merchant's gold leaving him */}
      {Array.from({length: 7}, (_, i) => {
        const k = clamp((t - 0.35 - i * 0.12) / 0.9);
        if (k <= 0 || k >= 1) return null;
        const x = 700 + easeOut(k) * 420, y = 930 - Math.sin(k * Math.PI) * 160 - i * 8;
        return i % 3 === 0 ? <GoldBar key={i} x={x} y={y} s={0.8} /> : <Coin key={i} x={x} y={y} r={22} />;
      })}
      <Place x={640} y={960} s={0.98}>
        <Merchant t={t} mood="grin" pose="sell" hand={(x, y) => <Cash x={x + 6} y={y - 18} s={1.05 * backOut(prog(t, 1.4, 2.0, (v) => v))} />} />
      </Place>
    </Stage>
  );
};

// 4. 2000: glass cracks, the dragon sleeps under cobwebs, the Jester shivers in rain, the Merchant mocks.
const S4: React.FC<SP> = (p) => {
  const {t} = p;
  return (
    <Stage {...p} seed={44} mood="storm" dim={0.2} sweep={0.45} litOrigin={[0.5, 0.2]}>
      <g opacity={0.9}>
        <Place x={490} y={655} s={0.62}>
          <Dragon t={t} wake={0} wings={0} webs={0.9} />
        </Place>
      </g>
      <Place x={185} y={960} s={0.82}>
        <Knight t={t} pose="rest" />
      </Place>
      <Place x={505} y={960} s={0.8}>
        <Jester t={t} mood="shiver" />
      </Place>
      <Place x={810} y={960} s={0.82}>
        <Merchant t={t} mood="mock" pose="point" />
      </Place>
      <g transform={`translate(0 ${-SH * 0.12})`}>
        <Rain t={t} w={SW} h={SH * 1.6} op={prog(t, 0.6, 1.2)} />
      </g>
    </Stage>
  );
};

// 5. 2010/2020: the dragon wakes, the glass blazes gold.
const S5: React.FC<SP> = (p) => {
  const {t} = p;
  const s = TL.scenes[4][0];
  const wake = prog(t, E.wake - s, E.wake - s + 1.1);
  return (
    <Stage {...p} seed={55} mood="storm" relight={{mood: 'blaze', at: 0.15, origin: [0.5, 0.62], dur: 1.1}} sweep={1.3} litOrigin={[0.5, 0.62]}>
      <Place x={490} y={960} s={0.93}>
        <Dragon t={t} wake={wake} wings={prog(t, E.wings - s, E.wings - s + 0.9)} webs={0.9 * (1 - prog(t, 0.2, 0.9))} glow={wake} jaw={0} />
      </Place>
      <Place x={120} y={960} s={0.7}>
        <Knight t={t} pose="rest" />
      </Place>
      <Place x={870} y={960} s={0.7}>
        <Jester t={t} mood={t < 1.0 ? 'shock' : 'wow'} />
      </Place>
    </Stage>
  );
};

// 6. 2025: golden fire, the Jester faints, the Merchant weeps.
const S6: React.FC<SP> = (p) => {
  const {t} = p;
  const s = TL.scenes[5][0];
  const jaw = prog(t, E.roar - s, E.roar - s + 0.25) * (1 - prog(t, E.fireEnd - s, E.fireEnd - s + 0.4));
  const fire = prog(t, E.fireStart - s, E.fireStart - s + 0.4) * (1 - prog(t, E.fireEnd - s - 0.3, E.fireEnd - s + 0.2));
  const fall = prog(t, E.faint - s, E.faint - s + 0.4, easeIn);
  return (
    <Stage {...p} seed={66} mood="fire" sweep={1.4} litOrigin={[0.6, 0.3]}>
      <Place x={455} y={960} s={0.92}>
        <Dragon t={t} wake={1} wings={1} jaw={jaw} fire={fire} glow={1} />
      </Place>
      <Place x={345} y={935} s={0.74} rot={-84 * fall}>
        <Jester t={t} mood={fall > 0.2 ? 'faint' : 'shock'} />
      </Place>
      <Place x={850} y={960} s={0.76}>
        <Merchant t={t} mood={t < E.weep - s ? 'jealous' : 'weep'} pose={t < E.weep - s ? 'rest' : 'wipe'} />
      </Place>
    </Stage>
  );
};

// 7. Today: Sir Ounce sips tea; the scroll shows the small 2026 dip.
const S7: React.FC<SP> = (p) => {
  const {t} = p;
  const s = TL.scenes[6][0];
  const bump = (a: number) => Math.sin(clamp((t - a) / 1.0) * Math.PI);
  const sip = Math.max(bump(E.sip1 - s), bump(E.sip2 - s));
  return (
    <Stage {...p} seed={77} mood="calm" litOrigin={[0.78, 0.22]}>
      <Scroll x={660} y={500} w={440} h={300} open={prog(t, 0.3, 1.0)} draw={prog(t, 0.7, 1.4)} dip={prog(t, E.dip - s, E.dip - s + 0.6)} path={SCROLL_PATH} />
      <Place x={290} y={960} s={1.02}>
        <Knight t={t} pose="tea" sip={sip} hand={(x, y) => <TeaCup x={x} y={y - 8} t={t} />} />
      </Place>
      <Place x={850} y={960} s={0.62}>
        <Jester t={t} mood="grin" />
      </Place>
    </Stage>
  );
};

// 8. End card: the glass pane behind the logo (the logo itself and the doors are HTML layers in Video.tsx).
const S8: React.FC<SP> = (p) => <Stage {...p} seed={88} mood="reveal" sweep={1.2} litOrigin={[0.5, 0.45]} />;

export const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8];
export const SCENE_MOODS: Mood[] = ['dawn', 'balance', 'market', 'storm', 'blaze', 'fire', 'calm', 'reveal'];
