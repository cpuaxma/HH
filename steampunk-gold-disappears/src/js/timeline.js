// The single source of truth for timing. The page reads it for every animation beat and
// tools/dump-cues.js reads it (in Node) to write audio/cues.json, so the sound effects are
// placed on exactly the same frames as the motion they belong to.
(function (root) {
  'use strict';

  // Scene windows (seconds). Transitions are centred on each boundary, 0.5s long.
  const SCENES = [
    { id: 'hook', start: 0, end: 4 },
    { id: 'city', start: 4, end: 10 },
    { id: 'vault', start: 10, end: 17 },
    { id: 'workshop', start: 17, end: 24 },
    { id: 'jewelry', start: 24, end: 30 },
    { id: 'closing', start: 30, end: 34 },
    { id: 'outro', start: 34, end: 38 },
  ];
  const TRANSITIONS = [
    { at: 4, kind: 'iris', dur: 0.5 },
    { at: 10, kind: 'shutterH', dur: 0.5 },
    { at: 17, kind: 'gearWipe', dur: 0.56 },
    { at: 24, kind: 'shutterV', dur: 0.5 },
    { at: 30, kind: 'iris', dur: 0.5 },
    { at: 34, kind: 'gearWipe', dur: 0.56 },
  ];

  // Motion beats. Every SFX cue below is derived from these numbers.
  const B = {
    // HOOK
    hookStop: 1.5, // the golden gear jams mid-turn (CLUNK)
    hookBoom: 1.8, // after 0.3s of silence
    hookDrain: [1.56, 2.35],
    hookSteam: [0.25, 1.0],
    // CITY
    cityFlicker: [5.55, 6.35],
    cityDark: 6.35,
    cityWave: [6.35, 8.35],
    cityTicks: [4.15, 4.65, 5.15, 5.65, 6.12, 6.62, 7.17, 7.82], // ticking slows down as the core dies
    // VAULT
    vaultWheel: [10.45, 11.25],
    vaultBolts: [11.0, 11.16, 11.32, 11.48, 11.64, 11.8, 11.96, 12.12],
    vaultDoor: [12.25, 13.25],
    vaultOdo: [10.95, 12.65],
    vaultDissolve: [13.35, 15.7],
    vaultFreeze: 13.62,
    vaultAlarm: [13.9, 15.5],
    vaultGaugeTicks: [13.7, 14.0, 14.3, 14.62, 14.95, 15.3],
    // WORKSHOP
    wsPins: [18.7, 20.0],
    wsBuzz: [18.6, 20.15],
    wsScreensOff: 20.2,
    wsRelays: [20.16, 20.31, 20.52],
    wsStatic: 20.42,
    wsSatellite: [21.0, 23.0],
    // JEWELRY
    jwShineFade: [25.5, 26.8],
    jwCrumble: [26.7, 27.0, 27.3], // rings, necklaces, crown
    jwCrumbleDur: 1.5,
    jwEyeDim: [27.6, 28.6],
    jwBrass: [27.7, 29.75],
    // CLOSING
    clBeam: [30.45, 30.95],
    clSpark: 30.95,
    clSpin: [31.05, 32.7], // gears catch and accelerate
    clWarm: [31.05, 32.9],
    clSteam: 32.7,
    // OUTRO
    ouGears: [34.3, 34.46, 34.62, 34.78, 34.94, 35.1], // gear pieces snap in
    ouLock: 35.32,
    ouIris: [35.36, 35.86],
    ouWordmark: 35.75,
    ouGlint: [36.55, 37.35],
    ouHold: 36.5,
  };

  // Subtitles. Lines are in logical (reading) order; each word is one segment. A segment can
  // be {odo: 30000} for the rolling odometer, or carry gold: true to be set in polished gold.
  // Plates are at most 2 lines.
  const SUBS = [
    {
      id: 'hook', in: 1.84, out: 3.72, y: 1290, size: 74, big: true,
      lines: [
        [{ t: 'ماذا' }, { t: 'لو' }, { t: 'اختفى' }, { t: 'الذهب...', gold: true }],
        [{ t: 'غدًا' }, { t: 'صباحًا؟' }],
      ],
    },
    {
      id: 'city', in: 4.55, out: 9.6, y: 1440, size: 60,
      lines: [
        [{ t: 'ستستيقظ' }, { t: 'المدينة' }, { t: 'على' }, { t: 'خبر' }, { t: 'واحد:' }],
        [{ t: 'الذهب', gold: true }, { t: 'لم' }, { t: 'يعد' }, { t: 'موجودًا.' }],
      ],
      lineDelay: [0, 2.55], // the second line lands as the cold wave rolls over the city
    },
    {
      id: 'vault1', in: 10.5, out: 13.55, y: 1450, size: 58,
      lines: [
        [{ t: 'البنوك' }, { t: 'المركزية' }, { t: 'تحتفظ' }, { t: 'بأكثر' }, { t: 'من' }],
        [{ odo: 30000, gold: true }, { t: 'طن' }, { t: 'منه' }, { t: 'كاحتياطي.' }],
      ],
    },
    {
      id: 'vault2', in: 13.75, out: 16.6, y: 1450, size: 60,
      lines: [
        [{ t: 'وفجأة،' }, { t: 'يتزعزع' }, { t: 'أحد' }, { t: 'أقدم' }],
        [{ t: 'أسس' }, { t: 'الثقة' }, { t: 'في' }, { t: 'المال.', gold: true }],
      ],
    },
    {
      id: 'ws1', in: 17.5, out: 20.85, y: 1470, size: 60,
      lines: [
        [{ t: 'ولن' }, { t: 'يتوقف' }, { t: 'الأمر' }, { t: 'عند' }, { t: 'المال،' }],
        [{ t: 'فالذهب', gold: true }, { t: 'داخل' }, { t: 'هاتفك' }, { t: 'وحاسوبك' }],
      ],
    },
    {
      id: 'ws2', in: 21.0, out: 23.62, y: 1470, size: 62,
      lines: [[{ t: 'وحتى' }, { t: 'في' }, { t: 'الأقمار' }, { t: 'الصناعية.' }]],
    },
    {
      id: 'jewelry', in: 24.55, out: 29.6, y: 1500, size: 60,
      lines: [
        [{ t: 'وسيفقد' }, { t: 'العالم' }, { t: 'رمزًا' }, { t: 'حافظ' }],
        [{ t: 'على' }, { t: 'قيمته', gold: true }, { t: 'آلاف' }, { t: 'السنين.' }],
      ],
    },
    {
      id: 'closing', in: 31.25, out: 33.68, y: 1480, size: 66,
      lines: [
        [{ t: 'ولهذا' }, { t: 'بقي' }, { t: 'الذهب', gold: true }],
        [{ t: 'ثمينًا' }, { t: 'عبر' }, { t: 'التاريخ.' }],
      ],
    },
    {
      id: 'outro', in: 35.85, out: 99, y: 1480, size: 54,
      lines: [
        [{ t: 'انضم' }, { t: 'إلى' }, { t: 'مجتمعنا' }, { t: 'على' }, { t: 'تيليجرام،', gold: true }],
        [{ t: 'الرابط' }, { t: 'في' }, { t: 'البايو' }],
      ],
    },
  ];

  // Plate mechanics, shared with the audio cue list.
  const PLATE = { slideIn: 0.42, wordStep: 0.075, wordDur: 0.28, slideOut: 0.3 };

  // Camera impacts (px, <= 6).
  const SHAKES = [
    { t: B.hookStop, amp: 6 },
    { t: B.hookBoom, amp: 4 },
    { t: B.vaultBolts[B.vaultBolts.length - 1] + 0.13, amp: 2.5 },
    { t: B.vaultDoor[1], amp: 5 },
    { t: B.vaultFreeze, amp: 2 },
    { t: B.wsScreensOff, amp: 2 },
    { t: B.clSpin[0], amp: 3 },
    { t: B.ouLock, amp: 4 },
  ];

  // ---- SFX cue list -------------------------------------------------------------------
  function cues() {
    const c = [];
    const add = (t, type, opts = {}) => c.push(Object.assign({ t: +t.toFixed(4), type }, opts));

    // HOOK
    add(0, 'hum', { dur: B.hookStop, gain: 0.5 });
    add(0, 'gearwhir', { dur: B.hookStop, gain: 0.35, rate: 9 });
    add(B.hookSteam[0], 'hiss', { dur: 0.9, gain: 0.32 });
    add(B.hookSteam[1], 'hiss', { dur: 0.45, gain: 0.22 });
    add(B.hookStop, 'clunk', { gain: 1.0, size: 1.6 });
    add(B.hookStop, 'impact', { gain: 0.7 });
    add(B.hookBoom, 'boom', { gain: 1.0, dur: 2.2 });
    // the beat of dead air between the CLUNK and the boom: the mixer ducks everything here
    add(B.hookStop + 0.1, 'silence', { dur: B.hookBoom - B.hookStop - 0.1 });
    add(B.hookBoom + 0.02, 'drainwhoosh', { gain: 0.35, dur: 0.6 });

    // CITY
    add(4.0, 'wind', { dur: 6.0, gain: 0.55 });
    add(4.0, 'distantgears', { dur: B.cityDark - 4.0 + 0.4, gain: 0.32 });
    B.cityTicks.forEach((tt, i) => add(tt, 'tick', { gain: 0.55 - i * 0.03, pitch: 1 - i * 0.02 }));
    add(B.cityFlicker[0], 'flicker', { dur: B.cityFlicker[1] - B.cityFlicker[0], gain: 0.3 });
    add(B.cityDark, 'chime', { gain: 0.55, dur: 3.2 });
    add(B.cityWave[0] + 0.05, 'coldwave', { gain: 0.3, dur: 2.0 });

    // VAULT
    add(10.25, 'roomtone', { dur: 6.5, gain: 0.25 });
    add(B.vaultWheel[0], 'ratchet', { dur: B.vaultWheel[1] - B.vaultWheel[0], gain: 0.45, rate: 16 });
    // each bolt bottoms out 0.13s after it starts retracting (the sound's slide pre-rolls)
    B.vaultBolts.forEach((tt, i) => add(tt + 0.13, 'bolt', { gain: 0.8, pitch: 1 + (i % 3) * 0.05 - i * 0.012 }));
    add(B.vaultDoor[0], 'groan', { dur: B.vaultDoor[1] - B.vaultDoor[0] + 0.15, gain: 0.7 });
    add(B.vaultDoor[1], 'clunk', { gain: 0.8, size: 2.0 });
    add(B.vaultDoor[1], 'impact', { gain: 0.5 });
    add(B.vaultOdo[0], 'odometer', { dur: B.vaultOdo[1] - B.vaultOdo[0], gain: 0.32 });
    add(B.vaultDissolve[0], 'glitter', { dur: B.vaultDissolve[1] - B.vaultDissolve[0], gain: 0.42 });
    add(B.vaultFreeze, 'spark', { gain: 0.6 });
    add(B.vaultFreeze + 0.09, 'spark', { gain: 0.45 });
    add(B.vaultFreeze, 'powerdown', { gain: 0.3, dur: 0.7, f0: 900 });
    B.vaultGaugeTicks.forEach((tt) => add(tt, 'gaugetick', { gain: 0.4 }));
    add(B.vaultAlarm[0], 'alarm', { dur: B.vaultAlarm[1] - B.vaultAlarm[0], gain: 0.34 });

    // WORKSHOP
    add(17.25, 'roomtone', { dur: 3.0, gain: 0.2 });
    add(17.25, 'tickclock', { dur: 2.9, gain: 0.18 });
    add(B.wsBuzz[0], 'buzz', { dur: B.wsBuzz[1] - B.wsBuzz[0], gain: 0.38 });
    add(B.wsPins[0], 'glitter', { dur: B.wsPins[1] - B.wsPins[0], gain: 0.2, sparse: true });
    B.wsRelays.forEach((tt) => add(tt, 'relay', { gain: 0.6 }));
    add(B.wsScreensOff, 'powerdown', { gain: 0.5, dur: 1.1, f0: 2600 });
    add(B.wsStatic, 'static', { gain: 0.45, dur: 0.45 });
    add(B.wsSatellite[0], 'spindown', { gain: 0.38, dur: B.wsSatellite[1] - B.wsSatellite[0] });
    // 23.0 - 23.75: silence

    // JEWELRY
    add(24.25, 'roomtone', { dur: 5.5, gain: 0.18 });
    add(24.35, 'twinkle', { dur: B.jwShineFade[0] - 24.35 + 0.4, gain: 0.25 });
    add(B.jwShineFade[0], 'shimmerfade', { dur: B.jwShineFade[1] - B.jwShineFade[0] + 0.6, gain: 0.42 });
    B.jwCrumble.forEach((tt, i) => add(tt, 'crumble', { dur: B.jwCrumbleDur, gain: 0.55 + i * 0.08 }));
    add(B.jwEyeDim[0], 'powerdown', { gain: 0.22, dur: 0.9, f0: 700 });
    add(B.jwBrass[0], 'brasstone', { dur: B.jwBrass[1] - B.jwBrass[0], gain: 0.5 });

    // CLOSING
    add(30.25, 'wind', { dur: 3.75, gain: 0.35 });
    add(B.clBeam[0], 'beam', { dur: B.clBeam[1] - B.clBeam[0] + 0.1, gain: 0.3 });
    add(B.clSpark, 'spark', { gain: 0.75 });
    add(B.clSpin[0], 'clunk', { gain: 0.65, size: 1.2 });
    add(B.clSpin[0], 'gearscatch', { dur: B.clSpin[1] - B.clSpin[0] + 1.2, gain: 0.5 });
    add(B.clSpin[0] + 0.1, 'risewhoosh', { dur: B.clSpin[1] - B.clSpin[0], gain: 0.55 });
    add(B.clSteam, 'hiss', { dur: 1.1, gain: 0.5, big: true });

    // OUTRO
    B.ouGears.forEach((tt, i) => add(tt, 'gearclick', { gain: 0.6, pitch: 1 + i * 0.04 }));
    add(B.ouLock, 'lock', { gain: 0.9 });
    add(B.ouIris[0], 'iris', { gain: 0.45, dur: B.ouIris[1] - B.ouIris[0] });
    add(B.ouWordmark, 'plate', { gain: 0.4 });
    add(B.ouGlint[0] + 0.25, 'ting', { gain: 0.5 });
    add(B.ouHold, 'hiss', { dur: 1.4, gain: 0.2 });

    // Transitions
    TRANSITIONS.forEach((tr) => {
      const t0 = tr.at - tr.dur / 2;
      if (tr.kind === 'iris') add(t0, 'iris', { gain: 0.5, dur: tr.dur });
      if (tr.kind === 'shutterH' || tr.kind === 'shutterV') add(t0, 'shutter', { gain: 0.55, dur: tr.dur });
      if (tr.kind === 'gearWipe') add(t0, 'gearwipe', { gain: 0.5, dur: tr.dur });
      add(tr.at, 'clank', { gain: 0.45 });
    });

    // Subtitle plates: slide + settle clank, and a soft click per line
    SUBS.forEach((s) => {
      add(s.in, 'plate', { gain: 0.34 });
      add(s.in + PLATE.slideIn - 0.04, 'clank', { gain: 0.2, small: true });
      if (s.lineDelay) add(s.in + s.lineDelay[1], 'stamp', { gain: 0.3 });
      if (s.out < DUR) add(s.out, 'plateout', { gain: 0.22 });
    });
    return c.sort((a, b) => a.t - b.t);
  }
  const DUR = 38;

  const TL = { SCENES, TRANSITIONS, B, SUBS, PLATE, SHAKES, cues, DURATION: DUR };
  if (typeof module !== 'undefined' && module.exports) module.exports = TL;
  else root.TL = TL;
})(typeof window !== 'undefined' ? window : globalThis);
