/**
 * 「キリのいい日さがし」の計算（画面は src/pages/tools/kiriban.astro）。
 *
 * 時刻はすべて「その土地の壁の時計」を UTC のふりをして ms にしたもの（wall ms）で扱う。
 * こうすると、日付の足し算もかんたんで、テストも時差に左右されない。
 * 満月だけは本当の時刻が要るので、時差（分）を受けとる。
 */

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;
/** 平均の朔望月（満月から次の満月まで）。 */
export const SYNODIC = 29.530588853 * DAY;
/** 2000年1月21日 04:41（世界時）の満月。 */
export const FULL_MOON_EPOCH = Date.UTC(2000, 0, 21, 4, 41);
/** 地球が太陽のまわりを進む平均の速さ（km/秒）。 */
export const EARTH_KM_PER_SEC = 29.78;
/** 1億km を進むのにかかる時間。 */
export const OKU_KM = (1e8 / EARTH_KM_PER_SEC) * SECOND;

export type Unit = 'day' | 'week' | 'month' | 'hour' | 'minute' | 'second' | 'moon' | 'km';
export type Shape = 'round' | 'repdigit' | 'run';

export interface Milestone {
  unit: Unit;
  n: number;
  /** wall ms */
  at: number;
  shape: Shape;
  /** 「1万日たつ日」など（前に「生まれてから」などが付く）。 */
  label: string;
  /** 時刻まで意味があるか（時間・分・秒）。 */
  timed: boolean;
  /** 目安であることの断り。 */
  note?: string;
}

/** 日付の種類と、文の頭に付けることば。 */
export const KINDS = {
  birth: { label: '生まれた日', prefix: '生まれてから' },
  couple: { label: '付き合いはじめた日', prefix: '付き合いはじめてから' },
  wedding: { label: '結婚した日', prefix: '結婚してから' },
  work: { label: '仕事を始めた日', prefix: '仕事を始めてから' },
  pet: { label: 'ペットが家に来た日', prefix: '家に来てから' },
  other: { label: 'そのほかの日', prefix: 'その日から' },
} as const;
export type Kind = keyof typeof KINDS;

export function isKind(v: unknown): v is Kind {
  return typeof v === 'string' && Object.hasOwn(KINDS, v);
}

/** 同じ数字が minLen 桁以上ならぶ（1111, 22222）。 */
export function isRepdigit(n: number, minLen = 3): boolean {
  const s = String(n);
  // 9999 は 1万の前の日なので数えない
  return s.length >= minLen && /^([1-8])\1*$/.test(s);
}

/** 1から順にならぶ（1234, 123456789, 1234567890）。 */
export function isRun(n: number, minLen = 4): boolean {
  const s = String(n);
  return s.length >= minLen && '1234567890'.startsWith(s);
}

