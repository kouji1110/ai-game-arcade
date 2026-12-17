// 同じ年の4人: 問題づくり。画面とは別のファイル（Node でも読める ES モジュール）。
// 同じ日付なら、どの端末でも同じ問題になる（整数の計算だけを使う）。
// data は data.js の ONAJI_TOSHI_DATA（{ people: [{ slug, name, short, born, bornPlace, country, hue, years }] }）。

export const GAP = 6; // 4人の年齢は、どの2人も6才以上はなれている
export const NO_REPEAT_DAYS = 7; // 同じ年は7日のうちに2回出さない

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash32(n) {
  n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}

/** 日付（YYYY-MM-DD）を、2020-01-01 からの日数にする。 */
export function dayNumber(ymd) {
  return Math.round((Date.parse(ymd + 'T00:00:00Z') - Date.parse('2020-01-01T00:00:00Z')) / 86400e3);
}

function shuffled(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** その人のその年の文（なければ null）。 */
function entryOf(p, year) {
  const age = year - p.born;
  const y = p.years.find((e) => e.age === age);
  return y ? { person: p, age, events: y.events } : null;
}
const mentions = (events) => [...events.join('').matchAll(/\{\{([a-z0-9-]+)\}\}/g)].map((m) => m[1]);

/** 4人の組み合わせの点。国がちがうほど、年齢がはなれているほど高い。ほかの人の名前が文に出てくる組は下げる。 */
function scoreSet(set) {
  const countries = new Set(set.map((e) => e.person.country)).size;
  const ages = set.map((e) => e.age);
  const spread = Math.max(...ages) - Math.min(...ages);
  const slugs = new Set(set.map((e) => e.person.slug));
  let cross = 0;
  for (const e of set) for (const s of mentions(e.events)) if (slugs.has(s) && s !== e.person.slug) cross++;
  return countries * 1000 + spread * 10 - cross * 5000;
}

/** ある年の、いちばんよい4人（年齢が GAP 以上はなれた組）。なければ null。決まった順で選ぶので、いつも同じ。 */
export function bestFour(data, year) {
  const list = data.people
    .map((p) => entryOf(p, year))
    .filter(Boolean)
    .sort((a, b) => a.age - b.age || a.person.slug.localeCompare(b.person.slug));
  let best = null;
  let bestScore = -Infinity;
  const pick = (start, chosen) => {
    if (chosen.length === 4) {
      const s = scoreSet(chosen);
      if (s > bestScore) {
        bestScore = s;
        best = chosen.slice();
      }
      return;
    }
    for (let i = start; i < list.length; i++) {
      const last = chosen[chosen.length - 1];
      if (last && list[i].age - last.age < GAP) continue;
      chosen.push(list[i]);
      pick(i + 1, chosen);
      chosen.pop();
    }
  };
  pick(0, []);
  return best;
}

/** 出題できる年の一覧（古い順）。{ year, set } */
export function candidates(data) {
  const years = new Set();
  for (const p of data.people) for (const y of p.years) years.add(p.born + y.age);
  return [...years]
    .sort((a, b) => a - b)
    .map((year) => ({ year, set: bestFour(data, year) }))
    .filter((c) => c.set);
}

/** n 個の並び（c 周め）。前の周の終わりの6個と近すぎないように、始まりの6個を選ぶ。 */
export function cycleOrder(n, c, memo = new Map()) {
  if (memo.has(c)) return memo.get(c);
  const rnd = mulberry32(hash32(c * 7919 + 2024));
  const pool = shuffled(Array.from({ length: n }, (_, i) => i), rnd);
  let out;
  if (c <= 0 || n < 2) {
    out = pool;
  } else {
    const prev = cycleOrder(n, c - 1, memo);
    const w = Math.min(NO_REPEAT_DAYS - 1, n - 1);
    out = [];
    for (let i = 0; i < n; i++) {
      let k = 0;
      if (i < w) {
        const banned = prev.slice(n - (w - i));
        k = pool.findIndex((x) => !banned.includes(x));
      }
      out.push(pool.splice(k, 1)[0]);
    }
  }
  memo.set(c, out);
  return out;
}

/** その日の年（candidates の番号）。 */
export function dayIndex(n, ymd) {
  // 2026-12-01 から数える（それより前の日は初日と同じ。さかのぼる回数を小さくするため）
  const rel = Math.max(0, dayNumber(ymd) - dayNumber('2026-12-01'));
  return cycleOrder(n, Math.floor(rel / n))[rel % n];
}

const stripName = (data) => {
  const short = new Map(data.people.map((p) => [p.slug, p.short]));
  return (s) => s.replace(/\{\{([a-z0-9-]+)\}\}/g, (_, slug) => short.get(slug) || slug);
};

/** 年と4人から、画面に出す問題をつくる。seed で、文の並びが決まる。 */
export function makePuzzle(data, cand, seed) {
  const fix = stripName(data);
  const people = cand.set.map((e) => ({
    slug: e.person.slug,
    name: e.person.name,
    short: e.person.short,
    born: e.person.born,
    bornPlace: e.person.bornPlace,
    country: e.person.country,
    hue: e.person.hue,
    age: e.age,
    lines: e.events.map(fix),
  })); // 年齢順
  const order = shuffled([0, 1, 2, 3], mulberry32(hash32(seed)));
  return {
    year: cand.year,
    people,
    entries: order.map((i) => ({ answer: i, lines: people[i].lines })), // 並べかえた文。answer は people の番号
  };
}

/** その日の問題。 */
export function dailyPuzzle(data, ymd) {
  const cs = candidates(data);
  if (!cs.length) return null;
  return makePuzzle(data, cs[dayIndex(cs.length, ymd)], hash32(dayNumber(ymd)) ^ 0x5bd1e995);
}

/** れんしゅう用。seed が同じなら同じ問題。 */
export function practicePuzzle(data, seed) {
  const cs = candidates(data);
  if (!cs.length) return null;
  const rnd = mulberry32(hash32(seed));
  return makePuzzle(data, cs[Math.floor(rnd() * cs.length)], Math.floor(rnd() * 4294967296));
}

/** 答え合わせ。guess[i] = i番めの文に当てた人の番号（まだなら -1）。まちがい以外の数を返す。 */
export function countRight(puzzle, guess) {
  return puzzle.entries.reduce((n, e, i) => n + (guess[i] === e.answer ? 1 : 0), 0);
}
