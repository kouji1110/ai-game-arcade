/**
 * 「ことばでさがす」 (/sagasu/): one word, looked up through every work of the site and every
 * year of the lives. The texts come from /sagasu.json (made at build time); the search runs in
 * the browser, so what a visitor types is never sent anywhere.
 */
export const SAGASU_KINDS = ['ゲーム', '小説', '一生', 'ラジオ', '絵', 'ツール', '実験室', '図鑑', 'ミステリー', 'ページ'] as const;
export type SagasuKind = (typeof SAGASU_KINDS)[number];

export interface SagasuWork {
  k: SagasuKind;
  /** Title, or the name of a person. */
  t: string;
  /** Reading of the title, in hiragana. */
  y?: string;
  h: string;
  /** The address of a small picture, where the work has one. */
  p?: string;
  /** Lives: the person's colour and year of birth. */
  u?: number;
  b?: number;
  /** Texts. For a life, `a` is the age. `off`: why the line is not to be read on the page as it opens (a word for the label). */
  l: { a?: number; s: string; off?: string }[];
}

/** One letter in, one letter out, so that a place in the folded text is a place in the text. Kana stay as written. */
export function fold(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const f = text[i].normalize('NFKC').toLowerCase();
    out += f.length === 1 ? f : text[i];
  }
  return out;
}

const KANA = /^[\u3041-\u309fー]+$/;
const KATA = /^[\u30a1-\u30faー]+$/;
const isKata = (c: string | undefined) => !!c && /[\u30a1-\u30faー]/.test(c);
const isKanji = (c: string | undefined) => !!c && /[一-龥々]/.test(c);

/** The words asked for. One kana alone would match nearly everything, so it is left out. */
export function termsOf(query: string): string[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return [...new Set(words)].filter((w) => w.length > 1 || !/^[\u3041-\u309f\u30a1-\u30faー]$/.test(w)).slice(0, 4);
}

/** The same thing written in more than one way on this site: asking for one asks for all. */
const SAME: readonly (readonly string[])[] = [
  ['カメ', '亀'], ['猫', 'ねこ', 'ネコ'], ['犬', 'いぬ', 'イヌ'], ['長ぐつ', '長靴', 'ながぐつ'], ['みかん', 'ミカン', '蜜柑'], ['羊', 'ひつじ', 'ヒツジ'],
  ['手袋', '手ぶくろ', 'てぶくろ'], ['かぎ', '鍵'], ['布団', 'ふとん'], ['お年玉', 'おとしだま'], ['割り勘', '割りかん', 'わりかん'], ['部長', 'ぶちょう'],
  ['子ども', 'こども', '子供'], ['おばあさん', 'おばあちゃん', '祖母'], ['おじいさん', 'おじいちゃん', '祖父'], ['金魚', 'きんぎょ'], ['卵', '玉子', 'たまご'],
  ['席替え', '席決め', '席順'], ['決める', 'きめる'], ['食べる', 'たべる'], ['送る', 'おくる'], ['分ける', 'わける'], ['包む', 'つつむ'], ['並べる', 'ならべる'],
  ['選ぶ', 'えらぶ'], ['探す', 'さがす'], ['数える', 'かぞえる'], ['歩く', 'あるく'], ['走る', 'はしる'], ['眠る', '眠い', 'ねむる', 'ねむい'], ['電車', 'でんしゃ'], ['雪', 'ゆき'],
];
export const sameAs = (term: string): readonly string[] =>
  SAME.find((g) => g.includes(term)) ?? (term === 'かめ' ? sameAs('カメ') : [term]);

/**
 * Where a word is in a text, as a word: 「カメ」 is not in 「カメラ」, 「かめ」 not in 「確かめる」
 * (a kana word right after a kanji is nearly always the tail of that kanji's own word).
 */
function wordAt(text: string, term: string, loose: boolean): number[] {
  const at: number[] = [];
  const [kana, kata] = [KANA.test(term), KATA.test(term)];
  for (let i = text.indexOf(term); i !== -1; i = text.indexOf(term, i + term.length)) {
    const [before, after] = [text[i - 1], text[i + term.length]];
    if (loose || !((kana && isKanji(before)) || (kata && (isKata(before) || isKata(after))))) at.push(i);
  }
  return at;
}

export interface Hit {
  a?: number;
  off?: string;
  s: string;
  /** Where the words are: [from, to) */
  at: [number, number][];
}
export interface Found {
  work: SagasuWork;
  /** The title itself has the word. */
  titled: boolean;
  /** How many of the words the title has. */
  named: number;
  hits: Hit[];
  /** How many times the words come up in the texts. */
  count: number;
}

