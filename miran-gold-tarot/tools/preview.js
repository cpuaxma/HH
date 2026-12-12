// Render a few still frames for checking. usage: node tools/preview.js outDir t1 t2 ...
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const [outDir, ...times] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  await p.goto('file://' + path.resolve(__dirname, '../src/index.html'));
  await p.evaluate(() => window.ready);
  for (const t of times) {
    const t0 = Date.now();
    await p.evaluate((t) => renderFrame(t), +t);
    const ms = Date.now() - t0;
    await p.locator('#stage').screenshot({ path: path.join(outDir, `f_${(+t).toFixed(2)}.png`) });
    console.log(t, ms + 'ms');
  }
  await b.close();
})();