/** 1万・1億の区切りで読む数。キリのよくない数は 3けたのカンマ。 */
export function jpNum(n: number): string {
  if (n >= 1e8 && n % 1e4 === 0) {
    const oku = Math.floor(n / 1e8);
    const man = (n % 1e8) / 1e4;
    return man ? `${oku}億${man}万` : `${oku}億`;
  }
  if (n >= 1e4 && n % 1e4 === 0) return `${n / 1e4}万`;
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

interface Rule {
  /** n がキリのいい数なら、その形。 */
  shape: (n: number) => Shape | null;
  /** 調べる n の候補（max 以下）。 */
  candidates: (max: number) => number[];
}

/** steps: [n がこの値より小さいあいだ, この刻み] の表。 */
function rule(steps: [number, number][], repMin: number, runMin: number): Rule {
  const stepOf = (n: number) => steps.find(([below]) => n < below)?.[1] ?? steps[steps.length - 1][1];
  const shape = (n: number): Shape | null => {
    if (n <= 0) return null;
    if (n % stepOf(n) === 0) return 'round';
    if (isRepdigit(n, repMin)) return 'repdigit';
    if (isRun(n, runMin)) return 'run';
    return null;
  };
  const candidates = (max: number) => {
    const set = new Set<number>();
    let n = steps[0][1];
    while (n <= max) {
      set.add(n);
      n += stepOf(n);
      // 刻みが大きくなる境目で、大きい刻みの倍数にそろえる
      n = Math.ceil(n / stepOf(n)) * stepOf(n);
    }
    for (let len = repMin; len <= String(Math.floor(max)).length; len++) {
      for (let d = 1; d <= 8; d++) {
        const v = Number(String(d).repeat(len));
        if (v <= max) set.add(v);
      }
    }
    for (let len = runMin; len <= 10; len++) {
      const v = Number('1234567890'.slice(0, len));
      if (v <= max) set.add(v);
    }
    return [...set].filter((v) => shape(v)).sort((a, b) => a - b);
  };
  return { shape, candidates };
}

const RULES: Record<Unit, Rule> = {
  day: rule([[1000, 100], [Infinity, 1000]], 4, 4),
  week: rule([[1000, 100], [Infinity, 500]], 3, 4),
  month: rule([[Infinity, 100]], 3, 4),
  hour: rule([[100_000, 10_000], [Infinity, 100_000]], 5, 5),
  minute: rule([[10_000_000, 1_000_000], [Infinity, 10_000_000]], 7, 7),
  second: rule([[100_000_000, 10_000_000], [Infinity, 100_000_000]], 8, 8),
  moon: rule([[100, 50], [Infinity, 100]], 3, 4),
  // 億km の数
  km: rule([[10, 5], [100, 10], [Infinity, 100]], 3, 4),
};

export function shapeOf(unit: Unit, n: number): Shape | null {
  return RULES[unit].shape(n);
}

/** 暦の上で n か月後（その月にない日は月末にする）。時刻はそのまま。 */
export function addMonths(at: number, n: number): number {
  const d = new Date(at);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes());
}

/** start のあと（start を含む）最初の満月から数えて n 回目の満月（wall ms）。offsetMin は世界時からの時差（日本は 540）。 */
export function nthFullMoon(start: number, n: number, offsetMin = 540): number {
  const epoch = FULL_MOON_EPOCH + offsetMin * MINUTE;
  const k0 = Math.ceil((start - epoch) / SYNODIC);
  return epoch + (k0 + n - 1) * SYNODIC;
}

/** start から t までに見た満月の数。 */
export function fullMoonsBetween(start: number, t: number, offsetMin = 540): number {
  if (t < start) return 0;
  const epoch = FULL_MOON_EPOCH + offsetMin * MINUTE;
  const k0 = Math.ceil((start - epoch) / SYNODIC);
  const k1 = Math.floor((t - epoch) / SYNODIC);
  return Math.max(0, k1 - k0 + 1);
}

function atOf(unit: Unit, start: number, n: number, offsetMin: number): number {
  switch (unit) {
    case 'day':
      return start + n * DAY;
    case 'week':
      return start + n * WEEK;
    case 'month':
      return addMonths(start, n);
    case 'hour':
      return start + n * HOUR;
    case 'minute':
      return start + n * MINUTE;
    case 'second':
      return start + n * SECOND;
    case 'moon':
      return nthFullMoon(start, n, offsetMin);
    case 'km':
      return start + Math.round(n * OKU_KM);
  }
}

function labelOf(unit: Unit, n: number): string {
  switch (unit) {
    case 'day':
      return `${jpNum(n)}日たつ日`;
    case 'week':
      return `${jpNum(n)}週たつ日`;
    case 'month':
      return `${jpNum(n)}か月たつ日`;
    case 'hour':
      return `${jpNum(n)}時間たつとき`;
    case 'minute':
      return `${jpNum(n)}分たつとき`;
    case 'second':
      return `${jpNum(n)}秒たつとき`;
    case 'moon':
      return `${jpNum(n)}回目の満月`;
    case 'km':
      return `地球に乗って、太陽のまわりを${jpNum(n * 1e8)}km進んだ日`;
  }
}

const NOTES: Partial<Record<Unit, string>> = {
  moon: '満月の日は目安です。前後1日ずれることがあります。',
  km: '地球の平均の速さ（秒速29.78km）で数えた目安です。',
};

