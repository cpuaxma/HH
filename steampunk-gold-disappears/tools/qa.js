// Automated QA for the reel. Usage: node tools/qa.js [video=final_video.mp4]
// Checks: text rules (digits, brand spelling, line count, safe margins), gear physics,
// the encoded file (length, size, fps, codecs), frame glitches, and the SFX track.
// Writes out/qa.json and exits non-zero if any check fails.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const TL = require('../src/js/timeline.js');
const { openPage } = require('./page');

const root = path.resolve(__dirname, '..');
const video = path.resolve(root, process.argv[2] || 'final_video.mp4');
const W = 1080, H = 1920, FPS = 30;
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  ' + JSON.stringify(detail) : ''}`);
};

(async () => {
  // ---- 1. Text rules ----------------------------------------------------------------------
  const ARABIC_DIGITS = /[٠-٩۰-۹]/;
  const ARABIC_MIRAN = /(ميران|ميران|مِيران|ميرن)/;
  const strings = [];
  TL.SUBS.forEach((s) => s.lines.forEach((l) => l.forEach((sg) => strings.push(sg.t != null ? sg.t : String(sg.odo)))));
  const srcFiles = fs.readdirSync(path.join(root, 'src/js'), { recursive: true })
    .filter((f) => f.endsWith('.js')).map((f) => path.join(root, 'src/js', f));
  const src = srcFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  check('no Arabic-Indic digits in subtitles or source', !strings.some((s) => ARABIC_DIGITS.test(s)) && !ARABIC_DIGITS.test(src));
  check('brand never spelled in Arabic letters', !ARABIC_MIRAN.test(src));
  check('brand wordmark is English "MIRAN GOLD"', /MIRAN GOLD/.test(fs.readFileSync(path.join(root, 'src/js/scenes/outro.js'), 'utf8')));
  check('every subtitle has at most 2 lines', TL.SUBS.every((s) => s.lines.length <= 2), TL.SUBS.map((s) => s.lines.length));
  const odo = TL.SUBS.flatMap((s) => s.lines.flat()).find((sg) => sg.odo != null);
  check('reserve figure is 30,000 (English digits)', odo && odo.odo === 30000);

  // ---- 2. Live page: gear physics + subtitle geometry -------------------------------------
  const P = await openPage();
  const gears = await P.page.evaluate(() => window.__gearQA());
  const bad = gears.filter((g) => !g.ok);
  check(`gear meshes: spacing r1+r2, ratio -Np/Nc, opposite direction, tooth-in-gap phase (${gears.length} pairs)`,
    bad.length === 0, bad.length ? bad : { trains: [...new Set(gears.map((g) => g.train))].length });
  const geo = await P.page.evaluate(() => TL.SUBS.map((s) => {
    const L = layoutSub(document.getElementById('stage').getContext('2d'), s);
    const textW = L.maxW;
    return { id: s.id, size: L.size, plateW: L.w, textLeft: (1080 - textW) / 2, textRight: (1080 + textW) / 2,
      top: s.y, bottom: s.y + L.h, lines: L.lines.length };
  }));
  const geoOk = geo.every((g) => g.textLeft >= 120 && g.textRight <= W - 120 && g.top >= 120 && g.bottom <= H - 120 && g.size >= 50);
  check('subtitles >= 120px from every edge, font >= 50px', geoOk, geo.map((g) => `${g.id}:${g.size}px x${Math.round(g.textLeft)}-${Math.round(g.textRight)} y${g.top}-${Math.round(g.bottom)}`));
  check('no page errors while booting', P.errors.length === 0, P.errors);
  await P.browser.close();

  // ---- 3. Encoded file ------------------------------------------------------------------------
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', video]));
  const v = probe.streams.find((s) => s.codec_type === 'video');
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  const dur = +probe.format.duration;
  check('duration 38s +/- 1s', Math.abs(dur - 38) <= 1, dur);
  check('H.264 1080x1920 @ 30fps, yuv420p', v.codec_name === 'h264' && v.width === W && v.height === H && v.r_frame_rate === '30/1' && v.pix_fmt === 'yuv420p',
    `${v.codec_name} ${v.width}x${v.height} ${v.r_frame_rate} ${v.pix_fmt}`);
  check('frame count 1140', +v.nb_read_frames === 1140, +v.nb_read_frames);
  check('AAC audio track', a && a.codec_name === 'aac', a && `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch`);
  const bytes = fs.statSync(video).size;
  check('file < 100 MB (pushable to GitHub)', bytes < 100e6, (bytes / 1e6).toFixed(1) + ' MB');

  // ---- 4. Frame glitch scan --------------------------------------------------------------------
  // Decode to 90x160 grey, then look for black/blank frames and one-frame spikes (a frame that
  // differs from both neighbours while the neighbours agree), outside transitions.
  const sw = 90, sh = 160, fsz = sw * sh;
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `scale=${sw}:${sh}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
  const n = raw.length / fsz;
  const mean = [], diff = [];
  for (let i = 0; i < n; i++) {
    let s = 0, d = 0;
    for (let j = 0; j < fsz; j++) {
      const px = raw[i * fsz + j];
      s += px;
      if (i > 0) d += Math.abs(px - raw[(i - 1) * fsz + j]);
    }
    mean.push(s / fsz);
    diff.push(i > 0 ? d / fsz : 0);
  }
  const inTransition = (t) => TL.TRANSITIONS.some((tr) => t > tr.at - tr.dur / 2 - 0.05 && t < tr.at + tr.dur / 2 + 0.05);
  const black = [], spikes = [];
  for (let i = 0; i < n; i++) {
    const t = i / FPS;
    if (mean[i] < 6 && !inTransition(t)) black.push(+t.toFixed(3));
    if (i > 0 && i < n - 1 && !inTransition(t)) {
      let s = 0;
      for (let j = 0; j < fsz; j++) s += Math.abs(raw[(i + 1) * fsz + j] - raw[(i - 1) * fsz + j]);
      const across = s / fsz; // prev -> next
      if (diff[i] > 6 && diff[i + 1] > 6 && across < 0.35 * Math.min(diff[i], diff[i + 1])) spikes.push(+t.toFixed(3));
    }
  }
  check('no black/blank frames outside transitions', black.length === 0, black.slice(0, 20));
  check('no single-frame glitches (pops that revert next frame)', spikes.length === 0, spikes.slice(0, 20));
  const big = diff.map((d, i) => [i / FPS, d]).filter(([t, d]) => d > 25 && !inTransition(t));
  check('no hard cuts outside the mechanical transitions', big.length === 0, big.map(([t, d]) => `${t.toFixed(2)}s:${d.toFixed(1)}`));

  // ---- 5. Audio ----------------------------------------------------------------------------------
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(root, 'audio/sfx.wav'), '-f', 's16le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 1 << 30 });
  const smp = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  let peak = 0, clip = 0;
  for (const s of smp) { const v2 = Math.abs(s); if (v2 > peak) peak = v2; if (v2 >= 32767) clip++; }
  const peakDb = 20 * Math.log10(peak / 32768);
  check('SFX peak <= -6 dBFS, no clipped samples', peakDb <= -5.95 && clip === 0, `${peakDb.toFixed(2)} dBFS, ${clip} clipped`);
  const rms = (t0, t1) => {
    let s = 0, c = 0;
    for (let i = Math.round(t0 * 48000) * 2; i < Math.round(t1 * 48000) * 2; i++) { s += smp[i] * smp[i]; c++; }
    return 20 * Math.log10(Math.sqrt(s / c) / 32768 + 1e-12);
  };
  const preClunk = rms(1.3, 1.5), gap = rms(TL.B.hookStop + 0.15, TL.B.hookBoom - 0.01), boom = rms(TL.B.hookBoom, TL.B.hookBoom + 0.3);
  check('hook: near-silence between CLUNK and boom (>= 24 dB below the boom)', boom - gap >= 24,
    `hum ${preClunk.toFixed(1)} dB, gap ${gap.toFixed(1)} dB, boom ${boom.toFixed(1)} dB`);
  const edges = [rms(0, 0.005), rms(37.995, 38)];
  check('audio starts/ends without a click', edges.every((e) => e < -50), edges.map((e) => e.toFixed(1)));
  // No music: there is no music or pad layer in the cue list; every cue is a named SFX type.
  const cueTypes = [...new Set(TL.cues().map((c) => c.type))];
  check('no music cue types (SFX only)', !cueTypes.some((ty) => /music|pad|melody|score|song|drone|vo|voice/i.test(ty)), cueTypes.length + ' SFX types');

  fs.mkdirSync(path.join(root, 'out'), { recursive: true });
  fs.writeFileSync(path.join(root, 'out/qa.json'), JSON.stringify({ video, results, gears }, null, 2));
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
