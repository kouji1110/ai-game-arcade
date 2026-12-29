/**
 * 「かくしごとは数字に出る」 (/stories/tokuni-nashi/kakushigoto/): what the wife does in 「とくになし」, between two people.
 * Somebody hides one thing and chooses which words make their number jump; whoever gets the link says three words and guesses.
 * The whole of it travels in the link: nothing goes to the server.
 */
export const MOST = { secret: 30, word: 10, guess: 24 } as const;
export const TRIES = 3;

/** How the guesser's round went, sent along with a secret of their own. */
export interface Reply { word: string; upper: number; guess: string }
export interface Secret { secret: string; jump: string; little?: string; plain: string[]; reply?: Reply }
export interface Sample extends Secret { who: string; arm: 'kame' | 'bus' | 'mic' }

export const SAMPLES: readonly Sample[] = [
  { who: '町の放送係', arm: 'mic', secret: 'きのうの迷子のお知らせは、わたしのこと', jump: '迷子', little: '地図', plain: ['マイク', 'お弁当', '夕方のチャイム'] },
  { who: '3番バスの運転手', arm: 'bus', secret: '休みの日は、毎週3番バスに乗っている', jump: '休みの日', little: '窓ぎわ', plain: ['手ぶくろ', '切符', '目ざまし'] },
  { who: 'カメの部長', arm: 'kame', secret: '冬眠で休んだ日に、相撲を見に行った', jump: '相撲', little: '冬眠', plain: ['レタス', 'こうら', '名刺'] },
];

/** Words that make nobody's heart beat, for the three places the hider need not think about. */
export const CALM = ['ようかん', '通帳', '冷蔵庫', '洗たく機', '傘', 'きのうの夜', '押し入れ', '合かぎ', '牛乳', '体重計', '本だな', '郵便', 'くつ下', '写真', 'レシート'] as const;
/** Three of them, none of which the hider already uses. */
export function calmWords(used: readonly string[], rand: () => number = Math.random): string[] {
  const left = CALM.filter((w) => !used.includes(w));
  return Array.from({ length: 3 }, () => left.splice(Math.floor(rand() * left.length), 1)[0]!);
}

export const cut = (v: unknown, most: number): string => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, most).join('') : '');

/** The same secret always gives the same numbers, however often the page is opened. */
function dice(text: string): () => number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
  };
}
export const lowerOf = (upper: number): number => Math.round(upper / 2 + 14);

export interface Round {
  /** The number of somebody nobody has asked yet. */
  calm: number;
  words: { word: string; upper: number }[];
  /** Once it has been said. */
  after: number;
  /** Whoever has just heard it has something to hide too. */
  yours: number;
}
/** Nobody reaches 180, where the clinic of the story wants a call. */
export function roundOf(s: Secret): Round {
  const r = dice(`${s.secret}|${s.jump}|${s.little ?? ''}|${s.plain.join('|')}`);
  const between = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const calm = between(130, 138);
  const words = [
    { word: s.jump, upper: calm + between(34, 40) },
    ...(s.little ? [{ word: s.little, upper: calm + between(15, 21) }] : []),
    ...s.plain.map((word) => ({ word, upper: calm + between(-3, 3) })),
  ];
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [words[i], words[j]] = [words[j]!, words[i]!];
  }
  return { calm, words, after: calm - between(3, 6), yours: between(148, 157) };
}

export function hashOf(s: Secret): string {
  return `#h=${packed([s.secret, s.jump, s.little ?? '', s.plain, ...(s.reply ? [[s.reply.word, s.reply.upper, s.reply.guess]] : [])])}`;
}
/** Anyone can write a link, so everything in it is cut and checked again. */
export function readHash(hash: string): Secret | undefined {
  const code = /^#h=([\w-]{8,1600})$/.exec(hash)?.[1];
  if (!code) return undefined;
  try {
    const raw = unpacked(code);
    if (!Array.isArray(raw)) return undefined;
    const [secret, jump, little] = [cut(raw[0], MOST.secret), cut(raw[1], MOST.word), cut(raw[2], MOST.word)];
    const plain = (Array.isArray(raw[3]) ? raw[3] : []).slice(0, 3).map((w) => cut(w, MOST.word)).filter(Boolean);
    const words = [jump, ...(little ? [little] : []), ...plain];
    if (!secret || !jump || plain.length !== 3 || new Set(words).size !== words.length) return undefined;
    const back = Array.isArray(raw[4]) ? raw[4] : undefined;
    const reply = back && cut(back[0], MOST.word) && Number.isInteger(back[1]) && back[1] > 100 && back[1] < 180
      ? { word: cut(back[0], MOST.word), upper: back[1] as number, guess: cut(back[2], MOST.guess) } : undefined;
    return { secret, jump, ...(little && { little }), plain, ...(reply && { reply }) };
  } catch {
    return undefined;
  }
}

/** What the friend saw, on its way home to the one who hid something: the words in the order they were said, and the answer. */
export interface Seen { calm: number; said: { word: string; upper: number }[]; guess: string }
const packed = (value: unknown): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpacked = (code: string): unknown =>
  JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
const isNumber = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 100 && (v as number) < 180;

/** The secret itself is not in it: whoever opens it knows what they hid. */
export const seenHash = (s: Seen): string => `#r=${packed([s.calm, s.guess, ...s.said.flatMap((w) => [w.word, w.upper])])}`;
export function readSeen(hash: string): Seen | undefined {
  const code = /^#r=([\w-]{8,600})$/.exec(hash)?.[1];
  if (!code) return undefined;
  try {
    const raw = unpacked(code);
    if (!Array.isArray(raw) || raw.length !== 2 + TRIES * 2 || !isNumber(raw[0])) return undefined;
    const said = Array.from({ length: TRIES }, (_, i) => ({ word: cut(raw[2 + i * 2], MOST.word), upper: raw[3 + i * 2] as number }));
    if (said.some((w) => !w.word || !isNumber(w.upper))) return undefined;
    return { calm: raw[0], said, guess: cut(raw[1], MOST.guess) };
  } catch {
    return undefined;
  }
}
export const topOf = (said: Seen['said']): Seen['said'][number] => said.reduce((a, b) => (b.upper > a.upper ? b : a));

/** What goes with a link. It never says the secret nor which word is the right one. */
export const sendWords = (reply?: Reply): string =>
  reply
    ? `「${reply.word}」で${reply.upper}まで上がったの、見ました。こっちにもかくしごとが1つあるけど、当てられる？`
    : 'きょうも「とくになし」。でも1つかくしてます。ことばを3つ言って、当てられる？';
/** The answer waits behind the link, or there is nothing left to open. */
export const replyWords = (r: Reply): string => `血圧、${r.upper}まで上がってたよ。どのことばで上がったかと、わたしの答えはこの中。`;
export const turnWords = 'こんどは、そっちが「とくになし」って言う番。1つかくして送って。';