const SPAN: Record<Unit, number> = {
  day: DAY,
  week: WEEK,
  month: 30.436875 * DAY,
  hour: HOUR,
  minute: MINUTE,
  second: SECOND,
  moon: SYNODIC,
  km: OKU_KM,
};

export const UNITS = Object.keys(RULES) as Unit[];

/** start から years 年のあいだに来る、キリのいい時をぜんぶ（古い順）。 */
export function allMilestones(start: number, { years = 120, offsetMin = 540 } = {}): Milestone[] {
  const end = start + years * 365.2425 * DAY;
  const out: Milestone[] = [];
  for (const unit of UNITS) {
    const max = (end - start) / SPAN[unit] + 2;
    for (const n of RULES[unit].candidates(max)) {
      const at = atOf(unit, start, n, offsetMin);
      if (at > end) continue;
      out.push({
        unit,
        n,
        at,
        shape: RULES[unit].shape(n)!,
        label: labelOf(unit, n),
        timed: unit === 'hour' || unit === 'minute' || unit === 'second',
        note: NOTES[unit],
      });
    }
  }
  return out.sort((a, b) => a.at - b.at || UNITS.indexOf(a.unit) - UNITS.indexOf(b.unit));
}

/** wall ms の日のはじまり。 */
export function dayStart(at: number): number {
  return Math.floor(at / DAY) * DAY;
}

/** 今日（now の日）より前に終わっていない、次のキリのいい時（count 個まで）。 */
export function upcoming(list: readonly Milestone[], now: number, count = 30): Milestone[] {
  const today = dayStart(now);
  return list.filter((m) => (m.timed ? m.at >= now : dayStart(m.at) >= today)).slice(0, count);
}

/** 今日までの days 日のうちに過ぎたもの（新しい順）。 */
export function recentPast(list: readonly Milestone[], now: number, days = 30): Milestone[] {
  const today = dayStart(now);
  return list
    .filter((m) => {
      const done = m.timed ? m.at < now : dayStart(m.at) < today;
      return done && m.at >= today - days * DAY;
    })
    .reverse();
}

/** 今日から、その日まで何日か（今日なら 0）。 */
export function daysUntil(at: number, now: number): number {
  return Math.round((dayStart(at) - dayStart(now)) / DAY);
}

const WEEKDAYS = '日月火水木金土';

