// 「予約は5名様です」を何百回も自動で遊ばせて、つり合いを見る。
//   node scripts/yoyaku-sim.mjs [--n=200] [--place=eki] [--dir=public/play/yoyaku-gomei]
// 遊ぶ人の動き方は3つ:
//   だまる     … 何も言わず、票はでたらめに入れる（相手の6人だけの強さ）
//   考える     … 画面で見えることだけから考え、いちばんあやしい人を、いちばん効くわけで言い、その人に入れる
//   たぬき     … たぬきの役で、だまったまま票だけそろえる
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const best = (p, ok) => p.reduce((m, v, x) => (ok(x) && (m < 0 || v > p[m]) ? x : m), -1);

/** 1回ぶん。how: 'quiet' | 'think' | 'foe'。wob は、遊ぶ人のまよい（別のでたらめ） */
export function playOnce(L, { seed, how, wob = 0, ...setup }) {
  const { YOU } = L;
  const my = L.rngOf((seed * 7919 + wob * 104729 + 17) >>> 0);
  const g = L.newGame({ seed, want: how === 'foe' ? 'tanuki' : 'human', ...setup });
  const role = g.roles[YOU];
  const others = () => L.living(g).filter((x) => x !== YOU);
  const any = (list) => list[Math.floor(my() * list.length)];
  L.firstNight(g, role === 'nose' ? any(others()) : null);
  const run = { g, spoke: 0, votes: [] };
  // 自分の役で知っていることと、みんなが聞いたことから
  const mind = () => L.belief(g, YOU).map((v) => v + my() * 0.12);
  const talk = () => {
    if (!g.alive[YOU] || how !== 'think') return;
    const told = new Set(g.ev.filter((e) => e.k === 'nose' && e.s === YOU).flatMap((e) => e.res.map((r) => r.x)));
    const news = g.sniffed.filter((r) => !told.has(r.x) && g.alive[r.x]);
    run.spoke += 1;
    if (role === 'nose' && news.length && (told.size || news.some((r) => r.t) || g.day > 1)) return L.youClaim(g, news.map(({ x, t }) => ({ x, t })));
    const p = mind();
    const x = best(p, (y) => y !== YOU && g.alive[y]);
    const r = L.reasons(g, YOU, x, 1, { as: 'crowd', min: 0.004 })[0] ?? null;
    if (p[x] < 0.42 && !r) return null;
    return L.youSuspect(g, x, r?.id ?? null);
  };
  while (!g.over && g.day < 9) {
    L.clue(g);
    L.order(g).forEach((i, k) => { if ([2, 5].includes(k)) talk(); L.speak(g, i); L.rest?.(g); });
    talk();
    const p = mind();
    const pal = role === 'tanuki' ? L.tanukis(g).find((x) => x !== YOU) : -1;
    const mine = !g.alive[YOU] ? null : how === 'quiet' ? any(others()) : how === 'foe' ? L.voteOf(g, YOU) : best(p, (y) => y !== YOU && y !== pal && g.alive[y]);
    if (mine !== null) run.votes.push(g.roles[mine] === 'tanuki');
    const r = L.vote(g, mine);
    if (r.top.length === 1) L.bathe(g, r.top[0], r.votes);
    if (g.over) break;
    L.night(g, g.alive[YOU] ? (role === 'nose' ? L.sniffTarget(g, YOU) : role === 'watch' ? L.watchTarget(g, YOU) : role === 'tanuki' ? L.huntTarget(g) : null) : null);
  }
  run.won = g.over === 'people' ? role !== 'tanuki' : role === 'tanuki' && g.over === 'tanuki';
  return run;
}
export const rate = (list, f) => list.filter(f).length / list.length;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = resolve(arg('dir', 'public/play/yoyaku-gomei'));
  const n = Number(arg('n', 200));
  const L = await import(pathToFileURL(`${dir}/logic.js`));
  const { PLACES } = await import(pathToFileURL(`${dir}/words.js`));
  // --tune='{"dull":0.5}' で、つり合いの数をためす
  Object.assign(L.TUNE, JSON.parse(arg('tune', '{}')));
  const pc = (v) => `${Math.round(v * 100)}%`.padStart(4);
  for (const place of arg('place', 'ryokan,eki').split(',')) {
    const t0 = performance.now();
    const all = Object.fromEntries(['quiet', 'think', 'foe'].map((how) => [how, Array.from({ length: n }, (_, k) => playOnce(L, { seed: k * 131 + 7, how, place, minds: PLACES[place].minds ?? L.MINDS }))]));
    const by = (role) => all.think.filter((r) => r.g.roles[0] === role);
    console.log(`${place}: だまる ${pc(rate(all.quiet, (r) => r.won))}  考える ${pc(rate(all.think, (r) => r.won))}（人${pc(rate(by('plain'), (r) => r.won))} 鼻${pc(rate(by('nose'), (r) => r.won))} 番${pc(rate(by('watch'), (r) => r.won))}）  たぬき ${pc(rate(all.foe, (r) => r.won))}  ${Math.round((performance.now() - t0) / n / 3)}ms/回`);
    // 言ったことと、票
    let named = 0;
    let turned = 0;
    let votes = 0;
    for (const { g } of [...all.quiet, ...all.think]) for (const e of g.ev) {
      if (e.k !== 'vote' || e.s === 0) continue;
      votes += 1;
      const said = g.log.filter((l) => l.s === e.s && l.day === e.day && ['suspect', 'agree', 'still', 'doubt', 'expose'].includes(l.act)).at(-1);
      if (!said) continue;
      named += 1;
      if (said.x !== e.x) turned += 1;
    }
    console.log(`  票${votes}のうち、その日に名を言った人の票${named}、言ったこととちがう票${turned}（${pc(turned / named)}）、1回の票あたり${(turned / (votes / 5)).toFixed(2)}人。平均${(all.think.reduce((s, r) => s + r.g.day, 0) / n).toFixed(1)}日`);
  }
}
