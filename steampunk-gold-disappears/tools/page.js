// Opens the reel page in headless Chromium and returns helpers to render frames.
const { chromium } = require('playwright');
const path = require('path');

async function openPage() {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../src/index.html'));
  await page.waitForFunction(() => window.READY || window.BOOT_ERROR, null, { timeout: 120000 });
  const bootErr = await page.evaluate(() => window.BOOT_ERROR);
  if (bootErr) throw new Error(bootErr);
  const canvas = await page.$('#stage');
  return {
    browser, page, errors,
    async png(t) {
      await page.evaluate((tt) => window.render(tt), t);
      return canvas.screenshot({ type: 'png' });
    },
    async raw(t) {
      // RGBA bytes straight from the canvas (no PNG encode)
      const b64 = await page.evaluate((tt) => {
        window.render(tt);
        const c = document.getElementById('stage');
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let s = '';
        const CH = 0x8000;
        for (let i = 0; i < d.length; i += CH) s += String.fromCharCode.apply(null, d.subarray(i, i + CH));
        return btoa(s);
      }, t);
      return Buffer.from(b64, 'base64');
    },
  };
}
module.exports = { openPage };
