// Writes audio/cues.json from the shared timeline (src/js/timeline.js).
const fs = require('fs');
const path = require('path');
const TL = require('../src/js/timeline.js');
const cues = TL.cues();
fs.writeFileSync(path.resolve(__dirname, '../audio/cues.json'), JSON.stringify({ duration: TL.DURATION, cues }, null, 1));
console.log(cues.length, 'cues');
