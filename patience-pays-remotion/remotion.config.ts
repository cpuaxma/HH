import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setCrf(18);
Config.setX264Preset('slow');
// Cap the bitrate: per-frame film grain is otherwise near-incompressible
Config.setEncodingMaxRate('20M');
Config.setEncodingBufferSize('40M');
Config.setPixelFormat('yuv420p');
Config.setAudioCodec('aac');
Config.setAudioBitrate('192k');
Config.setOverwriteOutput(true);
// Use a local Chrome/Chromium instead of downloading one
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
