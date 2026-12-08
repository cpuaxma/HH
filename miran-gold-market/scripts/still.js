// Render single frames to PNG: node scripts/still.js out/stills 0.5 5 12 ...
const { chromium } = require('playwright');
const serve = require('./serve');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = process.argv[2]; const times = process.argv.slice(3).map(Number);
  fs.mkdirSync(dir, { recursive: true });
  const srv = await serve();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text()); });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?t=0`);
  await page.waitForFunction(() => window.READY || window.BOOT_ERROR, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.BOOT_ERROR);
  if (err) { console.log(err); process.exit(1); }
  for (const t of times) {
    const t0 = Date.now();
    await page.evaluate(t => window.renderFrame(t), t);
    await page.screenshot({ path: path.join(dir, `t${t.toFixed(2).padStart(5, '0')}.png`) });
    console.log(`t=${t} ${Date.now() - t0}ms`);
  }
  await browser.close(); srv.close();
})();
