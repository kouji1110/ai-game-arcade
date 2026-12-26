/**
 * カメが着くころ、戻ります (/tools/riseki/): a sign for the screen of somebody who leaves the desk. The tortoise walks across
 * it and reaches his cushion at the minute they said. No screen in here: where he is, what he meets, what is told afterwards.
 */
export interface Reason {
  id: string;
  name: string;
  /** On the sign, as large as it goes. */
  say: string;
  /** Minutes that are chosen when it is pressed. */
  usual: number;
  wall: string;
  ink: 'dark' | 'light';
}
export const REASONS: readonly Reason[] = [
  { id: 'sugu', name: 'すぐ', say: 'すぐ戻ります', usual: 10, wall: '#8fbcd6', ink: 'dark' },
  { id: 'hiru', name: 'お昼', say: 'お昼です', usual: 60, wall: '#f0a24a', ink: 'dark' },
  { id: 'kaigi', name: '会議', say: '会議中です', usual: 30, wall: '#20325c', ink: 'light' },
  { id: 'soto', name: '外出', say: '外に出ています', usual: 30, wall: '#2f7a5f', ink: 'light' },
  { id: 'nemui', name: '仮眠', say: '仮眠中です', usual: 15, wall: '#51406f', ink: 'light' },
];
export const MINUTES = [10, 15, 30, 60] as const;
export const LONGEST = 12 * 60;

export type ThingId = 'keshigomu' | 'yunomi' | 'fusen' | 'clip' | 'koyomi' | 'denwa' | 'saboten' | 'mikan' | 'hon' | 'megane' | 'keyboard' | 'kagami' | 'wagomu';
export interface Thing {
  id: ThingId;
  /** While he is at it. */
  now: string;
  /** Told to whoever comes back. */
  later: string;
  /** He goes over it: how high it is and how wide, in units of the picture. */
  over?: { high: number; wide: number };
}
export const THINGS: readonly Thing[] = [
  { id: 'keshigomu', now: '消しゴムをのぼっています', later: '消しゴムをのぼって、おりました。よけたほうが早かったです。', over: { high: 26, wide: 74 } },
  { id: 'yunomi', now: '湯のみの湯気を見ています', later: '湯のみの前で湯気を見ました。長めに見ました。' },
  { id: 'fusen', now: 'ふせんをふみました', later: 'ふせんをふみました。1枚、こうらについています。', over: { high: 3, wide: 60 } },
  { id: 'clip', now: 'クリップをまたいでいます', later: 'クリップを1つずつ、ていねいにまたぎました。', over: { high: 5, wide: 80 } },
  { id: 'koyomi', now: 'カレンダーを読んでいます', later: 'カレンダーを読みました。月曜日だけ、2回読みました。' },
  { id: 'denwa', now: '電話の前を通っています', later: '電話の前を通りました。鳴っても出ない顔でした。' },
  { id: 'saboten', now: 'サボテンとにらみあっています', later: 'サボテンとにらみあって、引き分けました。' },
  { id: 'mikan', now: 'みかんのにおいをかいでいます', later: 'みかんのにおいをかぎました。食べてはいません。' },
  { id: 'hon', now: '本の山をのぼっています', later: '本の山をこえました。てっぺんで1回休みました。', over: { high: 44, wide: 100 } },
  { id: 'megane', now: 'めがねごしに見ています', later: 'めがねをのぞきました。世界が少しだけ大きかったです。' },
  { id: 'keyboard', now: 'キーボードをわたっています', later: 'キーボードをわたりました。「っっっっっｐ」と書いてあります。', over: { high: 12, wide: 116 } },
  { id: 'kagami', now: '鏡の前で待っています', later: '鏡のカメと、道をゆずりあいました。むこうも、ゆずりませんでした。' },
  { id: 'wagomu', now: '輪ゴムをくぐっています', later: '輪ゴムをくぐりました。くぐらなくても通れました。', over: { high: 4, wide: 70 } },
];

