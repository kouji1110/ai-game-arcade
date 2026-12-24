/* うその道順の決まり。画面のことは、ここでは何も知らない。
   家は6つの部屋。20分で、となりの部屋へ1つだけ動ける（いてもよい）。
     0 部屋    1 物干し台
     2 居間    3 台所
     4 風呂場  5 玄関
   問題: {
     n: 時刻の数, place: 食べた部屋, had: 最後に見た時刻, gone: 無くなっていた時刻,
     me: [時刻ごとの、ほんとうの部屋], who: { だれ: [時刻ごとの部屋] },
     shut: [[部屋, わけ]]（その晩ずっと、いたと言えない部屋）,
     open: [[だれ, 時刻], …]（はじめに分かること。had と gone のほかに）,
     ask: [{ say: [[だれ, はじめ, おわり], …], t: 聞かれる時刻, by: 聞く人 }, …]
   }
   家族は、だれもうそをつかない。あなたのほんとうの道は、あなただけが知っている。 */
export const DOORS = [[1, 2], [0], [0, 3, 4], [2, 5], [2, 5], [3, 4]];
export const canStep = (a, b) => a === b || DOORS[a].includes(b);
/** 部屋から部屋へ、いちばん近い歩数 */
export const FAR = DOORS.map((_, from) => {
  const d = Array(6).fill(-1);
  d[from] = 0;
  const line = [from];
  for (const r of line) for (const q of DOORS[r]) if (d[q] < 0) (d[q] = d[r] + 1), line.push(q);
  return d;
});
export const clock = (t) => `${7 + Math.floor(t / 3)}:${['00', '20', '40'][t % 3]}`;
export const names = (q) => Object.keys(q.who);

/** ほんとうに、その時刻にいっしょの部屋にいた人 */
export const metAt = (q, t) => names(q).filter((w) => q.who[w][t] === q.me[t]);
export const isShut = (q, r) => q.shut.some(([x]) => x === r);
/** そこにいたと言うと、食べたと言うのと同じ */
export const inWindow = (q, t, r) => r === q.place && t > q.had && t < q.gone;
/** ほんとうのことを、そのまま言える時刻か */
export const honest = (q, t) => !inWindow(q, t, q.me[t]) && !isShut(q, q.me[t]);

/** 何回目の質問までに、だれがどこにいたと分かっているか: { だれ: [部屋か null] } */
export function known(q, round) {
  const map = Object.fromEntries(names(q).map((w) => [w, Array(q.n).fill(null)]));
  const put = (w, t) => (map[w][t] = q.who[w][t]);
  for (const w of names(q)) {
    if (q.who[w][q.had] === q.place) put(w, q.had);
    if (q.who[w][q.gone] === q.place) put(w, q.gone);
    for (let t = 0; t < q.n; t++) if (q.who[w][t] === q.me[t]) put(w, t);
  }
  for (const [w, t] of q.open ?? []) put(w, t);
  for (let i = 0; i <= round && i < q.ask.length; i++) for (const [w, a, b] of q.ask[i].say) for (let t = a; t <= b; t++) put(w, t);
  return map;
}
/** 分かっていることから考えて、その人がいたかもしれない部屋: { だれ: [時刻ごとの部屋の集まり] } */
export function maybe(q, round) {
  const k = known(q, round);
  return Object.fromEntries(
    names(q).map((w) => {
      const sets = k[w].map((r, t) => (r !== null ? [r] : [0, 1, 2, 3, 4, 5].filter((x) => x !== q.me[t] && !inWindow(q, t, x) && !(x === q.place && (t === q.had || t === q.gone)))));
      for (let t = 1; t < q.n; t++) sets[t] = sets[t].filter((r) => sets[t - 1].some((p) => canStep(p, r)));
      for (let t = q.n - 2; t >= 0; t--) sets[t] = sets[t].filter((r) => sets[t + 1].some((p) => canStep(r, p)));
      return [w, sets];
    }),
  );
}

