/**
 * 「妹が勝つすごろく」の問題を作る: public/play/imouto-sugoroku/stages.js（12局）と days.js（毎日の問題）。
 *   node scripts/sugoroku-days.mjs          12局と、毎日の問題を、はじめから（1分ほど）
 *   node scripts/sugoroku-days.mjs --more   おまけの紙「ごはんだよ」（more.js）だけ
 *   node scripts/sugoroku-days.mjs --from=N 毎日の問題の、N 番めからを作りなおす（まだ出ていない日だけ。0 が 2026-12-25）
 *   node scripts/sugoroku-days.mjs --add=N  毎日の問題を、うしろに N 日ぶん足す（出たあとの日は変えない）
 * 出目をくじで決め、カードの置き方をぜんぶためして、勝てる置き方の割合が決めた幅に入るものだけを残す。
 */
import { existsSync, writeFileSync } from 'node:fs';
import { cardWord, mulberry, run, solve, wins } from '../public/play/imouto-sugoroku/logic.js';

const DIR = 'public/play/imouto-sugoroku';
/** 出やすい目。妹は小さい目ばかり。部長は、ゆっくり歩くのに、なぜか大きい目 */
const HAND = { imo: [1, 1, 2, 2, 2, 3, 3, 4], ani: [3, 4, 4, 5, 5, 6, 2], jii: [1, 2, 3, 4, 5, 6], haha: [2, 3, 3, 4, 5, 6, 1], bucho: [4, 5, 5, 6, 6, 3] };
/** who, n, cards, wants（妹の「1番」のほか）, 勝てる割合 [下, 上], 印刷ずみのマスの数 */
const S = [
  { who: ['imo', 'ani'], n: 11, cards: ['b4'], wants: [], share: [0.2, 0.31] },
  { who: ['imo', 'ani'], n: 13, cards: ['f3', 'z'], wants: [], share: [0.02, 0.09] },
  { who: ['imo', 'ani', 'jii'], n: 14, cards: ['b3', 'z', 'z'], wants: [['jii', 'rest']], share: [0.01, 0.05] },
  { who: ['imo', 'ani', 'haha'], n: 15, cards: ['f3', 'b3', 'b5'], wants: [['ani', 'notlast']], share: [0.006, 0.025] },
  { who: ['imo', 'jii', 'bucho'], n: 16, cards: ['f4', 'b3', 'z', 'z'], wants: [['bucho', 'last'], ['jii', 'rest']], share: [0.002, 0.012] },
  { who: ['imo', 'ani', 'haha'], n: 16, cards: ['s', 'f3', 'b2'], wants: [['haha', 'noback']], share: [0.005, 0.02] },
  { who: ['imo', 'ani', 'jii'], n: 17, cards: ['x', 'z', 'b3'], wants: [['ani', 'notlast']], share: [0.004, 0.018] },
  { who: ['imo', 'haha', 'bucho'], n: 17, cards: ['f3', 'f3', 's', 'z'], wants: [['bucho', 'last'], ['haha', 'go']], share: [0.001, 0.006] },
  { who: ['imo', 'ani', 'jii', 'haha'], n: 18, cards: ['x', 'b4', 'z'], wants: [['imo', 'behind'], ['jii', 'rest']], share: [0.002, 0.012], fixed: 2 },
  { who: ['imo', 'ani', 'jii', 'bucho'], n: 18, cards: ['f5', 'b3', 's', 'z'], wants: [['ani', 'notlast'], ['bucho', 'last']], share: [0.0006, 0.004], fixed: 1 },
  { who: ['imo', 'ani', 'haha', 'bucho'], n: 19, cards: ['x', 's', 'f3', 'b2'], wants: [['imo', 'behind'], ['haha', 'noback'], ['ani', 'notlast']], share: [0.0004, 0.003] },
  { who: ['imo', 'ani', 'jii', 'haha', 'bucho'], n: 20, cards: ['x', 's', 'f4', 'b3'], wants: [['imo', 'behind'], ['jii', 'many', 6], ['haha', 'go'], ['bucho', 'last']], share: [0.0001, 0.0015], fixed: 2 },
];
/** おまけ「ごはんだよ」: どれも「みんな、ここへ」が要る */
const MORE = [
  { who: ['imo', 'ani'], n: 13, cards: ['w', 'f3'], wants: [], share: [0.01, 0.06], need: 'w' },
  { who: ['imo', 'ani', 'jii'], n: 15, cards: ['w', 'z', 'b2'], wants: [['jii', 'rest']], share: [0.004, 0.02], need: 'w' },
  { who: ['imo', 'jii', 'haha'], n: 16, cards: ['w', 'f3', 's'], wants: [['imo', 'behind'], ['haha', 'noback']], share: [0.002, 0.012], need: 'w' },
  { who: ['imo', 'ani', 'haha', 'bucho'], n: 18, cards: ['w', 'w', 'f4', 'b3'], wants: [['imo', 'behind'], ['ani', 'notlast'], ['bucho', 'last']], share: [0.0006, 0.004], need: 'w' },
];

