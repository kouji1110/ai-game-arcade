/** The site's calendar is Japan time: dates shown to visitors are JST days. */

/** "YYYY-MM-DD" of the given instant in Japan time. */
export function jstDay(d: Date): string {
  return new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

/** 年末年始の道具や問いを前に出すころ（12月から1月7日まで）。`day` は YYYY-MM-DD。 */
export const isNewYear = (day: string): boolean => day.slice(5) <= '01-07' || day.slice(5) >= '12-01';

/**
 * The JST day a front-matter date means. A bare "YYYY-MM-DD" is that day as written;
 * a date-time (with offset) is converted to Japan time. Returns undefined when invalid.
 */
export function dayOf(value: string): string | undefined {
  const v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : jstDay(d);
}

/** True when the value names a JST day after today's (a date that has not come yet). */
export function isFutureDay(value: string, now: Date): boolean {
  const day = dayOf(value);
  return day !== undefined && day > jstDay(now);
}