/** Each term is a list of ways to write it. */
export function placesOf(folded: string, terms: readonly (readonly string[])[], loose = false): [number, number][] {
  const at = terms.flatMap((ways) => ways.flatMap((w) => wordAt(folded, w, loose).map((i): [number, number] => [i, i + w.length])));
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
function find(works: readonly SagasuWork[], terms: readonly (readonly string[])[], loose: boolean): Found[] {
  const has = (text: string, ways: readonly string[]) => ways.some((w) => wordAt(text, w, loose).length > 0);
  return works.flatMap((work): Found[] => {
    const head = fold(`${work.t} ${work.y ?? ''}`);
    const lines = work.l.map((line) => ({ line, f: fold(line.s) }));
    if (!terms.every((t) => has(head, t) || lines.some((l) => has(l.f, t)))) return [];
    const full = lines.filter((l) => terms.every((t) => has(l.f, t)));
    const some = full.length ? full : lines.filter((l) => terms.some((t) => has(l.f, t)));
    const hits = some.map(({ line, f }) => ({ ...line, at: placesOf(f, terms, loose) }));
    return [{ work, titled: terms.every((t) => has(head, t)), named: terms.filter((t) => has(head, t)).length, hits, count: hits.reduce((n, h) => n + h.at.length, 0) }];
  });
}

/** Whole words first; only when there are none, any place where the letters stand in a row. */
export function search(works: readonly SagasuWork[], query: string): Found[] {
  const terms = termsOf(query).map(sameAs);
  if (!terms.length) return [];
  const found = find(works, terms, false);
  return found.length ? found : find(works, terms, true);
}

/** A title as somebody may remember it: in one kind of kana, without marks and spaces. */
const bare = (t: string) => [...fold(t)].map(hira).join('').replace(/[\s、。・,.!?「」『』()\-〜~]/g, '');
const pairs = (t: string) => new Set(Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2)));
/** 「もしかして」: works whose title or its reading is nearly what was typed, the nearest first; none when nothing is near. */
export function nearTitles(works: readonly SagasuWork[], query: string, most = 3): SagasuWork[] {
  const q = bare(query);
  if (q.length < 2) return [];
  const mine = pairs(q);
  const likeness = (title: string) => {
    const t = bare(title);
    if (t.length > 1 && (t.includes(q) || q.includes(t))) return 1;
    const own = pairs(t);
    // Two kanji side by side say as much as three kana.
    const same = [...mine].filter((p) => own.has(p)).reduce((n, p) => n + (/^[一-龥]{2}$/.test(p) ? 2 : 1), 0);
    // Half a title counts as well: people type its beginning. One pair of kana alone is chance.
    return same < 2 ? 0 : Math.max((2 * same) / (mine.size + own.size), (same / mine.size) * 0.8);
  };
  return works
    .map((work) => ({ work, near: Math.max(likeness(work.t), work.y ? likeness(work.y) : 0) }))
    .filter((x) => x.near >= 0.45)
    .toSorted((a, b) => b.near - a.near)
    .slice(0, most)
    .map((x) => x.work);
}

/** What is left of 「電話のゲーム」 or 「猫がひざに」 without the little words between, and the kind of work it asks for. */
export function piecesOf(query: string): { words: string; kind?: SagasuKind } {
  const kind = (['ゲーム', '小説', 'ラジオ', 'ツール', '図鑑'] as const).find((k) => query.trim().endsWith(k));
  const words = fold(kind ? query.trim().slice(0, -kind.length) : query)
    .split(/やつ|みたいな|[のがをにはでとへも、。\s]/)
    .filter((w) => w.length > 1 || isKanji(w));
  return { words: words.join(' '), kind };
}

/** Titles first (「席をきめる」 leads to 「席替え」: one of its words is in the title), then the works where the word comes up most. */
export const ranked = (found: readonly Found[]): Found[] =>
  found.toSorted((a, b) => Number(b.titled) - Number(a.titled) || b.named - a.named || b.count - a.count);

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

/**
 * `#:~:text=` for a line of a story: the browser opens the page at that line. Browsers only find a
 * text that begins and ends where words do, so it is cut at the marks around the word, not by length.
 */
export function textFragment(hit: Hit): string {
  if (hit.off) return '';
  const stop = /[、。「」『』（）！？…―\s]/;
  const [from, to] = hit.at[0] ?? [0, 0];
  let [a, b] = [from, to];
  while (a > 0 && !stop.test(hit.s[a - 1])) a--;
  while (b < hit.s.length && !stop.test(hit.s[b])) b++;
  return a < b ? `#:~:text=${encodeURIComponent(hit.s.slice(a, b)).replace(/-/g, '%2D')}` : '';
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

/** Common words typed in kana: the page looks for the usual writing first (「はし」 as it is would find 「はしる」). */
const WRITTEN: Readonly<Record<string, string>> = {
  ゆき: '雪', でんわ: '電話', ちず: '地図', はし: '橋', ふね: '船', さかな: '魚', かぞえる: '数える', かさ: '傘', まど: '窓',
  とけい: '時計', てがみ: '手紙', きっぷ: '切符', くつ: '靴', せん: '線', せんせい: '先生',
  なまえ: '名前', えき: '駅', うみ: '海', やま: '山', かわ: '川', そら: '空', ほし: '星', つき: '月', あめ: '雨', かぜ: '風',
  はる: '春', なつ: '夏', あき: '秋', ふゆ: '冬', よる: '夜', あさ: '朝', はは: '母', ちち: '父', そぼ: '祖母', そふ: '祖父', むすめ: '娘', むすこ: '息子',
  いもうと: '妹', おとうと: '弟', あに: '兄', あね: '姉', がっこう: '学校', うた: '歌', おと: '音', こえ: '声', いろ: '色', て: '手', かお: '顔', みみ: '耳',
  じしん: '地震', しゃしん: '写真', でんしゃ: '電車', みせ: '店', まち: '町', いえ: '家', にわ: '庭', ゆび: '指', ゆめ: '夢', しま: '島', みなと: '港',
  ねんがじょう: '年賀状', てんき: '天気', かね: '鐘', もうふ: '毛布', りょうり: '料理', しごと: '仕事', やくそく: '約束', おかね: 'お金', かぞく: '家族', でんき: '電気',
};
const hira = (w: string) => (KATA.test(w) ? [...w].map((c) => (c === 'ー' ? c : String.fromCharCode(c.charCodeAt(0) - 0x60))).join('') : w);
/** The query with its kana words in their usual writing, or undefined when nothing changes. */
export function written(query: string): string | undefined {
  const words = query.trim().split(/\s+/);
  const next = words.map((w) => WRITTEN[hira(fold(w))] ?? w);
  return next.some((w, i) => w !== words[i]) ? next.join(' ') : undefined;
}
