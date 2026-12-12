import {getInputProps, useCurrentFrame, useVideoConfig} from 'remotion';

/**
 * Sub-frame time offset (seconds) for motion-blur passes: scripts/render.mjs renders extra
 * passes with --props '{"timeOffset": …}' and blends them with the main pass.
 */
const OFFSET = (() => {
  const v = Number((getInputProps() as {timeOffset?: number}).timeOffset ?? 0);
  return Number.isFinite(v) ? v : 0;
})();

/** Current time in seconds, including the motion-blur sub-frame offset. */
export const useSeconds = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps + OFFSET;
};
