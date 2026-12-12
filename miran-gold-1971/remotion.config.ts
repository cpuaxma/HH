import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setCrf(17);
Config.setPixelFormat('yuv420p');
Config.setAudioCodec('aac');

// Use the machine's Chrome headless shell when present (cloud sandbox); otherwise Remotion downloads its own.
import fs from 'node:fs';
const SHELL = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
if (!process.env.REMOTION_BROWSER && fs.existsSync(SHELL)) Config.setBrowserExecutable(SHELL);
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