/** So many centimetres a minute: he does not hurry for anybody. */
export const CM_A_MINUTE = 1.8;
export const cmOf = (minutes: number): number => Math.round(minutes * CM_A_MINUTE);

export interface Leave {
  reason: Reason;
  /** Milliseconds. */
  from: number;
  due: number;
  things: readonly Thing[];
}

/** `n` things in an order of their own every time, never two to climb side by side. */
export function thingsFor(seed: number, n: number): Thing[] {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 3; i++) rnd();
  const rest = [...THINGS];
  const out: Thing[] = [];
  while (out.length < n && rest.length) {
    const high = (t?: Thing) => (t?.over?.high ?? 0) > 20;
    const fits = rest.filter((t) => !(high(t) && high(out.at(-1))));
    const pool = fits.length ? fits : rest;
    const pick = pool[Math.floor(rnd() * pool.length)]!;
    rest.splice(rest.indexOf(pick), 1);
    out.push(pick);
  }
  return out;
}

/** How far he has come: 0 at the edge of the desk, 1 on the cushion. */
export const wayOf = (l: Pick<Leave, 'from' | 'due'>, now: number): number =>
  Math.min(1, Math.max(0, (now - l.from) / Math.max(1, l.due - l.from)));
/** Where the i-th of `n` things stands on the way. */
export const placeOf = (i: number, n: number): number => 0.1 + (0.78 * (i + 0.5)) / n;
/** The thing he is at. */
export function meets(way: number, n: number): number {
  const i = Array.from({ length: n }, (_, k) => k).find((k) => Math.abs(way - placeOf(k, n)) < 0.3 / n);
  return i ?? -1;
}
export const lateBy = (l: Pick<Leave, 'due'>, now: number): number => Math.max(0, Math.floor((now - l.due) / 60_000));

const span = (m: number) => (m < 60 ? `${m}分` : `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}`);

/** The line at the foot of the sign. */
export function newsOf(l: Leave, now: number): string {
  const way = wayOf(l, now);
  if (way >= 1) {
    const late = lateBy(l, now);
    return late ? `先に着きました。かわりに、はんこを${late}枚おしています` : '着きました。もう戻るはずです';
  }
  const at = meets(way, l.things.length);
  if (at >= 0) return l.things[at]!.now;
  const left = Math.ceil((l.due - now) / 60_000);
  return `座ぶとんまであと${Math.max(1, cmOf(left))}cm`;
}

export interface Report {
  head: string;
  lines: string[];
}
/** What whoever comes back is told. `came` = when somebody left a mark, as 「10:42」. */
export function reportOf(l: Leave, now: number, came: readonly string[] = []): Report {
  const way = wayOf(l, now);
  const gone = Math.max(0, Math.round((now - l.from) / 60_000));
  const met = l.things.filter((_, i) => way > placeOf(i, l.things.length)).slice(-3).map((t) => t.later);
  const late = lateBy(l, now);
  const walked = cmOf((Math.min(now, l.due) - l.from) / 60_000);
  const end =
    way < 1 ? `座ぶとんまであと${Math.max(1, cmOf((l.due - now) / 60_000))}cmでした。くやしそうには見えません。`
    : late ? `カメの部長のほうが${span(late)}早く着きました。書類を${late}枚、ぜんぶ「保留」にしてあります。`
    : 'ほとんど同時です。カメの部長は自分の勝ちだと思っています。';
  const visits = came.length ? [`${came.slice(0, 4).join('、')}${came.length > 4 ? 'など' : ''}に来た人がいます。`] : [];
  return { head: gone < 1 ? `まだ1分もたっていません` : `${span(gone)}で${walked}cm`, lines: [...visits, ...met, end] };
}

/** 「13:00」 of today, or of tomorrow when that has passed. Undefined when it is no time or too far away. */
export function dueFrom(clock: string, now: Date): number | undefined {
  const m = /^(\d{1,2}):(\d{2})$/.exec(clock);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return undefined;
  const d = new Date(now);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  return d.getTime() - now.getTime() <= LONGEST * 60_000 ? d.getTime() : undefined;
}
export const clockOf = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};
