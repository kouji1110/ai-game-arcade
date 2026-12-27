/**
 * What one house rule does in 大富豪, measured: prints `EFFECT` of src/lib/daifugo-rules.ts (four players, two jokers,
 * the exchange of cards and that one rule). `node scripts/ts.mjs scripts/daifugo-effect.mts` (about a minute; N=5000 for a look,
 * BOLD=1 with players who never keep a strong card back).
 */
import { dice, evening, type RuleId } from '../src/lib/daifugo.ts';

const N = Number(process.env.N ?? 16000);
const IDS: RuleId[] = ['kakumei', 'hachi', 'jback', 'supe3', 'kaidan', 'shibari', 'miyako', 'hansoku', 'five', 'seven', 'ten', 'reverse', 'ambulance', 'storm', 'bomber'];
const measure = (rules: RuleId[]) => {
  const t = evening({ players: 4, jokers: 2, rules: new Set(rules), bold: process.env.BOLD === '1' }, N, dice(2027));
  return `{ up: ${Math.round((t.up / N) * 100)}, keep: ${Math.round((t.keep / N) * 100)}, laid: ${Math.round(t.laid / N)} }`;
};
console.log(`  koukan: ${measure([])}, // without the exchange`);
console.log(`  base: ${measure(['koukan'])},`);
for (const id of IDS) console.log(`  ${id}: ${measure(['koukan', id])},`);