function deal(spec, rnd) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const rolls = spec.who.map((w) => {
    const r = Array.from({ length: 8 }, () => pick(HAND[w]));
    return r;
  });
  const fixed = {};
  for (let i = 0; i < (spec.fixed ?? 0); i++) fixed[2 + Math.floor(rnd() * (spec.n - 3))] = pick(['z', 'f2', 'b2', 'b3', 'f3']);
  return { n: spec.n, who: spec.who, rolls, cards: spec.cards, ...(Object.keys(fixed).length ? { fixed } : {}), wants: [['imo', spec.wants.some((w) => w[1] === 'behind') ? 'behind' : 'rank', 1], ...spec.wants.filter((w) => w[1] !== 'behind')] };
}
/** ふらずに見ただけで決まらず、どのカードにも仕事がある問題だけ */
function good(q, share, need) {
  if (q.fixed && Object.keys(q.fixed).some((s) => Number(s) >= q.n)) return null;
  // 当てずっぽうで先に見当をつける（遅い全数の前に）
  const { all, found } = solve(q);
  const k = found.length / all;
  if (k < share[0] || k > share[1]) return null;
  // どのカードにも、使いみちがある: 答えの中に、そのカードにだれかが止まるものがある
  const work = (put) => {
    const r = run(q, put);
    const hit = new Set(r.log.flatMap((l) => l.steps.filter((s) => s.by !== 'roll').map((s) => s.from)));
    return Object.keys(put).filter((s) => hit.has(Number(s))).length;
  };
  const best = found.map((put) => ({ put, w: work(put), t: run(q, put).log.length })).sort((a, b) => b.w - a.w || a.t - b.t)[0];
  if (best.w < Math.min(q.cards.length, 3)) return null;
  // そのカードを、だれも止まらない所へ捨てても勝てる紙は、いらない: 見つかった貼り方の全部で、だれかを呼んでいる
  if (need && !found.every((put) => run(q, put).log.some((l) => l.steps.some((s) => s.by === need && s.came.length)))) return null;
  // 1枚も貼らないと、妹は1番になれない
  if (run(q, {}).rank[0] === 1) return null;
  const rounds = Math.max(...run(q, best.put).log.map((l) => l.round));
  if (rounds > 9) return null;
  return { ...q, a: best.put, ways: found.length, of: all };
}
export function make(spec, seed) {
  const rnd = mulberry(seed);
  for (let i = 0; i < 4000; i++) {
    const g = good(deal(spec, rnd), spec.share, spec.need);
    if (g) return g;
  }
  throw new Error(`no puzzle: ${JSON.stringify(spec)}`);
}
const line = (g) => `  ${JSON.stringify(g)},`;
const write = (file, name, list, head) => writeFileSync(`${DIR}/${file}`, `/* ${head}\n   scripts/sugoroku-days.mjs が書く。手で直さない。a は部長の知っている答え、ways / of は勝てる置き方と、ぜんぶの置き方 */\nexport const ${name} = [\n${list.map(line).join('\n')}\n];\n`);

