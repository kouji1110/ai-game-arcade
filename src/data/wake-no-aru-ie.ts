/**
 * わけのある家: the book of the house. Every state of a thing has the day it began and `why`, the earlier day that led to it
 * (null: nobody knows, or it was always so). Checked by tests/wake-no-aru-ie.test.ts.
 * Visitors get only the days that have come (src/pages/wake-no-aru-ie.json.ts).
 */
export interface State {
  /** 1 is 22 December 2026. */
  day: number;
  as: string;
  why: number | null;
  /** What is asked when it is pressed on its day, and the thing in the picture that is the answer. Without it a press leads straight back. */
  ask?: string;
  by?: string;
  /** Also right: nobody can tell the two blue gloves apart. */
  or?: string;
  /** What the others say when they are blamed for it (the rest say what the thing was only doing: `ONLY`). */
  no?: Record<string, string>;
  /** Said instead of leading anywhere. */
  quiet?: string;
  /** Said from the next day on, when the day itself leads back. */
  later?: string;
}
export interface Thing {
  name: string;
  /** The colour of the line that is drawn between the days. */
  thread: 'aka' | 'ao' | 'yuzu' | 'snow';
  /** What it says when it is blamed for nothing. */
  only: string;
  states: State[];
}
const START = Date.UTC(2026, 11, 22);
/** The number of a day by its date; December belongs to 2026. */
export const at = (month: number, date: number): number => (Date.UTC(month === 12 ? 2026 : 2027, month - 1, date) - START) / 86_400_000 + 1;

const book: [number, number, string][] = [
  [12, 22, '冬至。ゆずの種を欠けた茶わんにまいた。'],
  [12, 23, '朝から大雪。手袋をして雪かき。'],
  [12, 24, 'ぬれた手袋を干した。'],
  [12, 25, '手袋が片方ない。ねこは知らん顔。'],
  [12, 26, '電球が切れた。買い置きはなし。'],
  [12, 28, '電球をかえた。椅子はあとで片づける。'],
  [12, 29, 'ねこが棚の上で寝ている。'],
  [12, 30, '毛糸のかごが落ちた。'],
  [12, 31, 'なくした片方を赤い毛糸で編む。'],
  [1, 1, '元日。掃除は休み。'],
  [1, 2, '編めた。青と赤で1組。'],
  [1, 3, '床を掃いたら、青いのが出てきた。'],
  [1, 4, 'あまった赤は、茶わんの寒さよけに。'],
];
const s = (month: number, date: number, as: string, more: Omit<Partial<State>, 'why'> & { why?: [number, number] } = {}): State => ({ ...more, day: at(month, date), as, why: more.why ? at(...more.why) : null });
const wet = { why: [12, 23] as [number, number], ask: '手袋がぬれたのは、何のせい？', by: 'mado', no: { neko: 'ねこは雪がきらい。', stove: 'かわかしていただけ。', chawan: '水は、種にやっただけ。' } };

