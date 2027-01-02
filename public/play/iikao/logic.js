/*
 * みんなにいい顔: 決まりだけ。画面のことは何も知らない。
 *
 * 公約には2つの向きがある（+1 と -1）。生徒は公約ごとに、+1 がいい・-1 がいい・気にしていない（0）。
 * 1人に話すと、その公約を気にしている友だちどうしを伝わっていく。気にしていない人の所で止まる。
 *   おしゃべり: 気にしていなくても伝える。  新聞部: 聞いたら、全員に知らせる。
 * 氷室さん（全校だけ）: 自分では何も約束しない。あなたが2人に話したあと、あなたの公約をそのまま、いちばん困る1人に話す。
 *   言うことがなければ、つぎの1人のあとにもう一度来る。話すのは1回だけ。
 * いいと思った数が、いやだと思った数より多ければ、あなたに1票。同じ公約の両方の向きを聞いた人は、もう入れない。
 */
export function rng(seed) {
  let a = (seed * 48271 + 11) % 2147483647 || 1;
  return () => ((a = (a * 48271) % 2147483647) / 2147483647);
}
/** n: 1列の人数、kinds: 公約の数、talks: 話せる回数、rival: 何人めのあとに氷室さんが話すか、press: 新聞部、chat: おしゃべり */
export const STAGES = [
  { name: 'クラスの推せん', n: 3, kinds: 2, talks: 2, press: 0, chat: 0, seed: 1 },
  { name: '学年の代表', n: 4, kinds: 3, talks: 3, press: 0, chat: 1, seed: 1 },
  { name: '生徒会長選挙', n: 5, kinds: 3, talks: 4, rival: 2, press: 1, chat: 1, seed: 1 },
];
export const need = (b) => Math.floor(b.n * b.n / 2) + 1;

export function board(stage, seed) {
  const { n, kinds, press, chat } = stage;
  const rnd = rng(seed * 101 + n);
  const size = n * n;
  const edges = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    if (x < n - 1 && rnd() < 0.82) edges.push([i, i + 1]);
    if (y < n - 1 && rnd() < 0.82) edges.push([i, i + n]);
  }
  const near = Array.from({ length: size }, () => []);
  for (const [a, b] of edges) { near[a].push(b); near[b].push(a); }
  // 気にしている人は、友だちどうしでかたまる。その中で、意見はときどき割れる
  const mind = Array.from({ length: size }, () => Array(kinds).fill(0));
  for (let k = 0; k < kinds; k++) {
    const groups = n === 3 ? 2 : n === 4 ? 2 + (rnd() < 0.5 ? 1 : 0) : 3 + (rnd() < 0.5 ? 1 : 0);
    // となりのグループは、反対の向きがいい
    const first = rnd() < 0.5 ? 1 : -1;
    for (let g = 0; g < groups; g++) {
      const side = g % 2 ? -first : first;
      const long = 2 + Math.floor(rnd() * (n - 0.5));
      const from = Math.floor(rnd() * size), list = [from];
      for (let i = 0; i < 20 && list.length < long; i++) {
        const next = near[list[Math.floor(rnd() * list.length)]];
        const to = next[Math.floor(rnd() * next.length)];
        if (to !== undefined && !list.includes(to)) list.push(to);
      }
      for (const i of list) if (!mind[i][k]) mind[i][k] = rnd() < 0.85 ? side : -side;
    }
  }
  const role = Array(size).fill('');
  for (const [what, count] of [['press', press], ['chat', chat]]) for (let c = 0; c < count;) {
    const i = Math.floor(rnd() * size);
    if (!role[i] && near[i].length > 2) { role[i] = what; c++; } else if (near.every((x, j) => role[j] || x.length < 3)) break;
  }
  return { n, kinds, near, edges, mind, role, size };
}
export const fresh = (b) => ({ heard: Array.from({ length: b.size }, () => Array(b.kinds).fill(0)), liar: Array(b.size).fill(false), told: [] });

