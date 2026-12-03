import {Config} from '@remotion/cli/config';

// Assets live in ./assets (logo, layer PNGs, voiceover.mp3, music.mp3), served via staticFile().
Config.setPublicDir('./assets');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
// CRF 18 is passed by `npm run render` (not set here, so audio-only --codec=wav renders work).
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
Config.setConcurrency(4);

if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
