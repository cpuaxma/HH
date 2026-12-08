// QA pass: renders a still at the middle of every scene (and the end card's
// final layout), checks each frame's text boxes against the safe zone, the
// card and each other, then builds a contact sheet.
//
// Usage: node --no-warnings scripts/qa.mjs [outDir=out/qa] [extraFrame...]
// Exit code 1 if any check fails.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const {EPISODE, AUDIO, VIDEO} = await import('../src/config.ts');

// Same cut logic as src/lib/timeline.ts (kept dependency-free for Node).
const beat = AUDIO.music.bpm ? (VIDEO.fps * 60) / AUDIO.music.bpm : null;
const snap = (f) => (beat ? Math.round(Math.round(f / beat) * beat) : f);
const raw = [0];
for (const s of EPISODE.scenes) raw.push(raw.at(-1) + s.durationInFrames);
raw.push(raw.at(-1) + EPISODE.endCard.durationInFrames);
const cuts = raw.map((f, i) => (i ? snap(f) : 0));

const shots = EPISODE.scenes.map((s, i) => ({name: s.id, frame: Math.floor((cuts[i] + cuts[i + 1]) / 2)}));
const ecStart = cuts[EPISODE.scenes.length];
const total = cuts.at(-1);
const ecId = String(EPISODE.scenes.length + 1).padStart(2, '0');
shots.push({name: `${ecId}-end-card-mid`, frame: Math.floor((ecStart + total) / 2)});
shots.push({name: `${ecId}-end-card-final`, frame: total - 1});

const [outDir = 'out/qa', ...extra] = process.argv.slice(2);
for (const f of extra) shots.push({name: `extra-${f}`, frame: Number(f)});
rmSync(outDir, {recursive: true, force: true});
mkdirSync(outDir, {recursive: true});

const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const inputProps = {episode: EPISODE, qa: true};
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const composition = await selectComposition({serveUrl, id: 'OneTip', inputProps, browserExecutable, logLevel: 'error'});
console.log(`OneTip: ${composition.durationInFrames} frames (${(composition.durationInFrames / VIDEO.fps).toFixed(2)}s)`);

const report = [];
let failed = 0;
for (const [i, shot] of shots.entries()) {
  let qa = null;
  const output = path.join(outDir, `${String(i + 1).padStart(2, '0')}-${shot.name}.png`);
  await renderStill({
    composition,
    serveUrl,
    inputProps,
    output,
    frame: shot.frame,
    browserExecutable,
    logLevel: 'error',
    onBrowserLog: (log) => {
      if (log.text.startsWith('QA ')) qa = JSON.parse(log.text.slice(3));
    },
  });
  const issues = qa ? qa.issues : ['QA probe did not report'];
  failed += issues.length;
  report.push({...shot, output, issues, boxes: qa?.boxes ?? []});
  console.log(`${issues.length ? 'FAIL' : 'ok  '} f${String(shot.frame).padStart(4)} ${shot.name}${issues.map((x) => `\n       - ${x}`).join('')}`);
}
writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));

// Contact sheet: scenes in a 6-wide grid with frame labels.
const sheet = path.join(outDir, 'contact-sheet.png');
const inputs = report.flatMap((r) => ['-i', r.output]);
const n = report.length;
const cols = 6;
const rows = Math.ceil(n / cols);
const labelled = report
  .map((r, i) => `[${i}:v]scale=360:-1,drawbox=x=0:y=0:w=iw:h=34:color=black@0.6:t=fill,drawtext=text='${String(i + 1).padStart(2, '0')}  f${r.frame}':x=10:y=8:fontsize=20:fontcolor=white[v${i}]`)
  .join(';');
const pads = Array.from({length: rows * cols - n}, (_, k) => `color=c=black:s=360x640:d=1[p${k}]`).join(';');
const all = [...report.map((_, i) => `[v${i}]`), ...Array.from({length: rows * cols - n}, (_, k) => `[p${k}]`)].join('');
const layout = Array.from({length: rows * cols}, (_, i) => `${(i % cols) * 360}_${Math.floor(i / cols) * 640}`).join('|');
const filter = `${labelled}${pads ? ';' + pads : ''};${all}xstack=inputs=${rows * cols}:layout=${layout}[out]`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', sheet]);
console.log(`contact sheet: ${sheet}`);
console.log(failed ? `QA FAILED: ${failed} issue(s)` : 'QA passed: all text inside the safe zone, no overlaps');
process.exit(failed ? 1 : 0);
