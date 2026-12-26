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
/** 福引 in the shopping street: 4–7 January, while the shops are open. */
export const FUKU_DAYS = { from: 35, to: 38 } as const;
export const FUKU_AT = { district: 'shotengai', x: 482, y: 338 } as const;
export const fukuOn = (day: number, hour: number) => day >= FUKU_DAYS.from && day <= FUKU_DAYS.to && hour >= 9 && hour < 18;
/** What the drum gives: the colour of the ball, what the man at the table says, and how often out of ten. `again`: it does not count as a turn. */
export const BALLS: readonly { color: string; say: string; of: number; again?: true }[] = [
  { color: '#ffffff', of: 4, say: '白い玉。ポケットティッシュです。' },
  { color: '#4a86c5', of: 2, say: '青い玉。ティッシュを2つ、さしあげます。' },
  { color: '#4d9a5a', of: 1, say: '玉が2つ出ました。1つはもどしてください。' },
  { color: '#d9483b', of: 1, say: '赤い玉。みかん1箱です。持って帰るのはご自分で。' },
  { color: '#1d1c2a', of: 1, again: true, say: '黒い玉……いえ、黒豆でした。だれかの重箱から落ちたようです。もう1回どうぞ。' },
  { color: '#ffd21e', of: 1, say: '黄色い玉。カメの部長と1時間すごせます。部長にはまだ言っていません。' },
];
/** `r` from 0 to 1. */
export function ballOf(r: number) {
  let n = r * 10;
  return BALLS.find((b) => (n -= b.of) < 0) ?? BALLS[0]!;
}
/** 1 January, before the sun is up (5 and 6 o'clock). */
export const DAWN_AT = { district: 'umi', x: 300, y: 338 } as const;
export const PILE_AT = { district: 'akichi', x: 480, y: 244 } as const;

export interface Event { district: string; words: string }
/** What the wooden sign at the pass points to, on days when something is going on. */
export function eventOf(day: number, hour: number): Event | undefined {
  const light = hour >= 5 && hour < 16;
  if ((MOCHI_DAYS as readonly number[]).includes(day) && light) return { district: MOCHI_AT.district, words: 'きょうは、もちつき' };
  if (day === 29) return { district: MOCHI_AT.district, words: 'もちつきは、あす' };
  if (day === 31 && hour >= 18) return { district: 'yokocho', words: '鐘つきの列' };
  if (day === 32 && (hour === 5 || hour === 6)) return { district: DAWN_AT.district, words: '初日の出を待つ人たち' };
  if (day === 32) return { district: 'jinja', words: '初詣の列' };
  if (day >= LION_DAYS.from && day <= LION_DAYS.to && LION_ROUND[hour]) return { district: LION_ROUND[hour], words: '獅子舞は、いまここ' };
  if (fukuOn(day, hour)) return { district: FUKU_AT.district, words: '福引、3回まで' };
  if (day === SG_LAST) return { district: PILE_AT.district, words: '門松を燃やす日' };
  return undefined;
}
