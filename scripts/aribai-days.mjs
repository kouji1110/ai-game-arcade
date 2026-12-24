/**
 * The nights and the daily ones of 「食べたのは私です」 (public/play/tabeta-no-wa/): writes stages.js and days.js.
 * Every one is kept only when somebody who thinks is never caught whatever they choose (`fair`), and when somebody
 * who only keeps clear of the faces in sight gets through as rarely as wanted (`luck`),
 * and when enough questions need the hours before and after to be thought through (`traps`). About a minute.
 *   node scripts/aribai-days.mjs            both files, from the beginning
 *   node scripts/aribai-days.mjs --add=30   only more days at the end (once days are out)
 */
import { existsSync, writeFileSync } from 'node:fs';
import { draft, dull, lies, luck, mulberry, traps } from '../public/play/tabeta-no-wa/logic.js';

const dir = 'public/play/tabeta-no-wa';
const H = 'haha', C = 'chichi', I = 'imo', B = 'baa';
/** In the order of the nights in words.js. Rooms: 0 部屋 1 物干し台 2 居間 3 台所 4 風呂場 5 玄関 */
const NIGHTS = [
  { n: 4, who: [H, I], place: 3, asks: 2, lies: [1, 1], most: 0, luck: [0.5, 0.8], talk: 0.3 },
  { n: 5, who: [C, B], place: 3, asks: 3, lies: [2, 2], traps: 0, luck: [0.2, 0.55] },
  { n: 5, who: [H, C, I], place: 3, clean: [1], asks: 3, lies: [2, 2], traps: 1, luck: [0.2, 0.35] },
  { n: 5, who: [H, C, I], place: 5, kara: [4], asks: 4, lies: [2, 3], traps: 1, luck: [0.1, 0.25] },
  { n: 6, who: [H, C, I], place: 2, clean: [4], asks: 4, lies: [2, 3], traps: 2, luck: [0.08, 0.2] },
  { n: 6, who: [H, C, B], place: 4, kara: [5], asks: 4, lies: [2, 4], traps: 2, luck: [0.05, 0.15] },
  { n: 6, who: [H, I, B], place: 1, clean: [5], asks: 5, lies: [2, 4], traps: 2, luck: [0.04, 0.14] },
  { n: 6, who: [H, C, I], place: 0, clean: [4], asks: 5, lies: [2, 4], traps: 2, dull: 3, luck: [0.02, 0.12] },
  { n: 6, who: [H, C, I, B], place: 3, kara: [5], asks: 5, lies: [3, 4], traps: 2, dull: 3, luck: [0.01, 0.09] },
  { n: 6, who: [H, C, I], place: 2, kara: [0], asks: 5, lies: [3, 4], traps: 3, luck: [0.01, 0.07] },
];
/** The days go round these; the food follows from the place (words.js). */
const DAYS = [
  { n: 5, who: [H, C, I], place: 3, clean: [1], asks: 3, lies: [2, 2], traps: 1, luck: [0.1, 0.35] },
  { n: 6, who: [H, C, B], place: 5, asks: 4, lies: [2, 3], traps: 2, traps: 2, luck: [0.03, 0.2] },
  { n: 6, who: [H, I, B], place: 3, clean: [4], asks: 5, lies: [2, 4], traps: 2, luck: [0.03, 0.16] },
  { n: 5, who: [C, I, B], place: 4, clean: [1], asks: 4, lies: [2, 2], traps: 1, luck: [0.08, 0.3] },
  { n: 6, who: [H, C, I, B], place: 2, clean: [5], asks: 5, lies: [2, 4], traps: 2, luck: [0.02, 0.14] },
  { n: 6, who: [H, C, I], place: 0, kara: [2], asks: 4, lies: [2, 4], traps: 2, luck: [0.03, 0.2] },
];
const make = (want, seed) => {
  const rnd = mulberry(seed);
  for (let i = 0; i < 3e7; i++) {
    const q = draft(want, rnd);
    if (q) return q;
  }
  throw new Error(`nothing found for ${JSON.stringify(want)}`);
};
const write = (name, what, list) =>
  writeFileSync(`${dir}/${name.toLowerCase()}.js`, `/* ${what}。scripts/aribai-days.mjs が書く。手で直さない */\nexport const ${name} = [\n${list.map((q) => `  ${JSON.stringify(q)},`).join('\n')}\n];\n`);

const add = Number(process.argv.find((a) => a.startsWith('--add='))?.slice(6) ?? 0);
if (!add) {
  const stages = NIGHTS.map((w, i) => make(w, 700 + i));
  write('STAGES', '10の晩', stages);
  stages.forEach((q, i) => console.log(i + 1, 'lies', lies(q), 'luck', luck(q).toFixed(2), 'think', traps(q).map(Number).join(''), 'same room', dull(q)));
}
const old = add && existsSync(`${dir}/days.js`) ? (await import(`../${dir}/days.js`)).DAYS : [];
const days = [...old];
for (let i = old.length; i < (add ? old.length + add : 90); i++) days.push(make(DAYS[i % DAYS.length], 9000 + i));
write('DAYS', '今日の晩', days);
console.log(days.length, 'days');
