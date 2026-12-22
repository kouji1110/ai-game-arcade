/**
 * 「ことばでさがす」 (/sagasu/): one word, looked up through every work of the site and every
 * year of the lives. The texts come from /sagasu.json (made at build time); the search runs in
 * the browser, so what a visitor types is never sent anywhere.
 */
export const SAGASU_KINDS = ['ゲーム', '小説', '一生', 'ラジオ', '絵', 'ツール', 'ミステリー'] as const;
export type SagasuKind = (typeof SAGASU_KINDS)[number];

export interface SagasuWork {
  k: SagasuKind;
  /** Title, or the name of a person. */
  t: string;
  /** Reading of the title, in hiragana. */
  y?: string;
  h: string;
  /** Lives: the person's colour and year of birth. */
  u?: number;
  b?: number;
  /** Texts. For a life, `a` is the age. */
  l: { a?: number; s: string }[];
}

/** One letter in, one letter out, so that a place in the folded text is a place in the text. */
export function fold(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    let f = c.normalize('NFKC').toLowerCase();
    if (f.length !== 1) f = c;
    const n = f.charCodeAt(0);
    out += n >= 0x30a1 && n <= 0x30f6 ? String.fromCharCode(n - 0x60) : f;
  }
  return out;
}

/** The words asked for. One kana alone would match nearly everything, so it is left out. */
export function termsOf(query: string): string[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return [...new Set(words)].filter((w) => w.length > 1 || !/^[\u3041-\u309fー]$/.test(w)).slice(0, 4);
}

export interface Hit {
  a?: number;
  s: string;
  /** Where the words are: [from, to) */
  at: [number, number][];
}
export interface Found {
  work: SagasuWork;
  /** The title itself has the word. */
  titled: boolean;
  hits: Hit[];
  /** How many times the words come up in the texts. */
  count: number;
}

export function placesOf(folded: string, terms: readonly string[]): [number, number][] {
  const at: [number, number][] = [];
  for (const term of terms) {
    for (let i = folded.indexOf(term); i !== -1; i = folded.indexOf(term, i + term.length)) at.push([i, i + term.length]);
  }
  at.sort((a, b) => a[0] - b[0]);
  // 「雪 雪国」 and the like: overlapping places become one.
  return at.reduce<[number, number][]>((all, p) => {
    const last = all.at(-1);
    if (last && p[0] < last[1]) last[1] = Math.max(last[1], p[1]);
    else all.push([p[0], p[1]]);
    return all;
  }, []);
}

/** Works that have every word somewhere. Lines with all the words are preferred to lines with one. */
export function search(works: readonly SagasuWork[], query: string): Found[] {
  const terms = termsOf(query);
  if (!terms.length) return [];
  return works.flatMap((work): Found[] => {
    const head = fold(`${work.t} ${work.y ?? ''}`);
    const lines = work.l.map((line) => ({ line, f: fold(line.s) }));
    if (!terms.every((t) => head.includes(t) || lines.some((l) => l.f.includes(t)))) return [];
    const full = lines.filter((l) => terms.every((t) => l.f.includes(t)));
    const some = full.length ? full : lines.filter((l) => terms.some((t) => l.f.includes(t)));
    const hits = some.map(({ line, f }) => ({ ...line, at: placesOf(f, terms) }));
    return [{ work, titled: terms.every((t) => head.includes(t)), hits, count: hits.reduce((n, h) => n + h.at.length, 0) }];
  });
}

/** Titles first, then the works where the word comes up most. */
export const ranked = (found: readonly Found[]): Found[] =>
  found.toSorted((a, b) => Number(b.titled) - Number(a.titled) || b.count - a.count);

