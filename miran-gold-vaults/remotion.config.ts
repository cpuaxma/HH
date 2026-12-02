import fs from 'node:fs';
import {Config} from '@remotion/cli/config';

// assets/ is the public folder: staticFile('logo.png') -> assets/logo.png
Config.setPublicDir('assets');
Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setCrf(18);
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');

// Use a local Chromium when one is available instead of downloading one.
const local = process.env.REMOTION_BROWSER || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
if (fs.existsSync(local)) Config.setBrowserExecutable(local);
