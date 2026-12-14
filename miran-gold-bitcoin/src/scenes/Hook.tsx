// Scene 1 · Hook: black screen, the gold bar and the Bitcoin coin slam in from opposite sides and collide.
// Flash, shockwave through the rain, the city's neon flickers on, then the "5000" and "17" tags and the
// huge two-tone title "الذهب الرقمي؟".
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BtcCoin} from '../components/BtcCoin';
import {City} from '../components/City';
import {Assemble, Flash, Shockwave, Sparks, circlePts, rectPts} from '../components/Fx';
import {GoldBar} from '../components/GoldBar';
import {HoloPanel} from '../components/Holo';
import {NeonText} from '../components/NeonText';
import {BEATS, C, FONT_AR, FONT_EN, SCENES} from '../theme';
import {easeIn, easeInOut, prog, punch, shake, springy, tween, wobble, noise1} from '../motion';

const [S0, S1] = SCENES.hook;
const SLAM = BEATS.slam;
const FLOOR = 1500;
export const HOOK = {
  slam: SLAM,
  tagGold: BEATS.w5000 - 0.25,
  tagBtc: BEATS.w17 - 0.3,
  tagsOut: BEATS.wWhy - 0.25,
  title1: BEATS.wDigitalGold - 0.45,
  title2: BEATS.wDigitalGold - 0.15,
  titleOut: S1 - 0.5,
};

const tagTargets = (cx: number, cy: number) => rectPts(cx - 170, cy - 95, 340, 190, 90);

