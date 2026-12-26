/*
 * みんなですごろく（画面のことは何も知らない）。
 * ひとりずつ、うらがえしのカードをマスに貼ってから、サイコロを2つふって、どちらかの目を選んで進む。
 * カードのはたらきは、ひとりのとき（logic.js）と同じ。「ぜんぶめくる」（m）と「貼った人が4つもどる」（q）は、ここだけ。ふんだカードは表になって、だれが貼ったかが分かる。2回はたらいたカードは、はがれる（だから、かならず終わる）。
 *   game = { n, who, at, rest, rank, up, cards: [{ s: マス, c: カード, by: 席, open, uses, gone, hits: [{ i, hurt }] }] }
 */
export const SEATS = ['imo', 'ani', 'jii', 'haha', 'bucho'];
export const CELLS = 24;
/** 人数ごとの、1人のカード */
export const EACH = { 2: 5, 3: 4, 4: 3, 5: 3 };
/** 「おまかせ」の人のくせ。画面に出すので、いつもそのとおりに選ぶ */
export const HABIT = {
  imo: 'いつも大きい目を選ぶ',
  ani: 'うらがえしをよける',
  jii: 'うらがえしが大好き',
  haha: 'よく考えて選ぶ',
  bucho: 'いつも小さい目を選ぶ',
};
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

/** 1人ぶんの手札: いいもの、わるいもの、変なものが、かならず1枚ずつ。「ふりだしへ」は1人1枚まで */
export function hand(count, rnd) {
  const out = [pick(rnd, ['f3', 'f4', 'f5']), pick(rnd, ['b3', 'b4', 's', 'z', 'q']), pick(rnd, ['x', 'w', 'm'])];
  while (out.length < count) out.push(pick(rnd, out.includes('s') ? ['f3', 'b3', 'b5', 'z'] : ['f3', 'b4', 'z', 's']));
  return out.slice(0, count);
}
export const begin = (who) => ({ n: CELLS, who, at: who.map(() => 0), rest: who.map(() => false), rank: who.map(() => 0), up: 0, cards: [] });
export const cardOn = (g, s) => g.cards.find((c) => c.s === s && !c.gone);
/** 1枚のカードが、はたらく回数 */
export const LASTS = 2;
export function lay(g, by, c, s) {
  if (s < 1 || s >= g.n || cardOn(g, s)) return false;
  g.cards.push({ s, c, by, open: false, uses: 0, gone: false, hits: [] });
  return true;
}
export const over = (g) => g.up >= g.who.length - 1;
export const landing = (g, i, roll) => Math.min(g.n, g.at[i] + roll);

/** 1回ぶん進む。動いた順の記録を返す */
export function move(g, i, roll) {
  const steps = [];
  const go = (to, more) => {
    steps.push({ from: g.at[i], to, ...more });
    g.at[i] = to;
  };
  go(landing(g, i, roll), { by: 'roll' });
  const did = new Set();
  while (g.at[i] > 0 && g.at[i] < g.n) {
    const card = cardOn(g, g.at[i]);
    if (!card || did.has(card)) break;
    did.add(card);
    const fresh = !card.open;
    card.open = true;
    card.gone = ++card.uses >= LASTS;
    const from = g.at[i];
    const k = card.c[0];
    const n = Number(card.c[1]);
    const on = { by: card.c, card, fresh };
    if (k === 'f') {
      card.hits.push({ i, hurt: false });
      go(Math.min(g.n, from + n), on);
    } else if (k === 'b' || k === 's') {
      card.hits.push({ i, hurt: true });
      go(k === 's' ? 0 : Math.max(0, from - n), on);
    } else if (k === 'z') {
      card.hits.push({ i, hurt: true });
      g.rest[i] = true;
      go(from, on);
      break;
    } else if (k === 'm') {
      const turned = g.cards.filter((c) => !c.gone && !c.open);
      for (const c of turned) c.open = true;
      go(from, { ...on, turned: turned.length });
      break;
    } else if (k === 'q') {
      // ふんだ人ではなく、貼った人がもどる。もうあがっていたら、何も起きない
      const w = card.by;
      const to = g.rank[w] ? g.at[w] : Math.max(0, g.at[w] - 4);
      const back = to < g.at[w];
      if (back) card.hits.push({ i: w, hurt: true });
      g.at[w] = to;
      go(g.at[i], { ...on, sticker: back ? w : -1 });
      break; // もどった先のカードは、はたらかない
    } else if (k === 'x') {
      let first = -1;
      g.at.forEach((p, j) => j !== i && !g.rank[j] && p > from && (first < 0 || p > g.at[first]) && (first = j));
      if (first >= 0) card.hits.push({ i: first, hurt: true });
      const to = first < 0 ? from : g.at[first];
      if (first >= 0) g.at[first] = from;
      go(to, { ...on, other: first });
      break; // かわった先のカードは、はたらかない
    } else {
      const came = [];
      g.at.forEach((p, j) => {
        if (j === i || g.rank[j] || p === from) return;
        if (p > from) card.hits.push({ i: j, hurt: true });
        came.push([j, p]);
        g.at[j] = from;
      });
      go(from, { ...on, came });
      break;
    }
  }
  if (g.at[i] >= g.n) g.rank[i] = ++g.up;
  // のこり1人になったら、おしまい
  if (over(g)) g.rank = g.rank.map((r) => r || g.who.length);
  return steps;
}