/** 言ったことを確かめる。だいじょうぶなら null、だめなら { why, … } */
export function check(q, said, t, r) {
  const met = metAt(q, t);
  if (r !== q.me[t] && met.length) return { why: 'seen', w: met[0] };
  if (inWindow(q, t, r)) return { why: 'window' };
  const shut = q.shut.find(([x]) => x === r);
  if (shut) return { why: 'shut', shut: shut[1], r };
  if (r !== q.me[t]) {
    const w = names(q).find((x) => q.who[x][t] === r);
    if (w) return { why: 'there', w };
  }
  for (let u = 0; u < q.n; u++) {
    if (said[u] === null || said[u] === undefined || u === t) continue;
    if (FAR[said[u]][r] > Math.abs(u - t)) return { why: 'far', u, r };
  }
  return null;
}
/** その人の前では、ほかの答えは言えない（いっしょにいた時刻は、だれでも知っている） */
const fixed = (q, t) => metAt(q, t).length > 0;
/** いま分かっていることだけで、終わりまで道がつながるか */
function joins(q, said, sets) {
  let here = null;
  for (let t = 0; t < q.n; t++) {
    let can = said[t] !== null && said[t] !== undefined ? [said[t]] : fixed(q, t) ? [q.me[t]] : [0, 1, 2, 3, 4, 5].filter((r) => !inWindow(q, t, r) && !isShut(q, r) && (r === q.me[t] || !names(q).some((w) => sets[w][t].length === 1 && sets[w][t][0] === r)));
    if (here) can = can.filter((r) => here.some((p) => canStep(p, r)));
    if (!can.length) return false;
    here = can;
  }
  return true;
}
/** ぜったいにばれないと、いま言いきれる部屋 */
export function sure(q, round, said, t = q.ask[round].t) {
  const sets = maybe(q, round);
  return [0, 1, 2, 3, 4, 5].filter((r) => {
    if (fixed(q, t) && r !== q.me[t]) return false;
    if (inWindow(q, t, r) || isShut(q, r)) return false;
    if (r !== q.me[t] && names(q).some((w) => sets[w][t].includes(r))) return false;
    const next = [...said];
    next[t] = r;
    return joins(q, next, sets);
  });
}
/** 考えて答える人が、どの答えを選んでも、終わりまで行けるか */
export function fair(q, round = 0, said = Array(q.n).fill(null)) {
  if (round >= q.ask.length) return true;
  const t = q.ask[round].t;
  const can = sure(q, round, said);
  return can.length > 0 && can.every((r) => {
    const next = [...said];
    next[t] = r;
    return !check(q, said, t, r) && fair(q, round + 1, next);
  });
}
/** 顔の見えている部屋だけよけて、あとは勘で答える人が、ばれない割合 */
export function luck(q, round = 0, said = Array(q.n).fill(null)) {
  if (round >= q.ask.length) return 1;
  const t = q.ask[round].t;
  const k = known(q, round);
  let can;
  if (honest(q, t)) can = [q.me[t]];
  else can = [0, 1, 2, 3, 4, 5].filter((r) => !inWindow(q, t, r) && !isShut(q, r) && !names(q).some((w) => k[w][t] === r));
  let sum = 0;
  for (const r of can) {
    if (check(q, said, t, r)) continue;
    const next = [...said];
    next[t] = r;
    sum += luck(q, round + 1, next);
  }
  return can.length ? sum / can.length : 0;
}
/** 考えないと落ちる質問が、いくつあるか: 顔は見えていないのに、前後の時刻から考えると、いたと言えない部屋がある */
export function traps(q) {
  const said = Array(q.n).fill(null);
  return q.ask.map((a, i) => {
    const can = sure(q, i, said);
    const k = known(q, i);
    const seem = honest(q, a.t) ? [q.me[a.t]] : [0, 1, 2, 3, 4, 5].filter((r) => !inWindow(q, a.t, r) && !isShut(q, r) && !names(q).some((w) => k[w][a.t] === r) && said.every((s, u) => s === null || FAR[s][r] <= Math.abs(u - a.t)));
    said[a.t] = can[0];
    return seem.some((r) => !can.includes(r));
  });
}
/** 言うことになる部屋が、いくつあるか */
function rooms(q) {
  const said = Array(q.n).fill(null);
  q.ask.forEach((a, i) => (said[a.t] = sure(q, i, said)[0]));
  return new Set(said.filter((r, t) => r !== null && !honest(q, t))).size;
}
/** ひとつの部屋を、答えに何回つかえるか（多いと、同じ部屋を言いつづけるだけの晩になる） */
export function dull(q) {
  const count = (r) => q.ask.filter(({ t }) => (fixed(q, t) ? r === q.me[t] : !inWindow(q, t, r) && !isShut(q, r) && !names(q).some((w) => q.who[w][t] === r))).length;
  return Math.max(...[0, 1, 2, 3, 4, 5].map(count));
}
export const lies = (q) => q.ask.filter((a) => !honest(q, a.t)).length;

