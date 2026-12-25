/*
 * やまびこ電話の決まり（画面のことは何も知らない。くじもない）。
 * 時間は1つずつ進む。1つ進むあいだに、1字を1つの山へさけぶか、だまって待つ。
 * 山 m へ時刻 t にさけんだ字は、t + d にばあちゃんへ届く。返しおわるまで、その山は次の声を聞かない。
 */
const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const DAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
/** 2回言う山の、1回めと2回めの間 */
export const AGAIN = 2;

/** その山は、この字を何と言って返すか */
export function answer(m, ch) {
  if (m.kind === 'gara') return DAKU[ch] ?? ch;
  if (m.kind === 'saki') return KANA[(KANA.indexOf(ch) + 1) % KANA.length];
  return ch;
}
/** いまさけんだら、いくつで届くか（なだれの山は、2回めから近くなる） */
export const far = (g, i) => {
  const m = g.stage.yama[i];
  return m.kind === 'yuki' && g.shouts.some((s) => s.m === i) ? m.d2 : m.d;
};
const span = (g, i) => far(g, i) + (g.stage.yama[i].kind === 'nido' ? AGAIN : 0);

export function begin(stage) {
  return { stage, t: 0, rest: [...stage.voices], shouts: [], busy: stage.yama.map(() => 0), lands: (stage.others ?? []).map((o) => ({ at: o.at, ch: o.ch, by: o.by })) };
}
export const free = (g, i) => g.busy[i] <= g.t;
/** 字 k（rest の中の番号）を山 i へ。さけぶと、時間が1つ進む */
export function shout(g, k, i) {
  const ch = g.rest[k];
  if (ch === undefined || !free(g, i)) return false;
  const m = g.stage.yama[i];
  const d = far(g, i);
  const said = answer(m, ch);
  const s = { ch, said, m: i, from: g.t, d };
  g.busy[i] = g.t + span(g, i);
  g.shouts.push(s);
  g.lands.push({ at: g.t + d, ch: said, s });
  if (m.kind === 'nido') g.lands.push({ at: g.t + d + AGAIN, ch: said, s, twice: true });
  g.rest.splice(k, 1);
  g.t += 1;
  return true;
}
export const wait = (g) => ((g.t += 1), true);
export const flying = (g) => g.lands.some((l) => l.at > g.t);
export const over = (g) => !g.rest.length && !flying(g);

/** ばあちゃんに聞こえたもの。間があくと「…」、2つぶつかると「※」 */
export function heard(lands) {
  if (!lands.length) return '';
  const at = {};
  for (const l of lands) at[l.at] = at[l.at] ? '※' : l.ch;
  const times = Object.keys(at).map(Number);
  let s = '';
  for (let t = Math.min(...times); t <= Math.max(...times); t++) s += at[t] ?? '…';
  return s;
}
export const won = (g) => over(g) && heard(g.lands) === g.stage.say;
/** ここまでにさけんだ順（だまった所は・） */
export function order(g) {
  let s = '';
  const last = g.shouts.at(-1)?.from ?? -1;
  for (let t = g.shouts[0]?.from ?? 0; t <= last; t++) s += g.shouts.find((q) => q.from === t)?.ch ?? '・';
  return s;
}

/** 手 [字, 山] の列（null は、だまる）から、そこまでの場面を作りなおす */
export function replay(stage, moves) {
  const g = begin(stage);
  for (const mv of moves) mv ? shout(g, g.rest.indexOf(mv[0]), mv[1]) : wait(g);
  return g;
}

/** かなう手をさがす。`from` までの手はそのまま。limit 個見つけたら終わり */
export function solve(stage, { from = [], limit = 1, long = 16 } = {}) {
  const out = [];
  const n = stage.say.length;
  const go = (moves) => {
    const g = replay(stage, moves);
    // 決まった所だけを見て、もう言葉にならないものを切る
    const at = {};
    for (const l of g.lands) {
      if (at[l.at]) return;
      at[l.at] = l.ch;
    }
    const times = Object.keys(at).map(Number);
    if (times.length) {
      const lo = Math.min(...times);
      const hi = Math.max(...times);
      if (hi - lo >= n) return;
      let fits = false;
      for (let start = hi - n + 1; start <= lo && !fits; start++) fits = times.every((t) => stage.say[t - start] === at[t]);
      if (!fits) return;
      // すぎてしまった空きは、もううまらない
      for (let t = lo; t < Math.min(hi, g.t + 1); t++) if (!at[t]) return;
    }
    if (!g.rest.length) {
      if (heard(g.lands) === stage.say) out.push(moves);
      return;
    }
    if (g.t >= long) return;
    for (const ch of new Set(g.rest)) {
      for (let i = 0; i < stage.yama.length; i++) {
        if (out.length >= limit) return;
        if (free(g, i)) go([...moves, [ch, i]]);
      }
    }
    if (out.length < limit) go([...moves, null]);
  };
  go(from);
  return out;
}
/** はじめの「だまる」をのぞいた、ちがう解きかたの数 */
export const ways = (stage, limit = 400) => new Set(solve(stage, { limit, long: 12 }).map((w) => JSON.stringify(w[0] ? w : w.slice(w.findIndex(Boolean))))).size;
/** 言葉の順のまま、すぐにさけんでいく人は、どの山をえらんでも伝わらないか */
export function inOrder(stage) {
  const spot = (w) => replay(stage, w).lands.filter((l) => l.s && !l.twice).sort((a, b) => a.at - b.at).map((l) => l.s.from);
  return solve(stage, { limit: 400, long: 12 }).some((w) => !w.slice(w.findIndex(Boolean)).includes(null) && spot(w).every((t, k, a) => !k || t > a[k - 1]));
}
/** 自分の言葉を、4つの山で。解ける山のならびを、近いものからさがす */
export function own(word) {
  const say = [...word].join('');
  const base = (ch) => KANA.indexOf(Object.keys(DAKU).find((k) => DAKU[k] === ch) ?? ch);
  const voices = [...say].sort((a, b) => base(a) - base(b));
  for (const ds of [[7, 5, 3, 2], [7, 5, 4, 2], [6, 4, 3, 2], [6, 5, 3, 2], [7, 6, 4, 2], [5, 4, 3, 2]]) {
    const st = { id: 'jibun', say, voices, yama: ds.map((d) => ({ d })) };
    if (solve(st, { long: 9 }).length && !inOrder(st)) return st;
  }
  return null;
}
export const canSay = (w) => w.length >= 2 && w.length <= 7 && [...w].every((c) => KANA.includes(c) || Object.values(DAKU).includes(c) || 'ぱぴぷぺぽ'.includes(c));
