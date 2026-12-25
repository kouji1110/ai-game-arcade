/**
 * 「実家のしおり」 (/tools/jikka-shiori/): who comes, where they sleep, what they do, as one state that fits into a link.
 * Nothing here touches the page. The pictures of the eight pages: jikka-shiori-pages.ts.
 *
 * **People hold these links** (fragments, never sent to the server): words from our lists travel as their place in the
 * list, so BRING, RULES, DUTIES and PLANS only ever grow at the end.
 */
import { JO, LIMIT, MOST, defaultState, fits, roomSize, toQuery as futonQuery, total, type Counts, type Jo } from './futon.ts';

export type Kind = 'a' | 'k' | 'b';
export const KINDS: Kind[] = ['a', 'k', 'b'];
export const KIND_NAME: Record<Kind, string> = { a: 'おとな', k: '子ども', b: '赤ちゃん' };

/** A word of ours (its place in the list) or the visitor's own. */
export type Word = number | string;

export interface Person {
  name: string;
  kind: Kind;
  /** Lives there: waits at the door instead of walking. */
  home: boolean;
  /** Place in `rooms`, -1 for nobody's room (goes home, or not decided). */
  room: number;
  /** null: no duty. */
  duty: Word | null;
}
export interface RoomPlan {
  name: string;
  /** 0: nobody measured it. */
  jo: Jo | 0;
}
export interface PlanLine {
  day: number;
  /** Minutes of the day, or -1. */
  at: number;
  what: Word;
}
export interface State {
  house: string;
  paper: number;
  from: number;
  to: number;
  people: Person[];
  rooms: RoomPlan[];
  plan: PlanLine[];
  bring: Word[];
  rules: Word[];
  last: string;
}

export const MOST_PEOPLE = 16;
export const MOST_ROOMS = 5;
export const MOST_PLAN = 12;
export const MOST_BRING = 14;
export const MOST_RULES = 8;
export const LONG = { house: 8, name: 7, room: 9, plan: 16, bring: 15, rule: 44, duty: 9, last: 32 } as const;

/* ---------- days: 28 December to 5 January ---------- */
export const DAYS = Array.from({ length: 9 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 28 + i));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, date: d.getUTCDate(), week: '日月火水木金土'[d.getUTCDay()]! };
});
export const dayName = (i: number): string => `${DAYS[i]!.month}/${DAYS[i]!.date}（${DAYS[i]!.week}）`;
export const nights = (s: State): number => s.to - s.from;
export const clock = (at: number): string => (at < 0 ? '' : `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}`);

/* ---------- words. Only ever add at the end. ---------- */
export interface Duty {
  name: string;
  say: string;
  /** Who may get it by lot. */
  who: Kind[];
}
export const DUTIES: readonly Duty[] = [
  { name: '何もしない係', say: 'いつも台所に立っている人。座っていてもらう。', who: [] },
  { name: 'かわいい係', say: 'いるだけでいい。', who: ['b'] },
  { name: 'くつ係', say: '玄関のくつをそろえる。何足あるか数える。', who: ['k', 'a'] },
  { name: 'お茶係', say: '自分が飲みたいとき、全員に聞く。', who: ['a'] },
  { name: '話を聞く係', say: 'いちばん話の長い人のとなりに座る。', who: ['a', 'k'] },
  { name: 'おこす係', say: '朝、全員を起こす。起こしかたは自由。', who: ['k', 'a'] },
  { name: 'リモコン係', say: '番組でもめたら、この人が決める。', who: ['k', 'a'] },
  { name: '写真係', say: '全員の写真を撮る。自分も1枚は写る。', who: ['a', 'k'] },
  { name: 'おふろ係', say: '次の人を呼びにいく。お湯を足す。', who: ['a', 'k'] },
  { name: 'ごみ係', say: '次のごみの日が何日かを先に調べる。', who: ['a'] },
  { name: 'ふとん係', say: '明るいうちにしく。朝はたたむまで。', who: ['a', 'k'] },
  { name: '買い出し係', say: '足りないものは、まとめて1回で買う。', who: ['a'] },
  { name: 'あそび係', say: '小さい子と1日1時間、本気で遊ぶ。', who: ['a', 'k'] },
  { name: 'そばゆで係', say: '時計を見る。話しかけられても見る。', who: ['a'] },
  { name: 'みかん係', say: 'かごが空になる前に足す。', who: ['k', 'a'] },
  { name: '電気係', say: 'トイレの電気は中に声をかけてから消す。', who: ['k', 'a'] },
];