export interface Piece {
  s: string;
  hit: boolean;
}
/** The part of a line around its first hit, cut into plain and marked pieces. */
export function snippet(hit: Hit, around = 34): Piece[] {
  const [from, to] = hit.at[0] ?? [0, 0];
  // Start at the head of a sentence when one is near.
  let start = Math.max(0, from - around);
  if (start > 0) {
    const stop = Math.max(...['。', '」', '\u3000'].map((c) => hit.s.lastIndexOf(c, from - 1)));
    if (stop >= start) start = stop + 1;
  }
  const end = Math.min(hit.s.length, to + around + (from - start < around ? around - (from - start) : 0));
  const out: Piece[] = [];
  if (start > 0) out.push({ s: '…', hit: false });
  let i = start;
  for (const [a, b] of hit.at) {
    if (a >= end) break;
    if (a > i) out.push({ s: hit.s.slice(i, a), hit: false });
    out.push({ s: hit.s.slice(a, Math.min(b, end)), hit: true });
    i = Math.min(b, end);
  }
  if (i < end) out.push({ s: hit.s.slice(i, end), hit: false });
  if (end < hit.s.length) out.push({ s: '…', hit: false });
  return out;
}

/** `#:~:text=` for a line of a story: the browser opens the page at that line. */
export function textFragment(hit: Hit): string {
  const [from] = hit.at[0] ?? [0];
  const around = hit.s.slice(Math.max(0, from - 4), from + 14).trim();
  return `#:~:text=${encodeURIComponent(around).replace(/-/g, '%2D')}`;
}

export interface Dot {
  year: number;
  age: number;
  work: SagasuWork;
}
/** Every year of a life in which the word comes up, oldest first. */
export function dotsOf(found: readonly Found[]): Dot[] {
  return found
    .flatMap(({ work, hits }) =>
      work.b === undefined ? [] : [...new Set(hits.flatMap((h) => (h.a === undefined ? [] : [h.a])))].map((age) => ({ year: work.b! + age, age, work })),
    )
    .toSorted((a, b) => a.year - b.year);
}

/** Markdown and markup out, one paragraph a line. */
export function plainLines(body: string): string[] {
  return body
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<rt>[^<]*<\/rt>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:#{1,6}|[-*>]|\d+\.)\s+/, '').replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[ \t]+/g, ' ').trim())
    .filter((l) => l && !/^[-*_\s|:]+$/.test(l));
}

/** The search shows lines out of their place: the last part of a story stays out of it. */
export const beforeTheEnd = <T>(lines: readonly T[]): T[] => lines.slice(0, Math.ceil(lines.length * 0.7));

/** Words that run through works of different kinds; the page shows them with their counts. */
export const SAGASU_WORDS = [
  '雪', '電話', '長ぐつ', '地図', 'カメ', '橋', '鍵', '船', 'ラジオ', '魚', '数える', 'パン', '傘', '窓', '時計', '手紙', '切符', '猫', '布団', 'みかん', '靴', '線', '先生', '名前',
] as const;

/** Common words typed in kana. When the kana finds nothing, the page looks for the usual writing instead. */
const WRITTEN: Readonly<Record<string, string>> = {
  ゆき: '雪', でんわ: '電話', ちず: '地図', はし: '橋', かぎ: '鍵', ふね: '船', さかな: '魚', かぞえる: '数える', かさ: '傘', まど: '窓',
  とけい: '時計', てがみ: '手紙', きっぷ: '切符', ねこ: '猫', いぬ: '犬', ひつじ: '羊', ふとん: '布団', くつ: '靴', せん: '線', せんせい: '先生',
  なまえ: '名前', ながぐつ: '長ぐつ', えき: '駅', うみ: '海', やま: '山', かわ: '川', そら: '空', ほし: '星', つき: '月', あめ: '雨', かぜ: '風',
  はる: '春', なつ: '夏', あき: '秋', ふゆ: '冬', よる: '夜', あさ: '朝', はは: '母', ちち: '父', そぼ: '祖母', そふ: '祖父', むすめ: '娘', むすこ: '息子',
  いもうと: '妹', おとうと: '弟', あに: '兄', あね: '姉', がっこう: '学校', うた: '歌', おと: '音', こえ: '声', いろ: '色', て: '手', かお: '顔', みみ: '耳',
  じしん: '地震', しゃしん: '写真', でんしゃ: '電車', みせ: '店', まち: '町', いえ: '家', にわ: '庭', ゆび: '指', ゆめ: '夢', しま: '島', みなと: '港',
};
/** The query with its kana words in their usual writing, or undefined when nothing changes. */
export function written(query: string): string | undefined {
  const words = query.trim().split(/\s+/);
  const next = words.map((w) => WRITTEN[fold(w)] ?? w);
  return next.some((w, i) => w !== words[i]) ? next.join(' ') : undefined;
}
