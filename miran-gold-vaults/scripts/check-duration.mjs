// Prints the rendered duration (ffprobe) and trims to the limit if it is ever over.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const LIMIT = 60.0;
const file = process.argv[2] || 'output/miran_gold_gold_vaults.mp4';
const probe = (f) => {
  const out = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,duration,width,height,r_frame_rate', '-of', 'json', f]).toString());
  return {format: Number(out.format.duration), streams: out.streams};
};

let p = probe(file);
const longest = () => Math.max(p.format, ...p.streams.map((s) => Number(s.duration) || 0));
if (longest() > LIMIT) {
  console.log(`${longest().toFixed(3)} s is over ${LIMIT} s: trimming`);
  const tmp = file.replace(/\.mp4$/, '.trim.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-t', (LIMIT - 0.034).toFixed(3), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
  fs.renameSync(tmp, file);
  p = probe(file);
}
for (const s of p.streams) console.log(`  ${s.codec_type}: ${s.codec_name}${s.width ? ` ${s.width}x${s.height} @ ${s.r_frame_rate}` : ''}, ${Number(s.duration).toFixed(3)} s`);
console.log(`Duration: ${p.format.toFixed(3)} s -> ${longest() <= LIMIT ? `OK (<= ${LIMIT.toFixed(1)} s)` : 'OVER LIMIT'}`);
if (longest() > LIMIT) process.exit(1);
