import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {camera, camTransform} from './camera';
import {BehindWord} from './components/BehindWord';
import {BoxBrackets} from './components/BoxBrackets';
import {Cannula} from './components/Cannula';
import {Captions} from './components/Captions';
import {LiftVector, Marker, Photo} from './components/Photo';
import {PlateBG, PlateFG} from './components/Plate';
import {TrackedLabel} from './components/TrackedLabel';
import {ZoneChip} from './components/ZoneChip';
import {Recap} from './scenes/Recap';
import {VolumeBroll} from './scenes/VolumeBroll';
import {Sound} from './Sound';
import {BEAT as B} from './timeline';
import {C, clamp} from './theme';

/**
 * Layer stack, back to front:
 *   plate (graded footage) -> BEHIND layer (keywords, photos, diagrams) -> speaker cut-out
 *   -> FRONT layer (labels, chips, captions) -> full-screen B-roll -> recap card.
 */
const BROLL_COVER: [number, number] = [B.brollIn + 12, B.brollOut - 4];

const Behind: React.FC = () => (
  <>
    {/* HOOK */}
    <BehindWord text="LIFT" from={0} to={44} top={70} size={430} />
    <Photo src="photos/syringes.jpg" from={B.hookSyringe} to={52} x={905} y={360} w={330} rot={7} dx={80} dy={460} drot={10} tag="Filler" />
    {/* THREE ZONES */}
    <BehindWord text="3" from={B.three} to={100} top={150} size={820} x={840} />
    <Photo src="photos/head-map.webp" kind="cutout" from={B.map} to={102} x={190} y={320} w={440} rot={-3} dx={-260} dy={20} drot={-8}>
      <Marker x={35} y={26} at={B.mapDots[0]} n="1" />
      <Marker x={25} y={41} at={B.mapDots[1]} n="2" />
      <Marker x={33} y={58} at={B.mapDots[2]} n="3" />
    </Photo>
    {/* 01 TEMPLE */}
    <BehindWord text="TEMPLE" from={B.temple} to={222} top={150} size={270} />
    <Photo src="photos/temporal-fossa.jpg" from={B.temple - 2} to={222} x={205} y={540} w={400} rot={-6} dx={-280} dy={40} drot={-10} tag="Temporal fossa">
      <LiftVector x={50} y0={78} y1={12} at={B.liftUpper} />
    </Photo>
    {/* 02 CHEEKBONE */}
    <BehindWord text="CHEEKBONE" from={B.cheek} to={345} top={175} size={182} />
    <Photo src="photos/zygomatic.jpg" from={B.cheek} to={345} x={900} y={470} w={330} rot={6} dx={260} dy={60} drot={10} tag="Zygoma">
      <LiftVector x={64} y0={78} y1={30} at={B.liftMid} />
    </Photo>
    <Photo src="photos/nasolabial.jpg" from={B.smile - 2} to={384} x={200} y={600} w={410} rot={-5} dx={-280} dy={40} drot={-8} tag="Smile lines" />
    {/* 03 THE BOX */}
    <BehindWord text="03" from={B.zone3} to={452} top={360} size={430} x={940} />
    {/* VOLUME + CANNULA */}
    <BehindWord text="VOLUME" from={B.volume} to={598} top={150} size={250} />
    <Cannula from={B.cannula} to={606} x={830} y={540} />
    {/* LOWER FACE + JOWLS */}
    <BehindWord text="LIFT" from={B.liftLower} to={648} top={70} size={430} />
    <Photo src="photos/ageing-vectors.jpg" from={B.lowerFace} to={666} x={190} y={470} w={330} rot={-5} dx={-260} dy={30} drot={-8} tag="Lower face">
      <LiftVector x={66} y0={74} y1={44} at={B.lowerFace + 8} />
    </Photo>
    <BehindWord text="JOWLS" from={B.jowls} to={668} top={140} size={310} />
  </>
);

const Front: React.FC = () => (
  <>
    <ZoneChip from={B.zone1} to={224} n="01" ar="الصدغ" en="TEMPLE AREA" third={0} />
    <ZoneChip from={B.zone2} to={370} n="02" ar="عضمة الخد" en="CHEEKBONE" third={1} />
    <ZoneChip from={B.zone3} to={B.brollIn + 6} n="03" ar="البوكس" en="THE BOX" third={2} />
    <ZoneChip from={B.brollOut + 4} to={664} n="03" ar="البوكس" en="THE BOX" third={2} />
    <TrackedLabel from={B.cheek + 8} to={345} lm="cheek" off={[-28, 0]} labelX={150} labelDy={250} ar="عضمة الخد" en="CHEEKBONE" />
    <BoxBrackets from={B.box + 2} to={B.brollIn + 2} />
    <TrackedLabel from={B.jowls} to={666} lm="jowl" off={[-12, 14]} labelX={150} labelDy={230} ar="الجولز" en="JOWLS" />
  </>
);

export const Reel: React.FC = () => {
  const frame = useCurrentFrame();
  const covered = frame >= BROLL_COVER[0] && frame <= BROLL_COVER[1];
  const recapBlur = interpolate(frame, [B.recap, B.recap + 10], [0, 14], clamp);
  return (
    <AbsoluteFill style={{background: C.ink}}>
      {!covered && (
        <>
          <PlateBG blur={recapBlur} />
          {frame < B.recap + 2 && (
            <>
              <AbsoluteFill style={camTransform(camera(frame), 0.45)}>
                <Behind />
              </AbsoluteFill>
              <PlateFG />
            </>
          )}
          {/* legibility scrims + soft vignette */}
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(28,8,14,0.16) 0%, rgba(28,8,14,0) 18%, rgba(28,8,14,0) 56%, rgba(28,8,14,0.5) 84%, rgba(28,8,14,0.62) 100%)'}} />
          <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 60%, rgba(20,6,10,0.28) 100%)'}} />
          {frame < B.recap && <Front />}
        </>
      )}
      <VolumeBroll from={B.brollIn} to={B.brollOut} />
      {frame < B.recap + 4 && <Captions />}
      <Recap from={B.recap} />
      <Sound />
    </AbsoluteFill>
  );
};
