// =====================================================================
//  HOT PEPPER MEDIA - "ARE YOU INVISIBLE?"  -  MASTER CONFIG
//  Edit text, subtitles, timings, colors and contact info here.
//  This file is shared by the browser (index.html) and the Node render
//  script (render/render.mjs writes final.srt straight from it).
// =====================================================================

export const CONFIG = {
  title: 'Are You Invisible?',

  brand: {
    name: 'Hot Pepper Media',
    wordmarkTop: 'hot pepper',      // logo wordmark, line 1 (lowercase like the brand logo)
    wordmarkBottom: 'MEDIA',        // logo wordmark, line 2
    tagline: 'Marketing with a kick.',
    cta: "Stop being invisible. Let's talk.",
    email: 'hotpeppermedia@outlook.com', // the ONLY contact shown. No phone number anywhere.
    services: ['Brand Strategy', 'Social Media', 'Paid Ads'],
    showServicesLine: true,
  },

  video: { width: 1080, height: 1920, fps: 30, duration: 30 },

  // Render quality presets. "final" is used by the render script.
  quality: {
    final:   { scale: 1.0,  motionBlurSamples: 6, shutter: 0.5, msaa: 4, shadowMap: 2048, aoSamples: 16, aoScale: 0.5, dofSamples: 56, bloomScale: 0.5, reflectionScale: 0.5 },
    high:    { scale: 0.75, motionBlurSamples: 2, shutter: 0.5, msaa: 4, shadowMap: 2048, aoSamples: 12, aoScale: 0.5, dofSamples: 40, bloomScale: 0.5, reflectionScale: 0.35 },
    preview: { scale: 0.5,  motionBlurSamples: 1, shutter: 0.5, msaa: 0, shadowMap: 1024, aoSamples: 8,  aoScale: 0.5, dofSamples: 24, bloomScale: 0.5, reflectionScale: 0.25 },
    draft:   { scale: 0.4,  motionBlurSamples: 1, shutter: 0.5, msaa: 0, shadowMap: 1024, aoSamples: 6,  aoScale: 0.5, dofSamples: 16, bloomScale: 0.5, reflectionScale: 0.25 },
  },

  colors: {
    sal: '#FFF1DC',        // warm white
    pepper: '#FFB2A4',     // red-tinted (light enough to read over Pepper himself)
    crowd: '#FFE03A',      // yellow
    caption: '#E6ECF2',    // non-speech captions, e.g. (cricket chirping)
    title: '#FFFFFF',
    outline: '#0A0A0E',
    brandRed: '#D63A1E',
    brandRedDeep: '#9E1208',
    brandCream: '#FFF8EC',
    neon: '#FF3B2F',
    spotlight: '#FF2A12',
    coldFog: '#9AA4AE',
    warmFog: '#E9905A',
  },

  // Burned-in subtitle style (all sizes in output pixels at 1080x1920)
  subtitleStyle: {
    fontFamily: 'HPM Inter, Inter, "Helvetica Neue", Arial, sans-serif',
    fontWeight: 800,
    fontSize: 66,
    lineHeight: 1.16,
    outline: 3,              // px dark outline
    shadowBlur: 18,          // soft drop shadow
    shadowOffsetY: 5,
    safeMargin: 80,          // keeps text inside 80px of every edge
    blockBottom: 1560,       // bottom of the subtitle block (bottom third of 1920, above platform UI)
    maxLines: 2,
    minDuration: 1.0,        // seconds; checked by `npm run check`
    titleFontSize: 118,      // hook title
    titleBlockBottom: 640,   // hook title sits in the upper third
  },

  // Speech/caption cues. speaker: 'sal' | 'pepper' | 'crowd' | 'caption' | 'title'
  // Text may contain \n for a manual line break (max 2 lines).
  subtitles: [
    { start: 0.42, end: 2.90, speaker: 'title',   text: 'Are you invisible?', ghostWord: 'invisible' },
    { start: 3.05, end: 4.95, speaker: 'sal',     text: "Good morning!\nWe're open!" },
    { start: 5.40, end: 6.95, speaker: 'sal',     text: '...Did that just happen?' },
    { start: 7.05, end: 8.95, speaker: 'caption', text: '(cricket chirping)' },
    { start: 9.05, end: 10.20, speaker: 'sal',    text: 'Negative one?!' },
    { start: 10.25, end: 11.30, speaker: 'sal',   text: 'HELP!!!' },
    { start: 11.95, end: 13.20, speaker: 'pepper', text: 'Relax.\nWe got the heat.' },
    { start: 13.25, end: 14.35, speaker: 'pepper', text: 'Watch this.' },
    { start: 17.15, end: 18.70, speaker: 'crowd', text: 'Take my money!' },
    { start: 19.20, end: 20.25, speaker: 'pepper', text: 'Strategy.' },
    { start: 20.30, end: 21.35, speaker: 'pepper', text: 'Social.' },
    { start: 21.40, end: 22.45, speaker: 'pepper', text: 'Ads.' },
    { start: 22.50, end: 23.50, speaker: 'pepper', text: 'Done.' },
    { start: 23.60, end: 26.60, speaker: 'sal',   text: 'From ghost to\nhottest spot in town.' },
  ],

  // Write speaker colors into final.srt as <font color> tags (some platforms show raw tags; off by default)
  srtColorTags: false,

  // Story beats (seconds). Animation, camera, SFX and FX all key off these.
  beats: {
    scratch: 0.05,
    slam: 0.42,
    whip1: 2.92,          // whip pan to street
    salHello: 3.10,
    passThrough: 5.30,    // pedestrian walks through Sal
    ghostEnd: 6.70,
    whip2: 7.00,          // whip to tumbleweed shot
    tumbleweed: 7.02,
    pigeonLand: 7.55,
    pigeonPfft: 8.30,
    pigeonFly: 8.58,
    counterCut: 9.02,     // impact cut to counter
    counterGlitch: 9.36,
    helpCut: 10.25,
    wallBurst: 11.02,
    skidStop: 11.80,
    heroCut: 11.95,
    glint: 12.12,
    snap: 13.36,
    sweepStart: 13.48,
    flip: 14.30,          // light-flash: world flips grey -> color
    neonOn: 14.45,
    headSnap: 15.02,
    stampede: 15.42,
    squish: 16.12,
    counterSpin: 17.00,
    kaching: 18.36,
    badge1: 19.18,
    badge2: 20.28,
    badge3: 21.38,
    salPop: 23.48,
    wink: 24.18,
    pigeonReturn: 24.35,
    bell: 25.10,
    toEndCard: 26.75,
    endCard: 27.00,
    logoForm: 28.02,
    ding: 28.38,
    tagline: 28.20,
    cta: 28.50,
    email: 28.78,
    services: 28.98,
    holdStart: 28.50,
  },

  counter: { label: 'CUSTOMERS TODAY', start: 0, glitch: -1, final: 1284 },
  shopSign: "SAL'S SHOP",
  heldSign: "WE'RE OPEN!!!",
  badges: [
    { label: 'BRAND STRATEGY', icon: 'bullseye' },
    { label: 'SOCIAL MEDIA', icon: 'hearts' },
    { label: 'PAID ADS', icon: 'megaphone' },
  ],
  billboard: { before: 'AD SPACE AVAILABLE', after: 'GET SEEN.' },

  audio: {
    sampleRate: 48000,
    targetLUFS: -14,        // render script normalizes with ffmpeg loudnorm (two-pass)
    truePeak: -1.5,
    masterGain: 0.8,
    mumbleGain: 0.32,       // speaking-character blips (no real voices)
  },
};

export default CONFIG;