/** 「おまかせ」の人が、どちらの目を選ぶか（0 か 1） */
export function choose(g, i, dice) {
  const [a, b] = dice;
  const big = a >= b ? 0 : 1;
  if (a === b) return 0;
  const kind = g.who[i];
  if (kind === 'bucho') return 1 - big;
  if (kind === 'imo') return big;
  if (dice.some((d) => landing(g, i, d) === g.n)) return big;
  const card = dice.map((d) => cardOn(g, landing(g, i, d)));
  const back = card.map((c) => Boolean(c && !c.open));
  if (kind === 'ani') return back[big] && !back[1 - big] ? 1 - big : big;
  if (kind === 'jii') return !back[big] && back[1 - big] ? 1 - big : big;
  const ahead = g.at.some((p, j) => j !== i && !g.rank[j] && p > g.at[i] + Math.max(a, b));
  const worth = dice.map((d, k) => {
    const c = card[k];
    if (!c) return d;
    // 自分で貼ったものは、おぼえている
    if (!c.open && c.by !== i) return d - 2;
    const n = Number(c.c[1]);
    return d + { f: n, b: -n, z: -4, s: -landing(g, i, d), x: ahead ? 6 : 0, w: ahead ? 3 : -1, m: 0, q: c.by === i ? -4 : g.rank[c.by] ? 0 : 3 }[c.c[0]];
  });
  return worth[0] === worth[1] ? big : worth[0] > worth[1] ? 0 : 1;
}
/** 「おまかせ」の人が貼る */
export function layAll(g, i, cards, rnd) {
  for (const c of cards) {
    const free = [];
    for (let s = c[0] === 'f' ? 2 : 3; s < (c[0] === 'f' ? g.n - 6 : g.n); s++) if (!cardOn(g, s)) free.push(s);
    if (!free.length) for (let s = 1; s < g.n; s++) if (!cardOn(g, s)) free.push(s);
    lay(g, i, c, pick(rnd, free));
  }
}

/** おわったあとの発表。多くて2つ。本当にあったことだけ */
export function awards(g, name, word) {
  const sum = (test) => g.who.map((_, i) => g.cards.reduce((n, c) => n + c.hits.filter((h) => test(i, c, h)).length, 0));
  const top = (list) => list.indexOf(Math.max(...list));
  const mean = sum((i, c, h) => c.by === i && h.hurt && h.i !== i);
  const own = sum((i, c, h) => c.by === i && h.hurt && h.i === i);
  const out = [];
  const m = top(mean);
  if (mean[m] > 1) out.push(`いちばんのいじわるは${name(m)}。${mean[m]}回ひっかけた。`);
  const o = top(own);
  if (own[o]) out.push(`${name(o)}は自分のカードに自分でひっかかった。`);
  const kind = g.cards.map((c) => (c.c[0] === 'f' ? c.hits.filter((h) => h.i !== c.by).length : 0));
  const k = top(kind);
  if (kind[k]) out.push(`${name(g.cards[k].by)}の「${word(g.cards[k].c)}」を、ほかの人が${kind[k]}回使った。`);
  if (!out.length && mean[m]) out.push(`${name(m)}が、1回だけひっかけた。`);
  if (!out.length) out.push('だれも、ひっかからなかった。');
  return out.slice(0, 2);
}
