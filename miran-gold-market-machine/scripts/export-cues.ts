// Writes public/audio/cues.json from src/timeline.ts so the SFX mix follows the exact same cues.
import fs from 'node:fs';
import {DURATION_S, FPS, MOTION_BLUR, sfxCues} from '../src/timeline';

const cues = sfxCues();
fs.mkdirSync('public/audio', {recursive: true});
fs.writeFileSync('public/audio/cues.json', JSON.stringify({duration: DURATION_S, fps: FPS, blur: MOTION_BLUR, cues}, null, 1));
console.log(`${cues.length} cues -> public/audio/cues.json`);