export const Hook: React.FC<{t: number}> = ({t}) => {
  // Incoming: accelerate (ease-in) into the collision.
  const inK = easeIn(prog(t, 0.08, SLAM));
  const after = t - SLAM;
  // Rebound apart with a spring (overshoot + settle), then drift to the sides for the title.
  const apart = springy(after * 0.9, 1.25, 4.2);
  const toSides = easeInOut(prog(t, HOOK.tagsOut, HOOK.tagsOut + 0.9));

  const goldX = t < SLAM ? -420 + (540 - 165 + 420) * inK : 375 - 105 * apart - 40 * toSides;
  const btcX = t < SLAM ? 1500 - (1500 - 705) * inK : 705 + 105 * apart + 40 * toSides;
  const bob = Math.sin(t * 2.1) * 10;
  const objY = 1060 + (t < SLAM ? 0 : bob) + 260 * toSides;
  const objScale = 1 - 0.22 * toSides;
  const spin = t < SLAM ? -inK * 6 : -wobble(after, 0.5, 1.2, 3) + Math.sin(t * 1.4) * 0.35;
  const yaw = t < SLAM ? 0.5 + inK * 4 : 0.55 + wobble(after, 0.6, 1.3, 3) + Math.sin(t * 0.9) * 0.25;

  // Camera: slow push-in + punches, shake on the slam.
  const push = 1 + 0.07 * prog(t, S0, S1);
  const z = push + punch(t, SLAM, 0.13, 0.7) + punch(t, BEATS.w5000, 0.035) + punch(t, BEATS.w17, 0.06) + punch(t, HOOK.title1, 0.07);
  const sh = shake(t, SLAM, 34, 1);
  const cityLight = t < SLAM ? 0 : 0.35 + 0.65 * prog(t, SLAM, SLAM + 0.9);

  // Speed trails while incoming.
  const trail = t < SLAM ? inK : 0;

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) rotate(${sh.r}deg) scale(${z})`, transformOrigin: '50% 55%'}}>
        {cityLight > 0 && <City t={t} signsAt={SLAM + 0.25} floorY={FLOOR} light={cityLight} />}
        {/* pools of light under the objects on the wet floor */}
        {t > SLAM && (
          <>
            <div style={{position: 'absolute', left: goldX - 260, top: FLOOR + 10, width: 520, height: 130, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,200,61,0.45), rgba(255,200,61,0))`, opacity: cityLight}} />
            <div style={{position: 'absolute', left: btcX - 260, top: FLOOR + 10, width: 520, height: 130, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(0,240,255,0.4), rgba(255,43,214,0))`, opacity: cityLight}} />
          </>
        )}
        {trail > 0 && (
          <>
            <div style={{position: 'absolute', left: goldX - 900 * trail, top: objY - 40, width: 900 * trail, height: 80, background: `linear-gradient(90deg, rgba(255,200,61,0), ${C.gold})`, filter: 'blur(6px)', opacity: 0.8}} />
            <div style={{position: 'absolute', left: btcX, top: objY - 30, width: 900 * trail, height: 60, background: `linear-gradient(90deg, ${C.cyan}, rgba(255,43,214,0))`, filter: 'blur(6px)', opacity: 0.8}} />
          </>
        )}
        <div style={{position: 'absolute', left: goldX, top: objY, transform: `translate(-50%,-50%) scale(${objScale})`}}>
          <GoldBar id="hook-bar" size={150} yaw={yaw} pitch={0.5} sheen={(t * 0.45) % 1.6 - 0.3} glow={1 + 0.8 * Math.exp(-after * 3) * (after > 0 ? 1 : 0)} />
        </div>
        <div style={{position: 'absolute', left: btcX, top: objY, transform: `translate(-50%,-50%) scale(${objScale})`}}>
          <BtcCoin id="hook-coin" size={280} spin={spin} glow={1 + 0.8 * Math.exp(-after * 3) * (after > 0 ? 1 : 0)} />
        </div>
        <Shockwave t={t} at={SLAM} x={540} y={FLOOR + 40} color={C.cyan} dur={1.1} maxR={1400} />
        <Shockwave t={t} at={SLAM + 0.08} x={540} y={FLOOR + 40} color={C.gold} dur={1.0} maxR={1100} />
        <Sparks
          t={t}
          bursts={[
            {at: SLAM, x: 540, y: 1060, count: 70, speed: 1900, colors: [C.gold, '#fff', C.cyan, C.magenta], gravity: 1800, life: 0.9, seed: 3},
          ]}
        />

        {/* Holo tags: 5000 years / 17 years */}
        <Assemble
          t={t}
          specs={[
            {at: HOOK.tagGold - 0.35, dur: 0.45, targets: tagTargets(goldX, 700), colors: [C.gold, '#fff'], scatter: 420, seed: 2},
            {at: HOOK.tagBtc - 0.35, dur: 0.45, targets: tagTargets(btcX, 700), colors: [C.cyan, C.magenta, '#fff'], scatter: 420, seed: 5},
          ]}
        />
        <HoloPanel t={t} at={HOOK.tagGold} out={HOOK.tagsOut} x={goldX} y={700} w={340} h={190} color={C.gold} seed={11}>
          <Tag t={t} at={HOOK.tagGold} num="5000" color={C.gold} />
        </HoloPanel>
        <HoloPanel t={t} at={HOOK.tagBtc} out={HOOK.tagsOut} x={btcX} y={700} w={340} h={190} color={C.cyan} seed={12}>
          <Tag t={t} at={HOOK.tagBtc} num="17" color={C.cyan} />
        </HoloPanel>
        {/* beams from tag to object */}
        {[
          [goldX, HOOK.tagGold, C.gold],
          [btcX, HOOK.tagBtc, C.cyan],
        ].map(([x, at, col], i) => {
          const k = prog(t, (at as number) + 0.1, (at as number) + 0.4) * (1 - prog(t, HOOK.tagsOut, HOOK.tagsOut + 0.3));
          return k > 0 ? (
            <div key={i} style={{position: 'absolute', left: (x as number) - 1.5, top: 795, width: 3, height: 150 * k, background: `linear-gradient(${col}, rgba(0,0,0,0))`, boxShadow: `0 0 12px ${col}`}} />
          ) : null;
        })}
      </AbsoluteFill>

      {/* Title in screen space (stays crisp during camera moves) */}
      <NeonText t={t} text="الذهب" at={HOOK.title1} out={HOOK.titleOut} size={250} color={C.gold} color2="#ff9a1f" x={540} y={620} w={900} seed={21} />
      <NeonText t={t} text="الرقمي؟" at={HOOK.title2} out={HOOK.titleOut + 0.08} size={230} color={C.cyan} color2={C.magenta} x={540} y={900} w={980} seed={22} />

      <Flash t={t} at={SLAM} dur={0.45} />
      <Flash t={t} at={SLAM + 0.02} color={C.cyan} dur={0.25} peak={0.5} />
    </AbsoluteFill>
  );
};

const Tag: React.FC<{t: number; at: number; num: string; color: string}> = ({t, at, num, color}) => {
  // Number counts up quickly to its value (English digits).
  const target = parseInt(num, 10);
  const v = Math.round(target * tween(t, at + 0.05, 0.5, 0, 1));
  const jitter = noise1(t * 30, target) * (t - at < 0.3 ? 4 : 0);
  return (
    <>
      <div style={{fontFamily: FONT_EN, fontWeight: 900, fontSize: 96, color: '#fff', lineHeight: 1, textShadow: `0 0 8px ${color}, 0 0 24px ${color}, 0 0 50px ${color}`, transform: `translateX(${jitter}px)`}}>
        {v}
      </div>
      <div style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 52, color: '#fff', lineHeight: 1.2, textShadow: `0 0 10px ${color}, 0 0 24px ${color}`}}>سنة</div>
    </>
  );
};

export const hookTargets = {circle: circlePts};