/** 毎日の問題の顔ぶれと望みも、くじで */
function daySpec(rnd, d) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const rest = ['ani', 'jii', 'haha', 'bucho'].sort((a, b) => a.localeCompare(b));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const m = rnd() < 0.6 ? 2 : 3;
  const order = ['imo', 'ani', 'jii', 'haha', 'bucho'];
  const who = ['imo', ...rest.slice(0, m)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const wish = { ani: ['notlast', 'go', 'noback'], jii: ['rest', 'many', 'go'], haha: ['noback', 'go', 'notlast', 'rest'], bucho: ['last'] };
  const wants = who.slice(1).filter(() => rnd() < 0.8).slice(0, 2).map((w) => { const k = pick(wish[w]); return k === 'many' ? [w, k, 5] : [w, k]; });
  if (!wants.length) wants.push([who[1], who[1] === 'bucho' ? 'last' : pick(wish[who[1]])]);
  if (rnd() < 0.3) wants.push(['imo', 'behind']);
  const cards = [pick(['f3', 'f4', 'f2']), pick(['b3', 'b2', 'b4']), pick(d >= 2 ? ['z', 'z', 's', 'x', 'w', 'w'] : ['z', 'z', 's', 'x']), ...(rnd() < 0.45 ? [pick(['z', 'x', 's'])] : [])];
  return { who, n: 14 + Math.floor(rnd() * 4), cards, wants, share: [0.0015, 0.014], fixed: rnd() < 0.4 ? 1 : 0 };
}
function days(from, count) {
  const out = [];
  for (let d = from; d < from + count; d++) {
    let g = null;
    for (let t = 0; !g; t++) {
      const rnd = mulberry(7001 * (d + 1) + t);
      const spec = daySpec(rnd, d);
      for (let i = 0; i < 60 && !g; i++) g = good(deal(spec, rnd), spec.share);
    }
    out.push(g);
  }
  return out;
}
const args = process.argv.slice(2);
const from = Number(args.find((a) => a.startsWith('--from='))?.slice(7) ?? 0);
const add = Number(args.find((a) => a.startsWith('--add='))?.slice(6) ?? 0);
if (args.includes('--more')) {
  const list = MORE.map((s, i) => { const t = Date.now(); const g = make(s, 400 + i * 17); console.log(i + 1, g.ways, '/', g.of, (g.ways / g.of).toFixed(5), JSON.stringify(g.a), `${Date.now() - t}ms`); return g; });
  write('more.js', 'MORE', list, 'おまけの紙「ごはんだよ」。');
} else if (from) {
  const { DAYS } = await import(`../${DIR}/days.js`);
  write('days.js', 'DAYS', [...DAYS.slice(0, from), ...days(from, DAYS.length - from)], '毎日の問題。12月25日が、はじめ。');
} else if (add && existsSync(`${DIR}/days.js`)) {
  const { DAYS } = await import(`../${DIR}/days.js`);
  write('days.js', 'DAYS', [...DAYS, ...days(DAYS.length, add)], '毎日の問題。12月25日が、はじめ。');
} else {
  const stages = S.map((s, i) => { const t = Date.now(); const g = make(s, 90 + i * 17); console.log(i + 1, g.ways, '/', g.of, (g.ways / g.of).toFixed(5), JSON.stringify(g.a), g.cards.map(cardWord).join('・'), `${Date.now() - t}ms`); return g; });
  write('stages.js', 'STAGES', stages, '12局。');
  if (!args.includes('--stages')) write('days.js', 'DAYS', days(0, 120), '毎日の問題。12月25日が、はじめ。');
}
if (!wins) process.exit(1);
