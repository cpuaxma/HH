// Finds a local Chrome Headless Shell: $REMOTION_BROWSER, else a Playwright install in /opt/pw-browsers
// or ~/.cache/ms-playwright. Returns null to let Remotion download its own.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const findBrowser = () => {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER;
  for (const root of ['/opt/pw-browsers', path.join(os.homedir(), '.cache/ms-playwright')]) {
    if (!fs.existsSync(root)) continue;
    for (const dir of fs.readdirSync(root).filter((d) => d.startsWith('chromium_headless_shell')).sort().reverse()) {
      const exe = path.join(root, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return null;
};
