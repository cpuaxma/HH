// Render single frames to PNG for checking: node tools/still.js 1.2 3.5 ...  (-> out/stills/)
const fs = require('fs');
const path = require('path');
const { openPage } = require('./page');
(async () => {
  const times = process.argv.slice(2).map(Number);
  const dir = path.resolve(__dirname, '../out/stills');
  fs.mkdirSync(dir, { recursive: true });
  const P = await openPage();
  for (const t of times) {
    const t0 = Date.now();
    const png = await P.png(t);
    const f = path.join(dir, `t${t.toFixed(2)}.png`);
    fs.writeFileSync(f, png);
    console.log(f, Date.now() - t0, 'ms');
  }
  if (P.errors.length) console.log('PAGE ERRORS:', P.errors.slice(0, 10));
  await P.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