/* ---- 問題を作る（scripts/aribai-days.mjs が使う） ---- */
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
/** want: { n, who, place, kara: [からの入れものを置いてきた部屋], clean: [だれも行かなかった部屋], asks, lies, luck: [少, 多] }。できなければ null */
export function draft(want, rnd) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const { n, place } = want;
  const walk = (stay) => {
    const p = [Math.floor(rnd() * 6)];
    while (p.length < n) p.push(rnd() < stay ? p.at(-1) : pick(DOORS[p.at(-1)]));
    return p;
  };
  const had = rnd() < 0.6 ? 0 : 1;
  const gone = n - 1 - (rnd() < 0.7 ? 0 : 1);
  if (gone - had < 3) return null;
  const me = walk(0.3);
  if (!me.some((r, t) => r === place && t > had && t < gone)) return null;
  if (me[had] === place || me[gone] === place) return null;
  // つまみ食いは、1回で
  if (me.lastIndexOf(place) - me.indexOf(place) + 1 !== me.filter((r) => r === place).length) return null;
  if ((want.kara ?? []).some((r) => me.lastIndexOf(r) < me.indexOf(place)) || (want.clean ?? []).some((r) => me.includes(r))) return null;
  const shut = [...(want.kara ?? []).map((r) => [r, 'kara']), ...(want.clean ?? []).map((r) => [r, 'clean'])];
  const q = { n, place, had, gone, me, who: {}, shut, open: [], ask: [] };
  // 聞かれる時刻: うそのいる時刻はぜんぶ
  const bad = me.map((_, t) => t).filter((t) => !honest(q, t));
  if (bad.length < want.lies[0] || bad.length > want.lies[1] || bad.length > want.asks) return null;
  const rest = me.map((_, t) => t).filter((t) => honest(q, t));
  // 家族: 食べているところも、言えない部屋にいるところも、だれも見ていない
  for (const w of want.who) {
    for (let k = 0; k < 60 && !q.who[w]; k++) {
      const p = walk(want.stay ?? 0.5);
      if (p.every((r, t) => !inWindow(q, t, r) && !isShut(q, r) && !(r === me[t] && !honest(q, t)))) q.who[w] = p;
    }
    if (!q.who[w]) return null;
  }
  // 見た人は、1人ずつ。風呂場は、いちどに1人
  const count = (t, r) => want.who.filter((w) => q.who[w][t] === r).length;
  if (count(had, place) !== 1 || count(gone, place) !== 1 || me.some((r, t) => count(t, 4) + (r === 4 ? 1 : 0) > 1)) return null;
  // 言えない部屋へ出入りするところを、同じ部屋にずっといた人に見られていない
  for (let t = 1; t < n; t++) {
    if (me[t] === me[t - 1]) continue;
    const from = !honest(q, t) ? me[t - 1] : !honest(q, t - 1) ? me[t] : null;
    if (from !== null && want.who.some((w) => q.who[w][t] === from && q.who[w][t - 1] === from)) return null;
  }
  const all = Object.fromEntries(want.who.map((w) => [w, q.who[w].map((r) => [r])]));
  if (!joins(q, Array(n).fill(null), all)) return null;
  for (let k = 0; k < 12; k++) {
    q.ask = talk(q, want, rnd, bad, rest);
    if (!q.ask) continue;
    const l = luck(q);
    if (l > 0 && l >= want.luck[0] && l <= want.luck[1] && fair(q) && fits(q, want)) return q;
  }
  return null;
}
function fits(q, want) {
  const hard = traps(q);
  const n = hard.filter(Boolean).length;
  return dull(q) <= (want.dull ?? 9) && n >= (want.traps ?? 0) && n <= (want.most ?? 9) && (n < 2 || hard.lastIndexOf(true) >= hard.length - 2) && q.ask.filter((a) => fixed(q, a.t)).length <= 1 && (want.lies[1] < 3 || lies(q) < 3 || rooms(q) > 1);
}
/** だれが、いつ、何を話して、どの時刻を聞くか */
function talk(q, want, rnd, bad, rest) {
  const { n, me, place, had, gone } = q;
  const pull = (a) => a.splice(Math.floor(rnd() * a.length), 1)[0];
  const left = [...rest];
  const bag = [...bad];
  while (bag.length < want.asks && left.length) bag.push(pull(left));
  // 順番は、行ったり来たり
  const order = [];
  while (bag.length) order.push(pull(bag));
  if (order.length > 2 && order.every((t, i) => !i || t > order[i - 1])) return null;
  // 同じ部屋にいた続きを、ひとつの話にする
  const runs = [];
  for (const w of want.who) for (let a = 0; a < n; ) {
    const r = q.who[w][a];
    let b = a;
    while (b + 1 < n && q.who[w][b + 1] === r) b++;
    if (!(a === b && (r === me[a] || (r === place && (a === had || a === gone))))) runs.push([w, a, b]);
    a = b + 1;
  }
  const ask = [];
  for (const t of order) {
    const say = [];
    const many = 1 + (rnd() < (want.talk ?? 0.5) ? 1 : 0);
    for (let i = 0; i < many && runs.length; i++) say.push(pull(runs));
    if (!say.length && (!ask.length || order.length < 4)) return null;
    if (!say.length && ask.some((a) => !a.say.length)) return null;
    ask.push({ say, t, by: want.who[Math.floor(rnd() * want.who.length)] });
  }
  return ask;
}
/** ほんとうの家族を相手に、ここから先を答えきれるか */
export function solvable(q, round, said) {
  if (round >= q.ask.length) return true;
  const t = q.ask[round].t;
  return [0, 1, 2, 3, 4, 5].some((r) => {
    if (check(q, said, t, r)) return false;
    const next = [...said];
    next[t] = r;
    return solvable(q, round + 1, next);
  });
}
/** 前に言ったことから考えて、その時刻に、いたと言える部屋（だれがいたかは、数えない） */
export const reach = (q, said, t) =>
  [0, 1, 2, 3, 4, 5].filter((r) => !inWindow(q, t, r) && !isShut(q, r) && said.every((s, u) => s === null || s === undefined || u === t || FAR[s][r] <= Math.abs(u - t)));
/** ばれたときに、どの質問までもどればよいか。もどったあとの said もいっしょに */
export function backTo(q, round, said) {
  const s = [...said];
  for (let i = round; ; i--) {
    s[q.ask[i].t] = null;
    if (i === 0 || solvable(q, i, s)) return { round: i, said: s };
  }
}
