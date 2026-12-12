import {useSeconds} from '../design/time';
import {animTime} from '../machine/state';

/** Current time in seconds (t) and slow-motion-aware animation time (at). */
export const useTime = () => {
  const t = useSeconds();
  return {t, at: animTime(t)};
};
