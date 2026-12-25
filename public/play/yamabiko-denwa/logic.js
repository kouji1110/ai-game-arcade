/*
 * やまびこ電話の決まり（画面のことは何も知らない。くじもない）。
 * 時間は1つずつ進む。1つ進むあいだに、1字を1つの山へさけぶか、だまって待つ。
 * 山 m へ時刻 t にさけんだ字は、t + d にばあちゃんへ届く。返しおわるまで、その山は次の声を聞かない。
 */
const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const DAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const SMALL = { つ: 'っ', や: 'ゃ', ゆ: 'ゅ', よ: 'ょ' };
/** もう1つ返す山が、いくつあとに返すか。2回言う山は同じ字、のばす山は「ー」 */
const LATE = { nido: 2, nobi: 1 };

/** その山は、この字を何と言って返すか */
export function answer(m, ch) {
  if (m.kind === 'gara') return DAKU[ch] ?? ch;
  if (m.kind === 'kogoe') return SMALL[ch] ?? ch;
  if (m.kind === 'saki') return KANA[(KANA.indexOf(ch) + 1) % KANA.length];
  return ch;
}
/** 1回さけぶと、いくつあとに何が届くか */
export function echoes(m, ch, d = m.d) {
  const said = answer(m, ch);
  const late = LATE[m.kind];
  return late ? [{ in: d, ch: said, late: 0 }, { in: d + late, ch: m.kind === 'nobi' ? 'ー' : said, late }] : [{ in: d, ch: said, late: 0 }];
}
/** いまさけんだら、いくつで届くか（なだれの山は、2回めから近くなる） */
export const far = (g, i) => {
  const m = g.stage.yama[i];
  return m.kind === 'yuki' && g.shouts.some((s) => s.m === i) ? m.d2 : m.d;
};
const span = (g, i) => far(g, i) + (LATE[g.stage.yama[i].kind] ?? 0);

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
  const s = { ch, said: answer(m, ch), m: i, from: g.t, d };
  g.busy[i] = g.t + span(g, i);
  g.shouts.push(s);
  for (const e of echoes(m, ch, d)) g.lands.push({ at: g.t + e.in, ch: e.ch, s, late: e.late });
  g.rest.splice(k, 1);
  g.t += 1;
  return true;
}
export const wait = (g) => ((g.t += 1), true);
export const flying = (g) => g.lands.some((l) => l.at > g.t);
/** t に届く字を、これから作れるか（山が空くのを待てば、間に合う山があるか）。どの字かは見ない */
export const fillable = (g, t) =>
  g.rest.length > 0 && g.stage.yama.some((m, i) => echoes(m, 'あ', far(g, i)).some((e) => t - e.in >= Math.max(g.t, g.busy[i])));
/** はじめに届く字と、さいごに届く字のあいだで、まだ何もない時刻 */
export function gaps(g) {
  const at = new Set(g.lands.map((l) => l.at));
  const out = [];
  for (let t = Math.min(...at) + 1; t < Math.max(...at); t++) if (!at.has(t)) out.push(t);
  return out;
}
/** もう、切れずには届かない: うまらないすきまがあるか、残りの字が、前にもうしろにもつながらない */
export function lost(g) {
  if (gaps(g).some((t) => !fillable(g, t))) return true;
  if (!g.rest.length || !g.shouts.length || gaps(g).length) return false;
  const at = g.lands.map((l) => l.at);
  return !fillable(g, Math.max(...at) + 1) && !fillable(g, Math.min(...at) - 1);
}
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
  const spot = (w) => replay(stage, w).lands.filter((l) => l.s && !l.late).sort((a, b) => a.at - b.at).map((l) => l.s.from);
  return solve(stage, { limit: 400, long: 12 }).some((w) => !w.slice(w.findIndex(Boolean)).includes(null) && spot(w).every((t, k, a) => !k || t > a[k - 1]));
}
/** 自分の言葉を、4つの山で。解ける山のならびを、近いものからさがす。小さい字と「ー」があれば、それを返す山も入れる */
export function own(word) {
  const say = [...word].join('');
  const key = (o, ch) => Object.keys(o).find((k) => o[k] === ch);
  const base = (ch) => KANA.indexOf(key(DAKU, ch) ?? ch);
  const voices = [...say].filter((ch) => ch !== 'ー').map((ch) => key(SMALL, ch) ?? ch).sort((a, b) => base(a) - base(b));
  const small = [...say].some((ch) => key(SMALL, ch));
  const long = say.includes('ー');
  const at = [0, 1, 2, 3];
  const kinds = at.flatMap((a) => (small ? at.filter((b) => !long || a !== b).slice(0, long ? 4 : 1).map((b) => [a, long ? b : -1]) : long ? [[-1, a]] : a ? [] : [[-1, -1]]));
  for (const ds of [[7, 5, 3, 2], [7, 5, 4, 2], [6, 4, 3, 2], [6, 5, 3, 2], [7, 6, 4, 2], [5, 4, 3, 2]]) {
    for (const [k, n] of kinds) {
      const st = { id: 'jibun', say, voices, yama: ds.map((d, i) => (i === k ? { d, kind: 'kogoe' } : i === n ? { d, kind: 'nobi' } : { d })) };
      if (solve(st, { long: 9 }).length && !inOrder(st)) return st;
    }
  }
  return null;
}
export const canSay = (w) => w.length >= 2 && w.length <= 7 && !/^[っゃゅょー]|ーー/.test(w) && [...w].every((c) => KANA.includes(c) || 'っゃゅょー'.includes(c) || Object.values(DAKU).includes(c) || 'ぱぴぷぺぽ'.includes(c));
