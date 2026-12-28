/**
 * 紙をのせると字が光る (/tools/nazori/): the screen of a phone as a light table. Lengths are in millimetres of the real
 * paper; one line of the field is one sheet. Pure; tests/nazori.test.ts.
 */
export type KindId = 'hashi' | 'pochi' | 'noshi' | 'hoka';
export type Way = 'tate' | 'yoko';

export interface Kind {
  id: KindId;
  name: string;
  /** The paper, mm. Common sizes; what somebody has at hand may differ by a few. */
  w: number;
  h: number;
  way: Way;
  /** How large one letter is, mm. */
  mm: number;
  /** What stands there until somebody writes. */
  sample: string;
  hint: string;
}

export const KINDS: readonly Kind[] = [
  { id: 'hashi', name: '祝い箸の袋', w: 38, h: 205, way: 'tate', mm: 13, sample: 'はると\nゆい\nおとうさん', hint: '名前を1行に1人ずつ。1人ぶんずつ光ります。' },
  { id: 'pochi', name: 'ぽち袋', w: 65, h: 98, way: 'tate', mm: 11, sample: 'はるちゃんへ\nゆうくんへ', hint: '名前を1行に1人ずつ。1人ぶんずつ光ります。' },
  { id: 'noshi', name: 'のし袋', w: 48, h: 170, way: 'tate', mm: 15, sample: '御祝\n山田花子', hint: '1行めが上の字、2行めが名前です。1行ずつ光ります。' },
  { id: 'hoka', name: 'ほかの紙', w: 100, h: 140, way: 'yoko', mm: 12, sample: 'ありがとう', hint: '1行ずつ光ります。' },
];
export const kindOf = (id: string): Kind => KINDS.find((k) => k.id === id) ?? KINDS[0]!;

/** Words that are written often, one press each. `mm` is chosen to sit well on that paper. */
export interface Word { text: string; kind: KindId; way: Way; mm: number; hint: string }
export const WORDS: readonly Word[] = [
  { text: 'お年玉', kind: 'pochi', way: 'tate', mm: 16, hint: 'ぽち袋の表に書きます。' },
  { text: '御年賀', kind: 'noshi', way: 'tate', mm: 15, hint: '年始のあいさつの品に。2行めに名前を足せます。' },
  { text: '御祝', kind: 'noshi', way: 'tate', mm: 18, hint: 'お祝いを渡すときに。2行めに名前を足せます。' },
  { text: '内祝', kind: 'noshi', way: 'tate', mm: 18, hint: 'お祝いのお返しなどに。2行めに名前を足せます。' },
  { text: '御礼', kind: 'noshi', way: 'tate', mm: 18, hint: 'お礼を渡すときに。2行めに名前を足せます。' },
  { text: '寿', kind: 'hashi', way: 'tate', mm: 22, hint: '祝い箸の袋の上の字です。袋に印刷されていなければ書きます。' },
  { text: '海山', kind: 'hashi', way: 'tate', mm: 16, hint: '取り箸の袋に書く言葉です。' },
  { text: '迎春', kind: 'hoka', way: 'tate', mm: 30, hint: '年賀の封筒やカードに書きます。' },
  { text: '謹賀新年', kind: 'hoka', way: 'tate', mm: 22, hint: '年賀の封筒やカードに書きます。' },
];

/** What stands in the field after a word is pressed: a name already written under a word on a のし袋 stays. */
export function withWord(word: Word, field: string, from: KindId): string {
  const names = from === 'noshi' && word.kind === 'noshi' ? sheetsOf(field).slice(1) : [];
  return [word.text, ...names].join('\n');
}

export const MM_MIN = 6;
export const MM_MAX = 40;
export const LINE_MAX = 16;
export const LINES_MAX = 20;

/** One line, one sheet. Spaces go: on paper the pen decides where there is air. */
export function sheetsOf(text: string): string[] {
  return text
    .normalize('NFC')
    .replace(/〜/g, '～')
    .split('\n')
    .map((l) => [...l.replace(/\s/gu, '')].slice(0, LINE_MAX).join(''))
    .filter((l) => l !== '')
    .slice(0, LINES_MAX);
}

/** The name on a のし袋 is written smaller than what stands above it. */
export const mmOf = (kind: Kind, mm: number, line: number): number => (kind.id === 'noshi' && line > 0 ? Math.round(mm * 0.8 * 2) / 2 : mm);

/**
 * How many mm one CSS pixel is wide. No browser says it. Phones lie between 0.153 and 0.169, tablets near 0.192; the
 * paper is laid on it and looked at anyway.
 */
export const mmPerPx = (shorterSide: number): number => (shorterSide >= 700 ? 0.192 : 0.16);

export interface Lit {
  /** Letter size in CSS pixels. */
  px: number;
  /** The same in mm, as it stands on the screen. */
  mm: number;
  /** It had to become smaller to stay on the screen. */
  shrunk: boolean;
}

/** One line on a screen of `w` × `h` CSS pixels (what is free of buttons), letters set without gaps. */
export function fit(line: string, way: Way, mm: number, w: number, h: number, perPx: number): Lit {
  const n = Math.max(1, [...line].length);
  const along = way === 'tate' ? h : w;
  const across = way === 'tate' ? w : h;
  const want = mm / perPx;
  const px = Math.min(want, along / n, across / 1.1);
  return { px, mm: Math.round(px * perPx * 2) / 2, shrunk: px < want - 0.5 };
}

type Range = readonly [number, number];
export const rangesOf = (unicodeRange: string): Range[] =>
  unicodeRange.split(',').map((p) => {
    const [a, b] = p.trim().replace(/^U\+/i, '').split('-') as [string, string?];
    return [parseInt(a, 16), parseInt(b ?? a, 16)] as const;
  });

/** Letters the brush does not have: they come out in the phone's own type, and the page says so. */
export const missing = (text: string, ranges: readonly Range[]): string[] =>
  [...new Set([...text])].filter((c) => !/\s/.test(c) && !ranges.some(([a, b]) => c.codePointAt(0)! >= a && c.codePointAt(0)! <= b));
