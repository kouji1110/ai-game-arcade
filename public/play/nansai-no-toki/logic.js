// 何歳のときの話？: 問題づくりと点数。画面とは別のファイル（Node でも読める ES モジュール）。
// 1日に1人。その人の一生から5つの年の文を、ばらばらの順で出す。読んで「何歳のときか」を当てる。
// 答えが出た年は一生の線に残るので、あとの年ほど手がかりが増える（前後の関係で絞れる）。
// data は data.js の NANSAI_DATA（{ people: [{ slug, name, short, born, bornPlace, country, hue, years }] }）。

export const ROUNDS = 5;
export const MIN_YEARS = 10; // 出せる年が10より少ない人は、まだ出さない
export const MIN_CHARS = 24; // 短すぎる年は手がかりが足りない
export const NO_REPEAT_DAYS = 5; // 同じ人は5日のうちに2回出さない（人が少ないうちは、ゆるめる）
export const SCHEDULE_AHEAD = 45;
export const PER_YEAR = 7; // 1年ずれるごとに7点へる（15年ずれると0点）

/** 本人の年齢や西暦が文に出ていると、読まずに答えが決まる。そういう年は出さない。 */
const GIVEAWAY = /[0-9０-９一二三四五六七八九十百]+歳|(?:18|19|20)\d\d年/;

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
export function dayNumber(ymd) {
  return Math.round((Date.parse(ymd + 'T00:00:00Z') - Date.parse('2020-01-01T00:00:00Z')) / 86400e3);
}
const addDays = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);

function shuffled(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 問題に出せる年（年齢の小さい順）。 */
export function usableYears(person) {
  return (person.years || [])
    .filter((y) => {
      const text = (y.events || []).join('');
      return text.length >= MIN_CHARS && !GIVEAWAY.test(text);
    })
    .sort((a, b) => a.age - b.age);
}

/** 出せる人（slug の順）。 */
export function usablePeople(data) {
  return data.people.filter((p) => usableYears(p).length >= MIN_YEARS).sort((a, b) => a.slug.localeCompare(b.slug));
}

/** 一生を5つに分けて、それぞれから1年ずつ選ぶ（若いころばかり、にならないように）。seed が同じなら同じ年。 */
export function pickAges(person, seed, n = ROUNDS) {
  const list = usableYears(person);
  if (list.length < n) return null;
  const rnd = mulberry32(hash32(seed));
  const out = [];
  for (let k = 0; k < n; k++) {
    const from = Math.floor((k * list.length) / n);
    const to = Math.floor(((k + 1) * list.length) / n);
    out.push(list[from + Math.floor(rnd() * (to - from))].age);
  }
  return out;
}

/** 書いてある最後の年齢（線の右はし）。 */
export const lastAge = (person) => Math.max(0, ...(person.years || []).map((y) => y.age));

const nameFixer = (data) => {
  const short = new Map(data.people.map((p) => [p.slug, p.short]));
  return (s) => s.replace(/\{\{([a-z0-9-]+)\}\}/g, (_, slug) => short.get(slug) || slug);
};

/** 人と年齢から、画面に出す問題をつくる。出す順は seed で決まる（年齢の順には出さない）。 */
export function makePuzzle(data, slug, ages, seed) {
  const p = data.people.find((x) => x.slug === slug);
  if (!p) return null;
  const fix = nameFixer(data);
  const rounds = [];
  for (const age of ages) {
    const y = p.years.find((e) => e.age === age);
    if (!y) return null;
    rounds.push({ age, year: p.born + age, lines: y.events.map(fix) });
  }
  return {
    person: { slug: p.slug, name: p.name, short: p.short, born: p.born, bornPlace: p.bornPlace, country: p.country, hue: p.hue, last: lastAge(p) },
    rounds: shuffled(rounds, mulberry32(hash32(seed ^ 0x2545f491))),
  };
}

/** 1問の点（0〜100）。 */
export function scoreOf(guess, age) {
  return Math.max(0, 100 - PER_YEAR * Math.abs(guess - age));
}
/** 1問の印。ぴったり◎、2年まで○、5年まで△、それより遠いと×。 */
export function markOf(guess, age) {
  const d = Math.abs(guess - age);
  return d === 0 ? '◎' : d <= 2 ? '○' : d <= 5 ? '△' : '×';
}
export function totalOf(puzzle, guesses) {
  return puzzle.rounds.reduce((s, r, i) => s + (Number.isInteger(guesses[i]) ? scoreOf(guesses[i], r.age) : 0), 0);
}

/**
 * 日わりの表をのばす。today 以前の行はそのまま、明日から today + ahead 日までを作りなおす。
 * 人は、いちばん長く出ていない人（まだ一度も出ていない人が先）。年は日付から決まる。
 */
export function extendSchedule(schedule, data, today, ahead = SCHEDULE_AHEAD) {
  const kept = schedule.filter((e) => e.day <= today).sort((a, b) => a.day.localeCompare(b.day));
  const people = usablePeople(data);
  if (!people.length) return kept;
  const gap = Math.min(NO_REPEAT_DAYS, people.length - 1);
  const lastUsed = new Map();
  kept.forEach((e, i) => lastUsed.set(e.slug, i));
  const out = kept.slice();
  let day = kept.length ? addDays(kept[kept.length - 1].day, 1) : today;
  if (day <= today && kept.length) day = addDays(today, 1);
  const end = addDays(today, ahead);
  while (day <= end) {
    const i = out.length;
    const score = (p) => {
      const u = lastUsed.has(p.slug) ? lastUsed.get(p.slug) : -1e6;
      return (i - u <= gap ? 1e9 : 0) + u * 1000 + (hash32(dayNumber(day) * 131 + p.born) % 1000);
    };
    const pick = people.reduce((a, b) => (score(b) < score(a) ? b : a));
    out.push({ day, slug: pick.slug, ages: pickAges(pick, dayNumber(day)) });
    lastUsed.set(pick.slug, i);
    day = addDays(day, 1);
  }
  return out;
}

/** その日の問題。表にその日があれば、その人と年で出す（あとから年を書き足しても、その日の問題は変わらない）。 */
export function dailyPuzzle(data, ymd, schedule = []) {
  const seed = hash32(dayNumber(ymd)) ^ 0x5bd1e995;
  const row = schedule.find((e) => e.day === ymd);
  if (row) {
    const pz = makePuzzle(data, row.slug, row.ages, seed);
    if (pz) return pz;
  }
  const people = usablePeople(data);
  if (!people.length) return null;
  const p = people[dayNumber(ymd) % people.length];
  return makePuzzle(data, p.slug, pickAges(p, dayNumber(ymd)), seed);
}

/** れんしゅう。seed が同じなら同じ問題。skip の人は（ほかにいれば）出さない。 */
export function practicePuzzle(data, seed, skip = '') {
  const rnd = mulberry32(hash32(seed));
  const all = usablePeople(data);
  const people = all.length > 1 ? all.filter((p) => p.slug !== skip) : all;
  if (!people.length) return null;
  const p = people[Math.floor(rnd() * people.length)];
  const s = Math.floor(rnd() * 4294967296);
  return makePuzzle(data, p.slug, pickAges(p, s), s);
}

/** 送る文（4行まで）。 */
export function shareText(puzzle, guesses, label) {
  const marks = puzzle.rounds.map((r, i) => (Number.isInteger(guesses[i]) ? markOf(guesses[i], r.age) : '・')).join('');
  return '何歳のときの話？ ' + label + '\n' + puzzle.person.short + 'の一生 ' + totalOf(puzzle, guesses) + '点／500\n' + marks;
}
