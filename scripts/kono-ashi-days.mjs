#!/usr/bin/env node
// Usage: node scripts/kono-ashi-days.mjs
// Chooses the families of 「この足、だれの？」 for 今日の家 (public/play/kono-ashi/days.js). Kept are those that can always be told
// apart, whoever lies where, though somebody who only halves the feet each time (never thinking of how anybody sleeps) is certain in
// less than 85 nights of 100. Prints the lines; a day already out must not change, so add at the end only. About half a minute.
import { allPlaces, certain, felt, kinds, lay, mulberry, safeStrokes, shuffle, twitches } from '../public/play/kono-ashi/logic.js';
import { family } from '../public/play/kono-ashi/days.js';

/** Easy ones first, then up and down through the week. */
const CODES = [
  'FOf/3', 'ffonn/3', 'FFf/3', 'Fffn/3', 'FFi/3', 'FNg/3', 'FOfg/4', 'fonng/3', 'FFg/3', 'Ffoi/3', 'FNf/3', 'FFfu/4', 'fnnig/3',
  'Fnfg/3', 'Ffti/3', 'FFfo/4', 'ffnug/3', 'FGf/3', 'FFig/4', 'fffnn/3', 'FOfi/4', 'FFF/4', 'FOfn/4',
];
export function halver(people, strokes, times = 60) {
  const n = allPlaces(people);
  let sure = 0;
  for (let t = 0; t < times; t++) {
    const r = mulberry(t * 77 + 5);
    const owner = lay(people, r);
    let feet = owner.map(() => []);
    const seen = [];
    for (let s = 0; s < strokes; s++) {
      const take = kinds(feet).flatMap((c) => {
        const ids = shuffle(n, r).filter((f) => feet[f].join('') === c.key);
        return ids.slice(0, Math.floor(c.count / 2) + (c.count % 2 && r() < 0.5 ? 1 : 0));
      });
      feet = feet.map((h, f) => [...h, take.includes(f) ? 1 : 0]);
      seen.push(twitches(people, people.map((_, i) => felt(feet.filter((_, f) => owner[f] === i))), s));
    }
    if (certain(people, feet, seen).every(Boolean)) sure++;
  }
  return sure / times;
}
if (process.argv[1]?.endsWith('kono-ashi-days.mjs')) {
  for (const c of CODES) {
    const [code, k] = c.split('/');
    const people = family(code);
    const plan = safeStrokes(people, Array.from({ length: allPlaces(people) }, () => []), [], Number(k))[0];
    const share = halver(people, Number(k));
    if (!plan || share >= 0.85) console.error('not', c, plan, share);
    else console.log(`  ['${code}', ${k}, ${plan[0].take}], // ${Math.round(share * 100)}`);
  }
}