/** だれから、どの順で伝わるか: [[生徒, だれから（-1 はあなたか新聞）], …] を、1歩ずつ */
export function spread(b, from, k) {
  const steps = [[[from, -1]]], seen = new Set([from]);
  let printed = false;
  while (steps.at(-1).length) {
    const next = [];
    for (const [i] of steps.at(-1)) {
      if (b.role[i] === 'press' && !printed) {
        printed = true;
        for (let j = 0; j < b.size; j++) if (!seen.has(j)) { seen.add(j); next.push([j, -1]); }
      }
      if (!b.mind[i][k] && b.role[i] !== 'chat') continue;
      for (const j of b.near[i]) if (!seen.has(j)) { seen.add(j); next.push([j, i]); }
    }
    steps.push(next);
  }
  return steps.slice(0, -1);
}
/** heard: 1 なら +1 の向き、2 なら -1 の向き、3 なら両方 */
export function tell(b, st, from, k, side) {
  const steps = spread(b, from, k);
  for (const [i] of steps.flat()) {
    st.heard[i][k] |= side > 0 ? 1 : 2;
    if (st.heard[i][k] === 3) st.liar[i] = true;
  }
  st.told.push({ from, k, side });
  return steps;
}
/** 1 あなたに入れる、0 まだ決めていない（当日はライバルに入れる）、-1 いやだ */
export function vote(b, st, i) {
  if (st.liar[i]) return -1;
  let sum = 0;
  for (let k = 0; k < b.kinds; k++) if (st.heard[i][k]) sum += b.mind[i][k] * (st.heard[i][k] === 1 ? 1 : -1);
  return Math.sign(sum);
}
export const votes = (b, st) => Array.from({ length: b.size }, (_, i) => vote(b, st, i)).filter((v) => v > 0).length;
const copy = (st) => ({ heard: st.heard.map((h) => [...h]), liar: [...st.liar], told: [...st.told], spoken: !!st.spoken });
/** いま話しおわったところで、氷室さんが来るか */
export const comes = (st, stage) => !!stage.rival && !st.spoken && st.told.length >= stage.rival && st.told.length < stage.talks;
/**
 * 氷室さんの番。あなたがもうした約束を、票がいちばんへる1人に話す。へらせる人がいなければ null（何も言えない）。
 * 同じだけへるなら、少ない人に伝わるほう（大さわぎはしない人）。
 */
export function rival(b, st) {
  const now = votes(b, st);
  let best = null;
  for (const t of st.told) for (let i = 0; i < b.size; i++) {
    const s = copy(st), reach = tell(b, s, i, t.k, t.side).flat().length, v = votes(b, s);
    if (v < now && (!best || v < best.votes || (v === best.votes && reach < best.reach))) best = { from: i, k: t.k, side: t.side, votes: v, reach };
  }
  return best;
}
/** あなたが話し、番なら氷室さんも話したあと */
export function after(b, st, stage, t) {
  const s = copy(st);
  tell(b, s, t.from, t.k, t.side);
  const mine = votes(b, s), r = comes(s, stage) ? rival(b, s) : null, said = copy(s);
  if (r) { const told = s.told; s.told = []; tell(b, s, r.from, r.k, r.side); s.told = told; s.spoken = true; }
  return { st: s, said, mine, rival: r, votes: votes(b, s) };
}

/** 両方の向きを約束した公約の数 */
export const doubles = (told) => new Set(told.filter((t) => told.some((u) => u.k === t.k && u.side !== t.side)).map((t) => t.k)).size;

