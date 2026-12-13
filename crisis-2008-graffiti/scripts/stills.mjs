// Render preview stills: node scripts/stills.mjs 1.2 5.5 ...  (seconds) -> out/still-<t>.png
// Pass --sheet to also tile them into out/sheet.png (half size) for quick review.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { serve } from './serve.mjs';
const args = process.argv.slice(2);
const query = (args.find((a) => a.startsWith('--q=')) || '--q=').slice(4);
const times = args.filter((a) => !a.startsWith('--')).map(Number);
const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?${query}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
for (const t of times) {
  const t0 = Date.now();
  const data = await page.evaluate((t) => { window.renderFrame(Math.round(t * 30)); return document.getElementById('out').toDataURL('image/png'); }, t);
  const fs = await import('node:fs');
  fs.writeFileSync(`out/still-${t.toFixed(2)}.png`, Buffer.from(data.split(',')[1], 'base64'));
  console.log('still', t, Date.now() - t0, 'ms');
}
await browser.close(); srv.close();