/** {n} is the number of nights. */
export const BRING: readonly string[] = [
  '着がえ {n}日ぶん', '歯ブラシ', '自分の充電器', 'ねまき', 'のんでいる薬', 'マイナ保険証', 'おみやげ', 'お年玉',
  'あたたかいくつ下', '1年ぶんの写真', '話すことを1つ', 'おむつとおしりふき', '空のかばん（帰り用）', '冬休みの宿題', 'ハンカチ', '帰りの切符',
];
export const RULES: readonly string[] = [
  '同じ話は、3回めでも初めて聞く。',
  '「いつ帰るの？」は、「早く帰れ」という意味ではない。',
  '「おなかいっぱい」は、1回では伝わらない。3回言う。',
  'みかんは、おやつに入らない。',
  '結婚・仕事・体重の話は、本人が始めるまで待つ。',
  'お酒を飲む人は、車のかぎを玄関のかごに入れる。',
  'お年玉の中はその場で見ない。ろうかで見る。',
  'おふろの歌は、1人1曲まで。次の人が待っている。',
  '「何か手伝う？」と聞く前に立つ。',
  'スマホの使いかたの相談は、1日1人まで。',
  'こたつで寝ない。寝ている人の顔に絵をかかない。',
  'Wi-Fiのパスワードは、着いた日に全員に教える。',
  '古い写真を見つけても、見るのは片づけが終わってから。',
  '「何もいらない」と言われても何か持っていく。',
  '帰りの荷物は来たときより重い。かばんをあけておく。',
  '仏だんの前は走らない。',
];
export const PLANS: readonly { what: string; day: number; at: number }[] = [
  { what: '着く', day: 3, at: 15 * 60 },
  { what: '夕ごはん', day: 3, at: 18 * 60 },
  { what: '年こしそば', day: 3, at: 22 * 60 + 30 },
  { what: '除夜の鐘', day: 3, at: 23 * 60 + 45 },
  { what: 'おせちとお雑煮', day: 4, at: 9 * 60 },
  { what: 'お年玉をわたす', day: 4, at: 10 * 60 },
  { what: '初詣', day: 4, at: 11 * 60 },
  { what: '全員で写真', day: 4, at: 14 * 60 },
  { what: '初日の出', day: 4, at: 6 * 60 + 30 },
  { what: 'もちつき', day: 2, at: 10 * 60 },
  { what: '大そうじ', day: 2, at: 13 * 60 },
  { what: 'お墓まいり', day: 5, at: 10 * 60 },
  { what: '駅伝を見る', day: 5, at: 8 * 60 },
  { what: '書き初め', day: 5, at: 14 * 60 },
  { what: '帰る', day: 5, at: 15 * 60 },
  { what: 'たんじょう会', day: 4, at: 15 * 60 },
];

export const PAPERS = [
  { name: 'さくら', color: '#f3b6bd' },
  { name: 'レモン', color: '#f1dc78' },
  { name: 'わかくさ', color: '#b7d69a' },
  { name: 'みずいろ', color: '#a8cfe2' },
  { name: 'だいだい', color: '#f0b078' },
] as const;

export const bringWords = (w: Word, s: State): string =>
  typeof w === 'string' ? w : BRING[w]!.replace('着がえ {n}日ぶん', nights(s) ? `着がえ ${nights(s)}日ぶん` : '着がえ 1組');
export const ruleWords = (w: Word): string => (typeof w === 'string' ? w : RULES[w]!);
export const planWords = (w: Word): string => (typeof w === 'string' ? w : PLANS[w]!.what);
export const dutyWords = (w: Word | null): { name: string; say: string } | null =>
  w === null ? null : typeof w === 'string' ? { name: w, say: '' } : DUTIES[w]!;
export const nameOf = (p: Person, i: number): string => p.name.trim() || `${i + 1}人目`;

/** By day, then by clock; what has no time comes first. */
export const sortedPlan = (s: State): PlanLine[] => s.plan.toSorted((x, y) => x.day - y.day || x.at - y.at);

