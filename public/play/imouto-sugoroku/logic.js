/*
 * すごろくの決まり（画面のことは何も知らない）。
 * 出目は、人ごとに先に決まっている。変えられるのは、どのマスにどのカードを貼るかだけ。
 *   problem = { n: あがりのマス, who: ['imo', …ふる順], rolls: [[…], …], cards: ['b3', …], fixed: { マス: カード }, wants: [[だれ, 望み, 数], …], exact }
 *   カード: f3 3つ進む / b3 3つもどる / z 1回休み / s ふりだしへ / x いちばん前の人と、かわる / w まだあがっていない人が、みんなこのマスへ来る
 */
export const PEOPLE = {
  imo: { name: '妹' },
  ani: { name: '兄' },
  jii: { name: 'じいちゃん' },
  haha: { name: '母' },
  bucho: { name: '部長' },
};

export const cardWord = (c) => (c[0] === 'f' ? `${c[1]}つ進む` : c[0] === 'b' ? `${c[1]}つもどる` : c === 'z' ? '1回休み' : c === 's' ? 'ふりだしへ' : c === 'w' ? 'みんな、ここへ' : c === 'm' ? 'ぜんぶめくる' : c === 'q' ? '貼った人が4つもどる' : '先頭とかわる');

/** 1局を、さいごまで。`put` は { マス: カード }。`quick` なら、動きの記録を作らない */
export function run(q, put, quick = false) {
  const m = q.who.length;
  const at = new Array(m).fill(0);
  const used = new Array(m).fill(0);
  const rest = new Array(m).fill(false);
  const rank = new Array(m).fill(0);
  const stat = q.who.map(() => ({ rests: 0, backs: 0, gos: 0, swaps: 0, behind: false, up: 0 }));
  const log = [];
  let up = 0;
  for (let round = 1; up < m && round <= 24; round++) {
    let moved = false;
    for (let i = 0; i < m; i++) {
      if (rank[i]) continue;
      if (rest[i]) {
        rest[i] = false;
        moved = true;
        if (!quick) log.push({ round, i, roll: 0, steps: [], at: at[i] });
        continue;
      }
      if (used[i] >= q.rolls[i].length) continue;
      moved = true;
      const k = used[i];
      const roll = q.rolls[i][used[i]++];
      const steps = [];
      let to = at[i] + roll;
      if (to > q.n) to = q.exact ? q.n * 2 - to : q.n;
      steps.push({ from: at[i], to, by: 'roll' });
      at[i] = to;
      const did = new Set();
      while (at[i] < q.n && at[i] > 0 && !did.has(at[i])) {
        const card = put[at[i]] ?? q.fixed?.[at[i]];
        if (!card) break;
        did.add(at[i]);
        const from = at[i];
        if (card === 'z') {
          rest[i] = true;
          stat[i].rests++;
          steps.push({ from, to: from, by: 'z' });
          break;
        }
        if (card === 'x') {
          let first = -1;
          for (let j = 0; j < m; j++) if (j !== i && !rank[j] && at[j] > at[i] && (first < 0 || at[j] > at[first])) first = j;
          if (first < 0) {
            steps.push({ from, to: from, by: 'x', other: -1 });
            break;
          }
          at[i] = at[first];
          at[first] = from;
          stat[i].swaps++;
          steps.push({ from, to: at[i], by: 'x', other: first });
          break;
        }
        if (card === 'w') {
          // 前にいた人は、もどされる。集まった先のカードは、はたらかない
          const came = [];
          for (let j = 0; j < m; j++) {
            if (j === i || rank[j] || at[j] === from) continue;
            if (at[j] > from) stat[j].backs++;
            came.push([j, at[j]]);
            at[j] = from;
          }
          steps.push({ from, to: from, by: 'w', came });
          break;
        }
        if (card === 's') {
          at[i] = 0;
          stat[i].backs++;
        } else if (card[0] === 'f') {
          at[i] = Math.min(q.n, from + Number(card[1]));
          stat[i].gos++;
        } else {
          at[i] = Math.max(0, from - Number(card[1]));
          stat[i].backs++;
        }
        steps.push({ from, to: at[i], by: card });
      }
      if (at[i] >= q.n) {
        rank[i] = ++up;
        stat[i].up = round;
      }
      if (!quick) log.push({ round, i, k, roll, steps, at: at[i], rank: rank[i] });
    }
    if (round >= 1)
      for (let i = 0; i < m; i++) if (!rank[i] && at.every((p, j) => j === i || rank[j] || p > at[i])) stat[i].behind = true;
    if (!moved) break;
  }
  return { log, rank, stat, used, at, over: up === m };
}

/** 望みが、かなったか */
export function granted(q, r, [who, kind, x]) {
  const i = q.who.indexOf(who);
  const s = r.stat[i];
  switch (kind) {
    case 'rank':
      return r.rank[i] === x;
    case 'last':
      return r.rank[i] === q.who.length;
    case 'notlast':
      return r.rank[i] > 0 && r.rank[i] < q.who.length;
    case 'rest':
      return s.rests >= 1;
    case 'noback':
      return s.backs === 0;
    case 'go':
      return s.gos >= 1;
    case 'many':
      return r.used[i] >= x;
    case 'behind':
      return s.behind && r.rank[i] === 1;
    default:
      return false;
  }
}
export const WANT = {
  rank: (x) => (x === 1 ? '1番がいい！' : `${x}番くらいが、いい`),
  last: () => 'わたしは、さいごで',
  notlast: () => 'ビリだけはいや',
  rest: () => '1回は休みたい',
  noback: () => 'もどるのはいや',
  go: () => '『進む』に止まりたい',
  many: (x) => `${x}回はふりたい`,
  behind: () => 'ビリからの、1番がいい！',
};
export const wins = (q, r) => r.over && q.wants.every((w) => granted(q, r, w));

/** ぜんぶの置き方をためす。同じカードは入れかえても1通り。cap 個見つけたら、やめる */
export function solve(q, cap = Infinity) {
  const cards = [...q.cards].sort();
  const put = {};
  const free = [];
  for (let s = 1; s < q.n; s++) if (!q.fixed?.[s]) free.push(s);
  let all = 0;
  const found = [];
  const walk = (k, from) => {
    if (found.length >= cap) return;
    if (k === cards.length) {
      all++;
      if (wins(q, run(q, put, true))) found.push({ ...put });
      return;
    }
    for (let a = from; a < free.length; a++) {
      const s = free[a];
      if (put[s]) continue;
      put[s] = cards[k];
      walk(k + 1, cards[k + 1] === cards[k] ? a + 1 : 0);
      delete put[s];
    }
  };
  walk(0, 0);
  return { all, found };
}

export function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** その日の問題の番号。2026-12-25 が 0 */
export const dayNo = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse('2026-12-25T00:00:00Z')) / 864e5);
