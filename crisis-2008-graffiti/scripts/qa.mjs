// Automated QA: node scripts/qa.mjs [final_video.mp4]
// Checks the narration cards (max 2 lines, English digits only, English names,
// plates inside the 120px safe margins), the video/audio streams (1080x1920,
// 30fps, 38s +-1s, H.264 + AAC, audio peak <= -6 dBFS), and renders frames
// around every transition to catch empty (all-black/one-colour) frames.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const video = process.argv[2] || 'final_video.mp4';
const SAFE = 120, W = 1080, H = 1920, SHADOW = 14, OUTLINE = 3;
const fails = [], notes = [];
const check = (ok, msg) => (ok ? notes : fails).push((ok ? 'PASS ' : 'FAIL ') + msg);

const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const cards = await page.evaluate(() => window.__cards);
// draw each card once (layout is lazy), then read the plate geometry
for (const c of cards) await page.evaluate((t) => window.renderFrame(Math.round(t * 30)), c.t0 + 0.4);
const geom = await page.evaluate(() => window.__cardGeom());
const scenes = await page.evaluate(() => window.__scenes);
for (const s of scenes) check(s.push >= 0.03 && s.push <= 0.05, `scene ${s.id} push-in ${(s.push * 100).toFixed(1)}% (3-5%)`);

const text = cards.flatMap((c) => c.lines).join(' ');
check(!/[٠-٩۰-۹]/.test(text), 'all numbers use English digits 0-9');
check(cards.every((c) => c.lines.length <= 2), `every card has at most 2 lines (${cards.length} cards)`);
check(text.includes('Lehman Brothers'), '"Lehman Brothers" is written in English letters');
check(!/ليمان/.test(text), 'no Arabic transliteration of Lehman');
for (const n of ['158', '15', '2008', '700']) check(text.includes(n), `number ${n} present in English digits`);
geom.forEach((g, i) => {
  if (!g) return check(false, `card ${i} never drawn`);
  const l = W / 2 - g.pw / 2 - OUTLINE, r = W / 2 + g.pw / 2 + OUTLINE + SHADOW, top = g.y - g.ph / 2 - OUTLINE, bot = g.y + g.ph / 2 + OUTLINE + SHADOW;
  check(l >= SAFE && r <= W - SAFE && top >= SAFE && bot <= H - SAFE,
    `card @${g.t0}s plate x ${l.toFixed(0)}..${r.toFixed(0)}, y ${top.toFixed(0)}..${bot.toFixed(0)} inside ${SAFE}px safe area (font ${g.fs}px)`);
});
// empty-frame scan around transitions (every frame in each window)
const trans = [3.75, 6.75, 9.75, 13.72, 21.75, 25.3, 27.8, 30.8, 33.8];
let worst = 1e9, worstAt = 0;
for (const t0 of trans) for (let f = Math.round(t0 * 30); f <= Math.round((t0 + 0.6) * 30); f++) {
  const sd = await page.evaluate((f) => {
    window.renderFrame(f);
    const c = document.getElementById('out'), s = document.createElement('canvas'); s.width = 108; s.height = 192;
    const x = s.getContext('2d'); x.drawImage(c, 0, 0, 108, 192); const d = x.getImageData(0, 0, 108, 192).data;
    let m = 0, m2 = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; m += v; m2 += v * v; }
    m /= n; return Math.sqrt(m2 / n - m * m);
  }, f);
  if (sd < worst) { worst = sd; worstAt = f; }
}
check(worst > 4, `no empty frames in transitions (lowest luma std-dev ${worst.toFixed(1)} at frame ${worstAt})`);
check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close(); srv.close();

if (fs.existsSync(video)) {
  const pr = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', video]).stdout.toString());
  const v = pr.streams.find((s) => s.codec_type === 'video'), a = pr.streams.find((s) => s.codec_type === 'audio');
  const dur = +pr.format.duration;
  check(v && v.codec_name === 'h264' && v.width === 1080 && v.height === 1920 && v.r_frame_rate === '30/1', `video ${v?.codec_name} ${v?.width}x${v?.height} @ ${v?.r_frame_rate}`);
  check(Math.abs(dur - 38) <= 1, `duration ${dur.toFixed(3)}s (38 +-1)`);
  check(a && a.codec_name === 'aac', `audio ${a?.codec_name} ${a?.sample_rate}Hz ${a?.channels}ch`);
  const vd = spawnSync('ffmpeg', ['-hide_banner', '-i', video, '-map', '0:a', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const peak = +(vd.match(/max_volume: (-?[\d.]+) dB/) || [])[1];
  check(peak <= -6.0 && peak > -8, `audio peak ${peak} dBFS (target -6, no clipping)`);
  check(+pr.format.size < 100e6, `file size ${(pr.format.size / 1e6).toFixed(1)} MB (< 100 MB for GitHub)`);
} else notes.push(`(skipped stream checks: ${video} not found)`);

console.log([...notes, ...fails].join('\n'));
console.log(fails.length ? `\n${fails.length} check(s) FAILED` : '\nALL CHECKS PASSED');
process.exit(fails.length ? 1 : 0);
