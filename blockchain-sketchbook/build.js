/* One command: render frames -> synthesize + mix SFX -> mux the final MP4.
   node build.js [workers] */
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const ROOT = __dirname, B = path.join(ROOT, 'build'), OUT = path.join(ROOT, 'out');
fs.mkdirSync(B, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const workers = process.argv[2] || '4';
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', cwd: ROOT });
const t0 = Date.now();
run('node', ['tools/render-frames.js', path.join(B, 'video_noaudio.mp4'), workers, path.join(B, 'cues.json')]);
run('node', ['tools/sfx.js', path.join(B, 'cues.json'), path.join(B, 'sfx_mix.wav')]);
const { duration } = JSON.parse(fs.readFileSync(path.join(B, 'cues.json'), 'utf8'));
const final = path.join(OUT, 'blockchain_like_im_10_sketchbook.mp4');
run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(B, 'video_noaudio.mp4'), '-i', path.join(B, 'sfx_mix.wav'),
  '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-t', String(duration), '-movflags', '+faststart', final]);
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${final}`);
