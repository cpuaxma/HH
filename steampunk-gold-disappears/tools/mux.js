// Joins the rendered segments, adds the SFX track and encodes the final H.264/AAC MP4.
// Usage: node tools/mux.js [out=final_video.mp4]
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, process.argv[2] || 'final_video.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error',
  '-f', 'concat', '-safe', '0', '-i', path.join(root, 'out/segments/list.txt'),
  '-i', path.join(root, 'audio/sfx.wav'),
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '14M', '-bufsize', '28M', '-profile:v', 'high', '-level', '4.2',
  '-pix_fmt', 'yuv420p', '-r', '30', '-g', '60', '-bf', '2',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-t', '38', '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log('wrote', out);