/* ---------- the example and an empty one ---------- */
export function sampleState(): State {
  const p = (name: string, kind: Kind, room: number, duty: number, home = false): Person => ({ name, kind, room, duty, home });
  return {
    house: '見本の家',
    paper: 1,
    from: 3,
    to: 5,
    people: [
      p('おばあちゃん', 'a', 0, 0, true),
      p('おじいちゃん', 'a', 0, 14, true),
      p('長女', 'a', 1, 3),
      p('長女の夫', 'a', 1, 4),
      p('小4', 'k', 1, 2),
      p('年長', 'k', 1, 5),
      p('長男', 'a', 2, 13),
      p('長男の妻', 'a', 2, 7),
      p('0歳', 'b', 2, 1),
    ],
    rooms: [{ name: '1階の奥', jo: 6 }, { name: '仏間', jo: 8 }, { name: '2階', jo: 6 }],
    plan: [0, 1, 2, 4, 5, 6, 7, 11, 14].map((i) => ({ day: PLANS[i]!.day, at: PLANS[i]!.at, what: i })),
    bring: [0, 1, 2, 4, 6, 10, 12],
    rules: [0, 2, 4, 6, 8],
    last: '',
  };
}

/** The same days, belongings and rules, but nobody of the example in it. */
export function emptyState(): State {
  return { ...sampleState(), house: '', people: [], rooms: [{ name: '', jo: 6 }] };
}

/* ---------- lots ---------- */
/** Hands out the duties again. Whoever does nothing keeps doing nothing; babies are what they are. */
export function drawDuties(people: readonly Person[], random: () => number = Math.random): Person[] {
  const used = new Set<number>(people.some((p) => p.duty === 0) ? [0] : []);
  return people.map((p) => {
    if (p.duty === 0) return p;
    if (p.kind === 'b') return { ...p, duty: 1 };
    const all = DUTIES.flatMap((d, i) => (d.who.includes(p.kind) ? [i] : []));
    const free = all.filter((i) => !used.has(i));
    const from = free.length ? free : all;
    const duty = from[Math.floor(random() * from.length)]!;
    used.add(duty);
    return { ...p, duty };
  });
}

/* ---------- rooms ---------- */
export function countsIn(s: State, room: number): Counts {
  const c: Counts = { a: 0, k: 0, b: 0 };
  for (const p of s.people) if (p.room === room) c[p.kind]++;
  return c;
}
export type Fit = 'unknown' | 'empty' | 'ok' | 'tight' | 'no';
/** Do the futons of a room fit (sizes and walking space: the tool その部屋に何人ねられる？). */
export function fitOf(s: State, room: number): Fit {
  const jo = s.rooms[room]!.jo;
  const c = countsIn(s, room);
  if (!total(c)) return 'empty';
  if (!jo) return 'unknown';
  if (c.a > LIMIT.a || c.k > LIMIT.k || c.b > LIMIT.b || total(c) > MOST) return 'no';
  const f = defaultState();
  const plan = { ...roomSize(jo, f.mat), door: f.door, furniture: [] };
  return fits(plan, c) ? 'ok' : fits(plan, c, true) ? 'tight' : 'no';
}
/** Everybody into the first room with space for their futon, in the order they are written; 6畳 rooms are added while there are too few. */
export function spread(s: State): State {
  const next: State = { ...s, rooms: s.rooms.map((r) => ({ ...r })), people: s.people.map((p) => ({ ...p, room: p.room < 0 ? -1 : -2 })) };
  for (const p of next.people) {
    if (p.room === -1) continue;
    for (let i = 0; i < MOST_ROOMS; i++) {
      if (i === next.rooms.length) next.rooms.push({ name: '', jo: 6 });
      p.room = i;
      if (fitOf(next, i) !== 'no') break;
    }
  }
  return next;
}
/** The address part that opens this room in the futon tool. */
export function futonLink(s: State, room: number): string {
  const f = defaultState();
  const jo = s.rooms[room]!.jo || 6;
  const c = countsIn(s, room);
  return futonQuery({ ...f, jo, ...roomSize(jo, f.mat), counts: { a: Math.min(c.a, LIMIT.a), k: Math.min(c.k, LIMIT.k), b: Math.min(c.b, LIMIT.b) } });
}

/* ---------- what the grown-ups get ready ---------- */
export interface Per {
  mochi: number;
  mikan: number;
}
export const PER: Per = { mochi: 2, mikan: 3 };
/** Counts for buying. A child eats half a grown-up's mochi (rounded up as a whole), a baby none of it. */
export function shopping(s: State, per: Per) {
  const n = (k: Kind) => s.people.filter((p) => p.kind === k).length;
  const [a, k, b] = [n('a'), n('k'), n('b')];
  const days = nights(s) + 1;
  return {
    eaters: a + k,
    futon: s.people.filter((p) => p.room >= 0).length,
    soba: a + k,
    mochi: Math.ceil(a * per.mochi + (k * per.mochi) / 2),
    mikan: (a + k) * per.mikan * days,
    days,
    babies: b,
  };
}

