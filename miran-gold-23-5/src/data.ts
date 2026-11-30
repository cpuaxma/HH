import raw from '../data.json';

export const DATA = raw;

const TZ = raw._meta.localTimezone;

/**
 * Local wall-clock time for an ET instant during the launch week (December, ET = UTC-5).
 * etMinutes counts from Sunday 6 Dec 2026 00:00 ET, so 21*60 = launch.
 */
export const localTimeFor = (etMinutes: number): string => {
  const utc = Date.UTC(2026, 11, 6, 5, 0, 0) + etMinutes * 60_000; // 00:00 ET = 05:00 UTC
  try {
    return new Intl.DateTimeFormat('en-GB', {timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date(utc));
  } catch {
    // Fallback: Beirut is UTC+2 in December.
    const d = new Date(utc + 2 * 3600_000);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  }
};

export const fmtClock = (mins: number) => {
  const m = ((Math.floor(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export const LOCAL_CITY = raw._meta.localCityAr;
export const LOCAL_LABEL = raw._meta.localTimezoneLabelAr;

const night = raw.sessionsET.nightSession;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
/** Night session in local time, e.g. "04:00 – 11:00". Computed from data.json so the timezone switch just works. */
export const NIGHT_LOCAL = `${localTimeFor(toMin(night.start))} – ${localTimeFor(24 * 60 + toMin(night.end))}`;
export const LAUNCH_LOCAL = localTimeFor(toMin(night.start));