const things: Record<string, Thing> = {
  mado: { name: '窓', thread: 'snow', only: '外を見せていただけ。', states: [s(12, 22, 'bare', { quiet: '枝だけの木。まだ雪はない。' }), s(12, 23, 'storm', { quiet: '雪は、空のせい。' }), s(12, 24, 'white', { quiet: '雪は、まだとけない。' })] },
  yuzu: { name: 'ゆず', thread: 'yuzu', only: 'ころがっていただけ。', states: [s(12, 22, 'table', { quiet: 'おふろに入れた残りの1つ。' }), s(12, 23, 'gone')] },
  chawan: { name: '茶わん', thread: 'yuzu', only: '種をあたためていただけ。', states: [s(12, 22, 'sown', { quiet: '芽が出るのは、ずっと先。' }), s(1, 4, 'capped', { why: [12, 22] })] },
  migi: { name: '青い手袋', thread: 'ao', only: 'ずっとここに干してあった。', states: [s(12, 24, 'hung', wet)] },
  ao: {
    name: 'もう片方の青い手袋', thread: 'ao', only: 'ぶらさがっていただけ。',
    states: [
      s(12, 24, 'hung', wet),
      // Seen by whoever looks at the picture and by nobody in the house.
      s(12, 25, 'under', { why: [12, 24], later: 'だれも、まだ気づいていない。' }),
      s(1, 3, 'found', { why: [12, 25], ask: 'たなの下にかくしたのは、だれ？', by: 'neko', no: { houki: '出しただけ。かくしていない。', tana: '下を貸していただけ。', migi: '片方を待っていただけ。', aka: '代わりをしていただけ。' } }),
      s(1, 4, 'back', { quiet: 'きのう、もどってきた。' }),
    ],
  },
  denkyu: { name: '電球', thread: 'aka', only: '上で光っていただけ。', states: [s(12, 22, 'on'), s(12, 26, 'off', { quiet: '犯人はいない。寿命。' }), s(12, 28, 'on', { quiet: '新しい電球。明るい。' })] },
  isu: { name: '椅子', thread: 'aka', only: '人をすわらせていただけ。', states: [s(12, 22, 'table'), s(12, 28, 'shelf', { why: [12, 26], ask: '椅子がここに来たのは、何のせい？', by: 'denkyu', no: { neko: 'まだ、何もしていない。', tana: '呼んでいない。', kago: '上にいただけ。取られていない。' } }), s(12, 31, 'table', { quiet: 'もとの所に片づいた。' })] },
  neko: { name: 'ねこ', thread: 'aka', only: 'あくびをしていただけ。', states: [s(12, 22, 'stove', { quiet: 'ねこは、あたたかい所にいる。' }), s(12, 25, 'sly', { quiet: '知らん顔。' }), s(12, 29, 'shelf', { why: [12, 28], ask: 'ねこがのぼれたのは、何のせい？', by: 'isu', no: { tana: '高くて、ひとりではのぼれない。', kago: 'となりで寝られただけ。', denkyu: '光っていただけ。切れていない。', stove: 'あたたかいのは、下のほう。' } }), s(12, 30, 'floor', { quiet: '知らん顔。' }), s(12, 31, 'stove', { quiet: 'ねこは、あたたかい所にいる。' })] },
  kago: {
    name: '毛糸のかご', thread: 'aka', only: '毛糸を入れていただけ。',
    states: [s(12, 22, 'top'), s(12, 30, 'fallen', { why: [12, 29], ask: 'かごを落としたのは、だれ？', by: 'neko', no: { mochi: 'あとから来ただけ。', isu: 'ねこを1回のせただけ。', tana: 'ゆれていない。', mado: '風は入れていない。' } }), s(12, 31, 'table', { quiet: '落ちたので、机に置いた。' })],
  },
  mochi: { name: '鏡もち', thread: 'aka', only: '正月をしていただけ。', states: [s(12, 30, 'top', { quiet: 'かごのあった所に、すわった。' })] },
  aka: {
    name: '赤い手袋', thread: 'aka', only: '編まれていただけ。',
    states: [
      s(12, 31, 'knit', { why: [12, 30], ask: 'この毛糸は、どこから来た？', by: 'kago', no: { neko: '毛は、黒と白しかない。', migi: '片方を待っていただけ。', kuzu: 'そこから出た、くず。' } }),
      s(1, 2, 'hung', { why: [12, 31] }),
      s(1, 4, 'cup', { why: [1, 3], ask: '赤がいらなくなったのは、何のせい？', by: 'ao', or: 'migi', no: { neko: '編んでいない。', chawan: '寒かっただけ。', kago: '毛糸を出しただけ。' } }),
    ],
  },
  kuzu: { name: '毛糸くず', thread: 'aka', only: '落ちていただけ。', states: [s(12, 31, 'floor', { quiet: '編むと、くずが出る。' }), s(1, 3, 'gone')] },
  houki: { name: 'ほうき', thread: 'aka', only: '掃いていただけ。', states: [s(1, 3, 'out', { why: [12, 31], ask: '赤いくずを散らかしたのは、だれ？', by: 'aka', no: { neko: 'きょうは、ちがう。', ao: 'いま出てきたところ。' } }), s(1, 4, 'gone')] },
};
/** Things of the room that never change: pressed, they only answer. */
const always: Record<string, { say: string; only: string }> = {
  stove: { say: 'やかんの湯がわいている。', only: '部屋をあたためていただけ。' },
  tana: { say: '戸の中は、皿と本。', only: '立っていただけ。' },
};

/** The house opens with its first fourteen days in it. */
export const OPENS = at(1, 4);
export interface Book { last: number; lines: Record<number, string>; things: Record<string, Thing>; always: typeof always }
/** The book as far as a day: nothing of a later day is in it, not even a name. */
export function bookUntil(last: number): Book {
  return {
    last,
    lines: Object.fromEntries(book.map(([m, d, line]) => [at(m, d), line] as const).filter(([day]) => day <= last)),
    things: Object.fromEntries(Object.entries(things).map(([id, t]) => [id, { ...t, states: t.states.filter((x) => x.day <= last) }] as const).filter(([, t]) => t.states.length)),
    always,
  };
}
