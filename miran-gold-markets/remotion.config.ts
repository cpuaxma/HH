import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
// Software GL keeps the CSS filters (blur, drop-shadow) stable in headless Chrome.
Config.setChromiumOpenGlRenderer('swangle');

// Optional: point Remotion at an existing Chrome / headless shell instead of downloading one.
if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
