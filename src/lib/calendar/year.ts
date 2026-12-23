/** 2027年。休みの日は、国立天文台の暦要項（2026-02-02 発表）と、祝日法の決まりのとおり。 */
export const YEAR = 2027;
export const HOLIDAYS: Readonly<Record<string, string>> = {
  '1-1': '元日',
  '1-11': '成人の日',
  '2-11': '建国記念の日',
  '2-23': '天皇誕生日',
  '3-21': '春分の日',
  '3-22': '休日',
  '4-29': '昭和の日',
  '5-3': '憲法記念日',
  '5-4': 'みどりの日',
  '5-5': 'こどもの日',
  '7-19': '海の日',
  '8-11': '山の日',
  '9-20': '敬老の日',
  '9-23': '秋分の日',
  '10-11': 'スポーツの日',
  '11-3': '文化の日',
  '11-23': '勤労感謝の日',
};
export const WEEK = ['日', '月', '火', '水', '木', '金', '土'] as const;

/** 0 が日曜。 */
export const weekdayOf = (month: number, day: number): number => new Date(Date.UTC(YEAR, month - 1, day)).getUTCDay();
export const daysIn = (month: number): number => new Date(Date.UTC(YEAR, month, 0)).getUTCDate();
export const holidayOf = (month: number, day: number): string | undefined => HOLIDAYS[`${month}-${day}`];

/** 1か月の、日の入る場所。row は週、col は左から何番目か。first は、左はしの曜日（0 日曜、1 月曜）。 */
export function daysOf(month: number, first: 0 | 1 = 0): { day: number; row: number; col: number }[] {
  const lead = (weekdayOf(month, 1) - first + 7) % 7;
  return Array.from({ length: daysIn(month) }, (_, i) => ({ day: i + 1, row: Math.floor((lead + i) / 7), col: (lead + i) % 7 }));
}
export const rowsOf = (month: number, first: 0 | 1 = 0): number => daysOf(month, first).at(-1)!.row + 1;

/** 画面で書きこみを読んでよい月か（その月が来てから。1月だけは、いつでも）。印刷には、12か月ぶん出る。 */
export function openMonth(month: number, now: Date): boolean {
  if (month === 1) return true;
  const japan = new Date(now.getTime() + 9 * 3600e3);
  const [y, m] = [japan.getUTCFullYear(), japan.getUTCMonth() + 1];
  return y > YEAR || (y === YEAR && m >= month);
}
