/** 町の正月 (machi-shogatsu.ts) without its drawings: what happens on which day. The page's script needs only this. */
export const SG_FIRST = 26;
export const SG_LAST = 46;
/** The day of the New Year (26–46) by month and day, or 0 for the rest of the year. Sent to the page as text: it may lean on nothing outside of it. */
export function sgDay(month: number, day: number): number {
  const n = month === 12 ? day : month === 1 ? day + 31 : 0;
  return n >= 26 && n <= 46 ? n : 0;
}

export const MOCHI_DAYS = [28, 30] as const;
export const MOCHI_AT = { district: 'jinja', x: 462, y: 260 } as const;
export const LION_DAYS = { from: 33, to: 35 } as const;
/** Hour (9–16) → district. He stands where the two roads meet. */
export const LION_ROUND: Readonly<Record<number, string>> = { 9: 'yama', 10: 'ie', 11: 'saka', 12: 'danchi', 13: 'akichi', 14: 'shotengai', 15: 'sento', 16: 'eki' };
export const LION_AT = { x: 242, y: 330 } as const;
export const PILE_AT = { district: 'akichi', x: 480, y: 244 } as const;

export interface Event { district: string; words: string }
/** What the wooden sign at the pass points to, on days when something is going on. */
export function eventOf(day: number, hour: number): Event | undefined {
  const light = hour >= 5 && hour < 16;
  if ((MOCHI_DAYS as readonly number[]).includes(day) && light) return { district: MOCHI_AT.district, words: 'きょうは、もちつき' };
  if (day === 29) return { district: MOCHI_AT.district, words: 'もちつきは、あす' };
  if (day === 31 && hour >= 18) return { district: 'yokocho', words: '鐘つきの列' };
  if (day === 32) return { district: 'jinja', words: '初詣の列' };
  if (day >= LION_DAYS.from && day <= LION_DAYS.to && LION_ROUND[hour]) return { district: LION_ROUND[hour], words: '獅子舞は、いまここ' };
  if (day === SG_LAST) return { district: PILE_AT.district, words: '門松を燃やす日' };
  return undefined;
}
