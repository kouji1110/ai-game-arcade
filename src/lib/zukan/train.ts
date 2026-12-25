/** 第1巻「宇宙」as a ride (/zukan/uchuu/): a seat at the window of a 新幹線 that never stops, nearest thing first. */
import { ITEMS, round, trainYears } from './items';

const UNIVERSE = 1.38e10;
/** What was going on here as many years ago as the ride has taken. Each line holds for the years up to `to`. */
const PAST: readonly { to: number; say: string }[] = [
  { to: 300, say: '江戸時代のまん中' },
  { to: 560, say: '戦国時代' },
  { to: 1100, say: '清少納言が「枕草子」を書いていたころ' },
  { to: 2700, say: '弥生時代。米づくりが広がるころ' },
  { to: 2776, say: '古代オリンピックが始まって30年ほど' },
  { to: 2.25e8, say: '恐竜があらわれてまもないころ' },
  { to: 2.7e9, say: '空気にまだ酸素がほとんどないころ' },
  { to: 7.9e9, say: '太陽も地球も、まだないころ' },
];
/** 「同じだけ昔は…」 */
export function pastOf(years: number): string {
  const found = PAST.find((p) => years <= p.to);
  if (found) return found.say;
  if (years < UNIVERSE * 1.5) return 'まだ宇宙がない（始まりは138億年前）';
  const times = years / UNIVERSE;
  return `まだ宇宙がない。宇宙の年齢の${times < 10 ? times.toFixed(1) : round(times)}倍`;
}

/** How far the page is scrolled from one stop to the next, in heights of the window: neighbours of Saturn lie close together. */
export const GAPS: readonly number[] = ITEMS.map((item, i) => (i > 0 && ITEMS[i - 1].km === item.km ? 0.4 : 0.62));
export const LENGTH = GAPS.reduce((a, g) => a + g, 0);

/** 0 = the platform, 1 = the first stop, between them the way. A stop lasts a fifth of the way on each side. */
export function whereAt(scrolled: number): number {
  let left = Math.max(0, scrolled);
  for (const [i, gap] of GAPS.entries()) {
    if (left < gap) {
      const t = Math.min(1, Math.max(0, (left / gap - 0.2) / 0.6));
      return i + t * t * (3 - 2 * t);
    }
    left -= gap;
  }
  return GAPS.length;
}
/** Where to scroll for stop `n`, in the same heights. */
export const scrollOf = (n: number): number => GAPS.slice(0, n).reduce((a, g) => a + g, 0);

const YEARS = [0, ...ITEMS.map((i) => trainYears(i.km))];
/** Years since the start at any place on the way: more and more a second, as the way is. */
export function yearsAt(at: number): number {
  const i = Math.min(YEARS.length - 2, Math.floor(at));
  const [a, b] = [Math.log(YEARS[i] + 1), Math.log(YEARS[i + 1] + 1)];
  return Math.exp(a + (b - a) * (at - i)) - 1;
}

/** Which of the seven drawings of the lunch on the window sill belongs to `years`. */
export const lunchOf = (years: number): number => [100, 400, 800, 2000, 1e6, 1e10].filter((y) => years >= y).length;

const box = (inside: string) => `<path d="M14 78h104l-7 24H21z" fill="#23262e"/><path d="M10 72h112v8H10z" fill="#c4452f"/>${inside}`;
const mikan = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f0912b"/><path d="M${x - r * 0.35} ${y - r * 0.8}q${r * 0.5} ${-r * 0.7} ${r} ${-r * 0.1}q${-r * 0.5} ${r * 0.35} ${-r} ${r * 0.1}z" fill="#3f7d46"/>`;
const tea = (level: number) => `<path d="M168 46h22v8l6 8v40h-34V62l6-8z" fill="#dfeedd"/><path d="M162 ${102 - level}h34V102h-34z" fill="#8fae3f"/><path d="M168 38h22v9h-22z" fill="#2f6b3a"/><path d="M162 72h34v14h-34z" fill="#2f6b3a"/>`;
/** On a sheet of 210 × 104, standing on its lower edge. */
export const LUNCH: readonly string[] = [
  `${box('<path d="M16 72q14-16 30-9q16-7 26 9z" fill="#fff"/><circle cx="43" cy="64" r="5" fill="#c4452f"/><path d="M74 72q3-13 20-11l4 11z" fill="#ef9a7a"/><path d="M99 72v-10h17v10z" fill="#f4cf4a"/>')}<path d="M4 68l120-18 1 4L5 72z" fill="#d9b27c"/>${mikan(140, 90, 12)}${tea(38)}`,
  `${box('<path d="M22 72q4-5 9 0zM60 72q3-4 7 0z" fill="#fff"/>')}<path d="M4 71l122-6v4L5 75z" fill="#d9b27c"/>${mikan(140, 90, 12)}${tea(12)}`,
  `${box('')}<path d="M126 102q2-14 14-12q12-4 16 12q-8-7-15-1q-8-6-15 1z" fill="#f0912b"/><path d="M168 38h22v9h-22zM168 46h22v8l6 8v40h-34V62l6-8z" fill="#b9c6b8"/><path d="M64 72q-1-10 2-16" stroke="#3f7d46" stroke-width="3" fill="none"/><path d="M66 57q-13-2-15-11q13-1 15 11zM66 57q2-12 14-12q0 11-14 12z" fill="#5c9c57"/>`,
  `<path d="M62 76q5-20 2-38" stroke="#7a5636" stroke-width="6" fill="none"/><path d="M36 30q2-22 28-22q28 0 30 20q8 18-14 19H48Q30 46 36 30z" fill="#3f7d46"/>${mikan(52, 34, 6)}${mikan(78, 26, 6)}${box('')}<path d="M160 102q8-9 18-6l22 6z" fill="#b9c6b8"/>`,
  `<path d="M50 104q12-34 4-66l18-4q-4 40 14 70z" fill="#7a5636"/><path d="M4 34Q2 8 34 4q30-9 56 0q38 0 38 26q4 24-32 22q-32 10-58 0Q8 56 4 34z" fill="#3f7d46"/>${[[24, 30], [50, 18], [70, 38], [96, 20], [110, 38]].map(([x, y]) => mikan(x, y, 7)).join('')}<path d="M8 104l12-24 14 2 6 22zM96 104l4-20 18-4 8 24z" fill="#4a3a36"/><path d="M140 104q18-10 44 0z" fill="#8c8f86"/>`,
  `<path d="M8 104l6-44q24-14 62-9q44-8 74 8l14 45z" fill="#8f8674"/><path d="M12 78q70-12 146 2l2 9q-76-14-150-2z" fill="#7a725f"/><path d="M40 66h70l-5 17H46z" fill="#5a5345"/><path d="M36 61h78v6H36z" fill="#6b6353"/><circle cx="130" cy="74" r="8" fill="#5a5345"/><path d="M30 92l100-4" stroke="#5a5345" stroke-width="3"/>`,
  '<path d="M60 104q20-9 46-5q20-3 34 5z" fill="#8a867c"/><path d="M98 98q-1-7 2-12" stroke="#3f7d46" stroke-width="2.5" fill="none"/><path d="M100 87q-9-1-10-8q9-1 10 8zM100 87q1-8 9-8q0 7-9 8z" fill="#5c9c57"/>',
];
