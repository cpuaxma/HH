// Print the rendered duration (ffprobe) and trim to 40.0s if it is ever over.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const OUT = process.argv[2] || 'output/miran_gold_gold_vaults.mp4';
const LIMIT = 40.0;
const probe = (f) =>
  Math.max(
    ...execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=duration', '-of', 'csv=p=0', f])
      .toString()
      .split(/\s+/)
      .filter(Boolean)
      .map(Number)
      .filter((n) => !Number.isNaN(n)),
  );

let d = probe(OUT);
console.log(`${OUT}: ${d.toFixed(3)}s`);
if (d > LIMIT) {
  const tmp = OUT.replace(/\.mp4$/, '.trim.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', OUT, '-t', '39.9', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
  fs.renameSync(tmp, OUT);
  d = probe(OUT);
  console.log(`Trimmed to ${d.toFixed(3)}s`);
}
if (d > LIMIT) {
  console.error(`Still over ${LIMIT}s`);
  process.exit(1);
}
console.log(`OK: ${d.toFixed(3)}s <= ${LIMIT}s`);