/** ちがう結果になる話し方だけ: だれから始めても同じ所へ伝わるなら、1つにまとめる */
export function moves(b) {
  const out = new Map();
  for (let k = 0; k < b.kinds; k++) for (let i = 0; i < b.size; i++) {
    const reach = spread(b, i, k).flat().map(([j]) => j).sort((p, q) => p - q);
    if (!reach.some((j) => b.mind[j][k])) continue;
    for (const side of [1, -1]) { const id = `${k}:${side}:${reach.join()}`; if (!out.has(id)) out.set(id, { from: i, k, side }); }
  }
  return [...out.values()];
}
/** 氷室さんのいる選挙を、全部の話し方でためす（2人 → 氷室さん → 1人 → まだなら氷室さん → 1人）。hit: 氷室さんに票をへらされたうえで勝った数 */
export function solveRival(b, stage) {
  const all = moves(b), goal = Math.floor(b.size / 2) + 1, N = b.size;
  const sets = all.map((m) => { const a = new Uint8Array(N * b.kinds); for (const [i] of spread(b, m.from, m.k).flat()) a[i * b.kinds + m.k] = m.side > 0 ? 1 : 2; return a; });
  const out = { best: 0, clean: 0, wins: 0, honest: 0, hit: 0, quiet: 0, rate: 0, way: null, goal, moves: all.length };
  let tried = 0;
  const poll = (h, p) => {
    let n = 0;
    for (let i = 0; i < N; i++) {
      let sum = 0;
      for (let k = 0; k < b.kinds; k++) {
        const j = i * b.kinds + k, x = h[j] | p[j];
        if (x === 3) { sum = -9; break; }
        if (x) sum += x === 1 ? b.mind[i][k] : -b.mind[i][k];
      }
      if (sum > 0) n++;
    }
    return n;
  };
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const two = after(b, after(b, fresh(b), stage, all[i]).st, stage, all[j]).st;
    for (const third of all) {
      const three = after(b, two, stage, third).st, h = three.heard.flat();
      for (let q = 0; q < all.length; q++) {
        const v = poll(h, sets[q]);
        tried++;
        if (v < goal) continue;
        const told = [all[i], all[j], third, all[q]];
        out.wins++;
        if (three.spoken) out.hit++; else out.quiet++;
        if (!doubles(told)) { out.honest++; out.clean = Math.max(out.clean, v); }
        if (v > out.best) { out.best = v; out.way = told; }
      }
    }
  }
  out.rate = out.wins / Math.max(1, tried);
  return out;
}
/** 全部の話し方をためす。best: いちばん多い票、clean: 両方の約束をしないでとれる票、rate: でたらめに話して勝つ割合 */
export function solve(b, talks) {
  const all = moves(b), goal = Math.floor(b.size / 2) + 1;
  let best = 0, clean = 0, wins = 0, honest = 0, tried = 0, way = null, straight = null;
  const go = (at, told) => {
    if (told.length === talks) {
      const st = fresh(b);
      for (const t of told) tell(b, st, t.from, t.k, t.side);
      const v = votes(b, st);
      tried++;
      if (v >= goal) wins++;
      if (v > best) { best = v; way = told; }
      if (!doubles(told) && v >= goal) honest++;
      if (!doubles(told) && v > clean) { clean = v; straight = told; }
      return;
    }
    for (let i = at; i < all.length; i++) go(i + 1, [...told, all[i]]);
  };
  go(0, []);
  return { best, clean, wins, honest, rate: wins / Math.max(1, tried), way, straight, goal, moves: all.length };
}
/** 氷室さんがきく盤か: 票の多い2人の組5つで、へらされる票。[へる組の数, へる票の合計] */
export function bite(b, stage) {
  const all = moves(b), pairs = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const x = after(b, after(b, fresh(b), stage, all[i]).st, stage, all[j]);
    pairs.push([x.mine, x.mine - x.votes]);
  }
  const top = pairs.sort((p, q) => q[0] - p[0]).slice(0, 5).map((x) => x[1]);
  return [top.filter(Boolean).length, top.reduce((n, x) => n + x, 0)];
}
export const answer = (b, stage) => (stage.rival ? solveRival(b, stage) : solve(b, stage.talks));
/** いつも、そのときいちばん票がふえる話をする人。この人が勝てる盤は、考えなくても勝てる */
export function greedy(b, stage) {
  const { talks } = stage, all = moves(b);
  let st = fresh(b);
  let printed = false;
  for (let n = 0; n < talks; n++) {
    const [next, t] = all.map((m) => [after(b, st, stage, m), m]).sort((p, q) => q[0].votes - p[0].votes)[0];
    if (spread(b, t.from, t.k).flat().some(([i]) => b.role[i] === 'press')) printed = true;
    st = next.st;
  }
  return { votes: votes(b, st), printed };
}
/**
 * 勝てるけれど、でたらめでも、票の多い順でも勝てない盤だけを使う（クラスは手ならし）。
 * 学年は、両方にいい顔をしないと勝てない。全校は、どちらでも勝てるが、正直な道はせまい。新聞部がかならず関わる。
 */
export function fair(stage, b, r) {
  if (r.best < r.goal) return false;
  if (stage.n === 3) return r.honest > 0 && r.rate < 0.2;
  const g = greedy(b, stage);
  if (g.votes >= r.goal) return false;
  if (stage.n === 4) return r.honest === 0 && r.rate < 0.06;
  const [times, lost] = bite(b, stage);
  if (times < 3 || lost < 6) return false;
  // 全校は、氷室さんを何も言えなくしても、言わせてから取りかえしても勝てる
  return r.honest > 0 && r.honest < r.wins && r.rate < 0.012 && r.quiet > 0 && r.hit >= r.wins * 0.12 && (g.printed || r.way.some((t) => spread(b, t.from, t.k).flat().some(([i]) => b.role[i] === 'press')));
}