/* ---------- one person's part ---------- */
export function mineOf(s: State, i: number): string[] {
  const p = s.people[i]!;
  const out: string[] = [];
  const room = s.rooms[p.room];
  if (room) {
    const with_ = s.people.flatMap((o, j) => (j !== i && o.room === p.room ? [nameOf(o, j)] : []));
    out.push(`ねる部屋は「${room.name.trim() || `部屋${p.room + 1}`}」。${with_.length ? `${with_.join('・')}といっしょ。` : 'ひとりで使います。'}`);
  }
  const duty = dutyWords(p.duty);
  if (duty) out.push(`${duty.name}です。${duty.say}`);
  const first = sortedPlan(s)[0];
  if (first && !p.home) out.push(`はじまりは ${dayName(first.day)} ${clock(first.at)}「${planWords(first.what)}」。`);
  if (!p.home && s.bring.length) out.push(`もちものは${s.bring.length}つ。「もちもの」のページにあります。`);
  return out;
}

/* ---------- link ---------- */
const cut = (v: unknown, most: number): string => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ')].slice(0, most).join('') : '');
const int = (v: unknown, min: number, max: number, or: number): number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : or;
const words = (v: unknown, list: number, long: number, most: number): Word[] =>
  Array.isArray(v)
    ? v.slice(0, most).flatMap((w): Word[] => {
        if (typeof w === 'number') return int(w, 0, list - 1, -1) >= 0 ? [w] : [];
        const t = cut(w, long).trim();
        return t ? [t] : [];
      })
    : [];

const pack = (s: State): unknown[] => [
  1, s.house, s.paper, s.from, s.to,
  s.people.map((p) => [p.name, KINDS.indexOf(p.kind) + (p.home ? 3 : 0), p.room, p.duty]),
  s.rooms.map((r) => [r.name, r.jo]),
  s.plan.map((l) => [l.day, l.at, l.what]),
  s.bring, s.rules, s.last,
];

function unpack(raw: unknown): State | null {
  if (!Array.isArray(raw) || raw[0] !== 1) return null;
  const list = (v: unknown, most: number): unknown[][] => (Array.isArray(v) ? v.slice(0, most).filter((x) => Array.isArray(x)) : []);
  const rooms = list(raw[6], MOST_ROOMS).map((r): RoomPlan => ({ name: cut(r[0], LONG.room), jo: JO.find((j) => j === r[1]) ?? 0 }));
  const from = int(raw[3], 0, DAYS.length - 1, 3);
  return {
    house: cut(raw[1], LONG.house),
    paper: int(raw[2], 0, PAPERS.length - 1, 0),
    from,
    to: int(raw[4], from, DAYS.length - 1, from),
    people: list(raw[5], MOST_PEOPLE).map((p): Person => {
      const k = int(p[1], 0, 5, 0);
      const duty = typeof p[3] === 'string' ? cut(p[3], LONG.duty).trim() || null : int(p[3], 0, DUTIES.length - 1, -1);
      return { name: cut(p[0], LONG.name), kind: KINDS[k % 3]!, home: k >= 3, room: int(p[2], 0, rooms.length - 1, -1), duty: duty === -1 ? null : duty };
    }),
    rooms,
    plan: list(raw[7], MOST_PLAN).flatMap((l): PlanLine[] => {
      const [what] = words([l[2]], PLANS.length, LONG.plan, 1);
      return what === undefined ? [] : [{ day: int(l[0], 0, DAYS.length - 1, from), at: int(l[1], -1, 1439, -1), what }];
    }),
    bring: words(raw[8], BRING.length, LONG.bring, MOST_BRING),
    rules: words(raw[9], RULES.length, LONG.rule, MOST_RULES),
    last: cut(raw[10], LONG.last),
  };
}

export function encode(s: State): string {
  const bytes = new TextEncoder().encode(JSON.stringify(pack(s)));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
/** Null for anything that is not a しおり. */
export function decode(code: string): State | null {
  if (!/^[\w-]{20,6000}$/.test(code)) return null;
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    return unpack(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  } catch {
    return null;
  }
}
