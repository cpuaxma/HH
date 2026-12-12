import {Config} from '@remotion/cli/config';

Config.setEntryPoint('./src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(94);
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
// Software WebGL (SwiftShader via ANGLE) so the 3D renders on machines without a GPU.
Config.setChromiumOpenGlRenderer('swangle');

if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
