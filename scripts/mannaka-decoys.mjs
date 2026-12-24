/**
 * 「まんなかの字」: chooses the five wrong characters of every puzzle, and the order in which its four characters are uncovered.
 * With one character showing, about four of the six candidates make a word; with two, two; with three only the answer is left.
 * So the player gains by daring, and nobody can be right "by another word": what does not fit is not in the dictionary.
 *
 * The words come from the IPA dictionary inside kuromoji, which is not part of this repository:
 *   mkdir -p /tmp/kuro && cd /tmp/kuro && npm init -y && npm i kuromoji
 *   node scripts/mannaka-decoys.mjs && node scripts/game-letters.mjs mannaka-no-ji
 * Read the printed list before publishing: a word that exists but is missing from the dictionary goes into REAL.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const HOME = `${process.env.KUROMOJI ?? '/tmp/kuro'}/node_modules/kuromoji`;
const FILE = 'public/play/mannaka-no-ji/puzzles.js';
/** Words people know (or would argue for) that the dictionary does not list. */
const REAL = ['歌本', '親会', '当号', '金種', '満意', '優長', '青陽', '用物', '民命', '地大'];
const SLOTS = /** @type {const} */ (['top', 'left', 'right', 'bottom']);
const EVERYDAY = 5200; // the lower the cost, the more common the word
const KNOWN = 6900;

const kuromoji = createRequire(import.meta.url)(HOME);
const tokenizer = await new Promise((done, fail) => kuromoji.builder({ dicPath: `${HOME}/dict` }).build((/** @type {any} */ e, /** @type {any} */ t) => (e ? fail(e) : done(t))));
const trie = tokenizer.viterbi_builder.trie;
const words = tokenizer.token_info_dictionary;
const seen = new Map();
/** Is it a word at all, and how common (Infinity: known, but not as a plain noun)? */
function look(/** @type {string} */ w) {
  if (seen.has(w)) return seen.get(w);
  const r = { any: REAL.includes(w), cost: Infinity };
  for (const hit of trie.commonPrefixSearch(w)) {
    if (hit.k !== w) continue;
    for (const id of words.target_map[hit.v] ?? []) {
      const [, kind, sort] = words.getFeatures(id).split(',');
      if (kind === '名詞' && ['固有名詞', '数', '接尾', '非自立', '代名詞'].includes(sort)) continue;
      r.any = true;
      if (kind === '名詞' || kind === '副詞') r.cost = Math.min(r.cost, words.dictionary.getShort(id + 4));
    }
  }
  seen.set(w, r);
  return r;
}
const box = { window: /** @type {any} */ ({}) };
runInNewContext(readFileSync(FILE, 'utf8'), box);
/** @type {any[]} */
const puzzles = box.window.PUZZLES;
const word = (/** @type {any} */ p, /** @type {string} */ s, /** @type {string} */ c) => (s === 'top' || s === 'left' ? p[s][0] + c : c + p[s][0]);
const orders = SLOTS.flatMap((a) => SLOTS.flatMap((b) => SLOTS.flatMap((c) => (new Set([a, b, c]).size === 3 ? [[a, b, c, SLOTS.find((d) => ![a, b, c].includes(d))]] : []))));
/** The characters that are answers or neighbours somewhere: a list that does not change when the decoys do. */
const pool = [...new Set(puzzles.flatMap((p) => [p.c, ...SLOTS.map((s) => p[s][0])]))];

const lines = puzzles.map((p) => {
  const all = pool.filter((c) => c !== p.c && !SLOTS.some((s) => p[s][0] === c)).map((c) => ({ c, at: Object.fromEntries(SLOTS.map((s) => [s, look(word(p, s, c))])) }));
  let best = /** @type {any} */ (null);
  for (const o of orders) {
    /** @type {any[]} */
    const out = [];
    const cost = (/** @type {any} */ x, /** @type {number} */ i) => x.at[o[i]].cost;
    const none = (/** @type {any} */ x, /** @type {number} */ i) => !x.at[o[i]].any;
    let score = 0;
    const take = (/** @type {number} */ n, /** @type {(x: any) => boolean} */ ok, /** @type {(x: any) => number} */ worth) => {
      for (const x of all.filter((y) => !out.includes(y) && ok(y)).sort((a, b) => worth(b) - worth(a)).slice(0, n)) {
        out.push(x);
        score += worth(x);
      }
    };
    take(1, (x) => cost(x, 0) <= KNOWN && cost(x, 1) <= KNOWN && none(x, 2), (x) => 12000 - cost(x, 0) - cost(x, 1));
    take(3 - out.length, (x) => cost(x, 0) <= EVERYDAY && none(x, 1), (x) => 6000 - cost(x, 0));
    take(5 - out.length, (x) => none(x, 0) && [1, 2].some((i) => cost(x, i) <= KNOWN) && [1, 2].some((i) => none(x, i)), (x) => 6000 - Math.min(cost(x, 1), cost(x, 2)));
    // Four that fit the first character, two that fit the first two: that is what makes it a wager.
    score += out.filter((x) => !none(x, 0)).length * 9000 + out.filter((x) => !none(x, 0) && !none(x, 1)).length * 5000 - (5 - out.length) * 9000;
    if (!best || score > best.score) best = { score, o, out };
  }
  if (best.out.length < 5) throw new Error(`${p.c}: only ${best.out.length}`);
  const fits = Object.fromEntries(best.out.map((/** @type {any} */ x) => [x.c, best.o.filter((/** @type {string} */ s) => x.at[s].any).map((/** @type {string} */ s) => s[0]).join('')]));
  console.log(p.c, best.o.map((/** @type {string} */ s) => word(p, s, p.c)).join(' '), '|', best.out.map((/** @type {any} */ x) => `${x.c}:${best.o.map((/** @type {string} */ s) => (x.at[s].any ? word(p, s, x.c) : '－')).join(' ')}`).join(' / '));
  const j = JSON.stringify;
  return `  { c: ${j(p.c)}, lv: ${p.lv}, ${SLOTS.map((s) => `${s}: [${j(p[s][0])}, ${j(p[s][1])}]`).join(', ')}, order: ${j(best.o.map((/** @type {string} */ s) => s[0]).join(''))}, decoys: ${j(Object.keys(fits))}, fits: ${j(fits)} },`;
});
writeFileSync(
  FILE,
  `// まんなかの字: 全${puzzles.length}問。top/left は「字+中心」、right/bottom は「中心+字」。よみは二字熟語全体。
// order は字をめくる順（t 上・l 左・r 右・b 下）、fits は候補の字が熟語になる所。decoys・order・fits は scripts/mannaka-decoys.mjs が選ぶ。
window.PUZZLES = [\n${lines.join('\n')}\n];\n`,
);