/** 「2027年3月4日（木）」。timed なら「 14:05」を足す。 */
export function formatWall(at: number, timed = false): string {
  const d = new Date(at);
  const s = `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WEEKDAYS[d.getUTCDay()]}）`;
  if (!timed) return s;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${s} ${hh}:${mm}`;
}

/** 「あと73日」「今日」「あした」。 */
export function untilText(at: number, now: number): string {
  const d = daysUntil(at, now);
  if (d === 0) return '今日';
  if (d === 1) return 'あした';
  if (d < 0) return `${-d}日前`;
  if (d >= 365 * 2) return `あと約${Math.floor(d / 365.2425)}年`;
  return `あと${jpNum(d)}日`;
}

/** "2000-01-31" と "07:30" を wall ms に。読めなければ null。 */
export function parseWall(date: string, time = ''): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  let hh = 0;
  let mm = 0;
  if (time) {
    const t = /^(\d{2}):(\d{2})/.exec(time);
    if (!t) return null;
    [hh, mm] = [Number(t[1]), Number(t[2])];
    if (hh > 23 || mm > 59) return null;
  }
  const at = Date.UTC(y, mo - 1, d, hh, mm);
  if (new Date(at).getUTCDate() !== d) return null;
  return at;
}

/** いまのブラウザの壁の時計を wall ms に。 */
export function wallNow(date = new Date()): number {
  return date.getTime() - date.getTimezoneOffset() * MINUTE;
}

// ---- ふたりの誕生日 ----

/** 満年齢（2月29日生まれは、ない年は3月1日に1つ上がる）。 */
export function ageOn(birth: number, at: number): number {
  const b = new Date(birth);
  const t = new Date(at);
  let age = t.getUTCFullYear() - b.getUTCFullYear();
  const bm = b.getUTCMonth();
  const bd = b.getUTCDate();
  const tm = t.getUTCMonth();
  const td = t.getUTCDate();
  if (tm < bm || (tm === bm && td < bd)) age--;
  return Math.max(0, age);
}

function birthdayIn(birth: number, year: number): number {
  const b = new Date(birth);
  const m = b.getUTCMonth();
  const d = b.getUTCDate();
  const at = Date.UTC(year, m, d);
  // 2月29日がない年は3月1日
  return new Date(at).getUTCMonth() === m ? at : Date.UTC(year, 2, 1);
}

export interface PairDay {
  key: string;
  at: number;
  label: string;
  note?: string;
}

/**
 * ふたりの誕生日 a・b から、ふたりならではのキリのいい日。
 * - 年下の人が、年上の人のちょうど半分・3分の1を生きた日
 * - ふたりの満年齢を足すと、10の倍数（と 77・88・99・111）になる日
 * - ふたりの生きた日数を足すと、1万の倍数とゾロ目になる日
 */
export function pairDays(a: number, b: number, { years = 120 } = {}): PairDay[] {
  const out: PairDay[] = [];
  const older = Math.min(a, b);
  const younger = Math.max(a, b);
  const end = older + years * 365.2425 * DAY;
  if (younger !== older) {
    const half = dayStart(2 * younger - older);
    out.push({
      key: 'half',
      at: half,
      label: '年下の人が、年上の人のちょうど半分の日数を生きた日',
      note: 'この日、ふたりの年の差と、年下の人の年が同じになります。',
    });
    const third = dayStart((3 * younger - older) / 2);
    out.push({ key: 'third', at: third, label: '年下の人が、年上の人のちょうど3分の1の日数を生きた日' });
  }
  // 満年齢の合計: 誕生日ごとに1つずつ増える
  const events: number[] = [];
  const y0 = new Date(younger).getUTCFullYear();
  const y1 = new Date(end).getUTCFullYear();
  for (let y = y0; y <= y1; y++) {
    for (const birth of [a, b]) {
      const at = birthdayIn(birth, y);
      if (at > younger && at <= end) events.push(at);
    }
  }
  events.sort((p, q) => p - q);
  const SUMS = new Set([77, 88, 99, 111]);
  const seen = new Set<number>();
  for (const at of events) {
    const sum = ageOn(a, at) + ageOn(b, at);
    if (seen.has(sum)) continue;
    if (sum > 0 && (sum % 10 === 0 || SUMS.has(sum))) {
      seen.add(sum);
      out.push({ key: `sum-${sum}`, at, label: `ふたりの年を足すと${sum}歳になる日` });
    }
  }
  // 生きた日数の合計: (t - a) + (t - b) = N日
  for (let n = 10_000; ; n += 10_000) {
    const at = dayStart(Math.ceil((a + b + n * DAY) / 2 / DAY) * DAY);
    if (at > end) break;
    if (at < younger) continue;
    out.push({ key: `days-${n}`, at, label: `ふたりの生きた日数を足すと${jpNum(n)}日になる日` });
  }
  for (const n of [11_111, 22_222, 33_333, 44_444, 55_555, 66_666]) {
    const at = dayStart(Math.ceil((a + b + n * DAY) / 2 / DAY) * DAY);
    if (at >= younger && at <= end)
      out.push({ key: `days-${n}`, at, label: `ふたりの生きた日数を足すと${jpNum(n)}日になる日` });
  }
  return out.sort((p, q) => p.at - q.at);
}

// ---- カレンダー ----

function icsDate(at: number): string {
  const d = new Date(at);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
}

function icsEscape(s: string): string {
  return s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
}

/** 終日の予定1つの .ics。stamp は作った時刻（UTC の ms）。 */
export function icsEvent(at: number, title: string, stamp: number, uid: string): string {
  const next = at + DAY;
  const s = new Date(stamp).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ai.degucha.com//kiriban//JA',
    'BEGIN:VEVENT',
    `UID:${uid}@ai.degucha.com`,
    `DTSTAMP:${s}`,
    `DTSTART;VALUE=DATE:${icsDate(at)}`,
    `DTEND;VALUE=DATE:${icsDate(next)}`,
    `SUMMARY:${icsEscape(title)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
