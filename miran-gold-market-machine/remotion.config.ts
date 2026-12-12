import {Config} from '@remotion/cli/config';
// @ts-expect-error plain ESM helper without types
import {findBrowser} from './scripts/browser.mjs';

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(94);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
// SwiftShader through ANGLE: deterministic software WebGL, works without a GPU.
Config.setChromiumOpenGlRenderer('swangle');
Config.setOverwriteOutput(true);
Config.setTimeoutInMilliseconds(120000);
// Use a local Chrome Headless Shell ($REMOTION_BROWSER or a Playwright install) when there is one.
const browser = findBrowser();
if (browser) Config.setBrowserExecutable(browser);
