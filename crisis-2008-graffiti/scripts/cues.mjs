// Export the SFX cue list (built alongside the animation) to build/cues.json
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const cues = await page.evaluate(() => window.getCues());
const cards = await page.evaluate(() => window.__cards);
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/cues.json', JSON.stringify(cues, null, 1));
fs.writeFileSync('build/cards.json', JSON.stringify(cards, null, 1));
console.log(cues.length, 'cues;', [...new Set(cues.map((c) => c.name))].sort().join(' '));
await browser.close(); srv.close();
