/** The hour of the town, by Japan's clock: apart from machi.ts, for pages that only light a picture of it. */
export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';
export function timeOfDay(hour: number): TimeOfDay {
  if (hour < 5 || hour >= 18) return 'night';
  if (hour < 8) return 'morning';
  return hour < 16 ? 'day' : 'evening';
}

/** 地球のうらがわ: twelve hours away, so its evening is our morning. */
export const otherSide = (t: TimeOfDay): TimeOfDay => (({ morning: 'evening', day: 'night', evening: 'morning', night: 'day' }) as const)[t];

/** Japan's clock at `ms`. */
export function jstParts(ms: number): { day: number; weekday: number; hour: number; minute: number; month: number } {
  const d = new Date(ms + 9 * 3_600_000);
  return {
    day: Math.floor((ms + 9 * 3_600_000) / 86_400_000),
    weekday: d.getUTCDay(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    month: d.getUTCMonth() + 1,
  };
}
