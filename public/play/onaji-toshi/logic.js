// 同じ年の4人: 問題づくり。画面とは別のファイル（Node でも読める ES モジュール）。
// 同じ日付なら、どの端末でも同じ問題になる（整数の計算だけを使う）。
// data は data.js の ONAJI_TOSHI_DATA（{ people: [{ slug, name, short, born, bornPlace, country, hue, years }] }）。

export const GAP = 5; // 4人の年齢は、どの2人も5才以上はなれている（12/18 に 6 から下げて、顔ぶれを広げた）
export const SCHEDULE_AHEAD = 45; // 日わりの表は、今日から45日先まで決めておく
export const SCHEDULE_GAP = 14; // 表では、同じ年を14日のうちに2回出さない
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
export function bestFour(data, year, gap = GAP) {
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
      if (last && list[i].age - last.age < gap) continue;
      chosen.push(list[i]);
      pick(i + 1, chosen);
      chosen.pop();
    }
  };
  pick(0, []);
  return best;
}

/** 出題できる年の一覧（古い順）。{ year, set } */
export function candidates(data, gap = GAP) {
  const years = new Set();
  for (const p of data.people) for (const y of p.years) years.add(p.born + y.age);
  return [...years]
    .sort((a, b) => a - b)
    .map((year) => ({ year, set: bestFour(data, year, gap) }))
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

/** 本人の名前は「この人」にする（名前が文に出ると、読まずに答えが決まるため）。 */
export function hideSelf(line, person) {
  let out = line;
  for (const n of [person.name, person.short].filter(Boolean).sort((a, b) => b.length - a.length)) out = out.split(n).join('この人');
  return out;
}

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
    lines: e.events.map(fix).map((l) => hideSelf(l, e.person)),
  })); // 年齢順
  const order = shuffled([0, 1, 2, 3], mulberry32(hash32(seed)));
  return {
    year: cand.year,
    people,
    entries: order.map((i) => ({ answer: i, lines: people[i].lines })), // 並べかえた文。answer は people の番号
  };
}

/** 表の1行（{ day, year, slugs }）から、年と4人を組み立てる。文が足りなければ null。 */
export function fromEntry(data, entry) {
  if (!entry) return null;
  const set = entry.slugs.map((slug) => {
    const p = data.people.find((x) => x.slug === slug);
    return p ? entryOf(p, entry.year) : null;
  });
  return set.every(Boolean) ? { year: entry.year, set } : null;
}

/**
 * その日の問題。schedule（schedule.js の日わりの表）にその日があれば、その年と4人で出す。
 * 表は、過ぎた日と今日の行を書きかえないので、一生に年を足しても、その日の問題は変わらない。
 * 表にない日だけ、データから計算する。
 */
export function dailyPuzzle(data, ymd, schedule = []) {
  const seed = hash32(dayNumber(ymd)) ^ 0x5bd1e995;
  const fixed = fromEntry(data, schedule.find((e) => e.day === ymd));
  if (fixed) return makePuzzle(data, fixed, seed);
  const cs = candidates(data);
  if (!cs.length) return null;
  return makePuzzle(data, cs[dayIndex(cs.length, ymd)], seed);
}

const addDays = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);

/**
 * 日わりの表をのばす。today 以前の行はそのまま残し、明日から today + ahead 日までを作りなおす
 * （明日より先は、新しく書いた年も入るように、毎回えらびなおしてよい）。
 * えらび方: 14日のうちに出た年はさけ、いちばん長く出ていない年（一度も出ていない年が先）を出す。
 */
export function extendSchedule(schedule, data, today, ahead = SCHEDULE_AHEAD) {
  const kept = schedule.filter((e) => e.day <= today).sort((a, b) => a.day.localeCompare(b.day));
  const cs = candidates(data);
  if (!cs.length) return kept;
  const lastUsed = new Map();
  kept.forEach((e, i) => lastUsed.set(e.year, i));
  const out = kept.slice();
  let day = kept.length ? addDays(kept[kept.length - 1].day, 1) : today;
  if (day <= today && kept.length) day = addDays(today, 1);
  const end = addDays(today, ahead);
  while (day <= end) {
    const i = out.length;
    const prev = out[out.length - 1];
    const score = (c) => {
      const u = lastUsed.has(c.year) ? lastUsed.get(c.year) : -1e6;
      const recent = i - u < SCHEDULE_GAP ? 1e7 : 0;
      const same = prev && c.set.every((e) => prev.slugs.includes(e.person.slug)) ? 5e6 : 0;
      return recent + same + u * 1000 + (hash32(c.year * 31 + dayNumber(day)) % 1000);
    };
    const pick = cs.reduce((a, b) => (score(b) < score(a) ? b : a));
    out.push({ day, year: pick.year, slugs: pick.set.map((e) => e.person.slug) });
    lastUsed.set(pick.year, i);
    day = addDays(day, 1);
  }
  return out;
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

/**
 * すれちがいの発見: 4人のうちだれかの一生（どの年でも）に、ほかの3人のだれかが出てくるところ。
 * 返すのは { from, to, year, age, same }（same = 問題の年と同じ年）。同じ年のものを先に、そのあと年の順。
 * 同じ2人の組は1つだけ（いちばん問題の年に近いもの）にする。
 */
export function findCrossings(data, puzzle, max = 3) {
  const slugs = puzzle.people.map((p) => p.slug);
  const found = [];
  for (const slug of slugs) {
    const person = data.people.find((p) => p.slug === slug);
    if (!person) continue;
    for (const y of person.years || []) {
      const text = (y.events || []).join('\n');
      for (const m of text.matchAll(/\{\{([a-z0-9-]+)\}\}/g)) {
        const to = m[1];
        if (to === slug || !slugs.includes(to)) continue;
        const year = person.born + y.age;
        found.push({ from: slug, to, year, age: y.age, same: year === puzzle.year });
      }
    }
  }
  const dist = (c) => Math.abs(c.year - puzzle.year);
  const best = new Map();
  for (const c of found) {
    const key = [c.from, c.to].sort().join('|');
    const old = best.get(key);
    if (!old || dist(c) < dist(old)) best.set(key, c);
  }
  return [...best.values()].sort((a, b) => Number(b.same) - Number(a.same) || dist(a) - dist(b) || a.year - b.year).slice(0, max);
}
