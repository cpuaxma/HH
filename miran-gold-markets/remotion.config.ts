import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(94);
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
// Software WebGL so the 3D renders on machines without a GPU (servers, CI).
Config.setChromiumOpenGlRenderer('swangle');
Config.setConcurrency(Number(process.env.REMOTION_CONCURRENCY ?? 3));
Config.setDelayRenderTimeoutInMilliseconds(120000);

if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
