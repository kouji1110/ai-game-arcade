/**
 * となり町文庫 (/stories/hon/): the stories as books to keep, PDF (A6, set like a paperback) and EPUB. The files are
 * made by scripts/hon.mts and lie in public/stories/hon/; src/data/hon.json says how many pages and which words are in them.
 */
import { createHash } from 'node:crypto';
import made from '../data/hon.json';
import loose from '../data/hon-loose.json';

export interface Hon {
  id: string;
  title: string;
  /** Under the title: how many stories, in a few words. */
  sub: string;
  /** One line about the book, for somebody who knows none of the stories. */
  say: string;
  /** Upright like a paperback, or level: the stories made of receipts, captions and question pages. */
  upright: boolean;
  stories: readonly string[];
}

const run = (slug: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${slug}-${String(i + 1).padStart(2, '0')}`);

/** Stories that only work on a screen (crosswords, plans, one line less at every reading …) are in none of them. */
export const HON: readonly Hon[] = [
  { id: 'warau-jin', title: '笑って、じんとする', sub: '七つの話', say: '空き巣が、家の人に「おかえり」と言ってしまう。生きているうちに自分の弔辞を直す。', upright: true, stories: ['douzo-goyukkuri', 'chouji-no-naoshi', 'negiri-jizo', 'tabakoya-no-kado', 'maigo-gojuunisai', 'sanpun-dake-rainen', 'kaitai-mae-no-chouritsu'] },
  { id: 'ato-atatamaru', title: 'あとをひいて、あたたまる', sub: '十の話', say: '回覧板に名前のない紙がはさまる。除夜の鐘の最後の一人にみかんがない。', upright: true, stories: ['otsuresama', 'mokutekichi', 'matsutake-no-basho', 'fuzaihyou-no-ura', 'goban-wo-tobashite', 'saisho-no-hakushu', 'kanpai-no-mae-ni-sanpun', 'ii-soubetsukai', 'keshita-kadouka', 'mikan-ga-hitotsu'] },
  { id: 'shorui-dake', title: '書類だけでできた', sub: '五つの話', say: 'レシート、動画の字幕、Wi-Fiの名前、よくあるご質問、★1の口コミ。それだけで、人が見えてくる。', upright: false, stories: ['tantou-fujiwara', 'tonari-no-wifi', 'hoshi-hitotsu', 'jimaku-wa-jidou', 'yoku-aru-goshitsumon'] },
  { id: 'kawari-ni-ayamarimasu', title: '代わりに謝ります', sub: '長い話・全12話', say: '四十五度で三秒。人の代わりに頭を下げる仕事をしている人の、十二の依頼。', upright: true, stories: run('kawari-ni-ayamarimasu', 12) },
  { id: 'shuuten-no-wasuremono', title: '終点の忘れもの', sub: '長い話・全7話', say: '終点の忘れもの係に、だれかの一日がくっついたものが届く。', upright: true, stories: run('shuuten-no-wasuremono', 7) },
];

export interface Made {
  pages: number;
  /** Bytes. */
  pdf: number;
  epub: number;
  /** Of the words that are in the files. */
  words: string;
}
const files = made as Record<string, Made>;

export const wordsHash = (bodies: readonly string[]): string => createHash('sha256').update(bodies.map((b) => b.trim()).join('\n@@\n')).digest('hex').slice(0, 12);
/** A story of its own, or a book; `undefined` when no file has been made of it. */
export const madeOf = (id: string): Made | undefined => files[id];
/** A story with a form of its own, printed from its page (scripts/ema-pdf.mjs): a PDF, no EPUB, in no book. */
export const looseOf = (id: string): Pick<Made, 'pages' | 'pdf' | 'words'> | undefined => (loose as Record<string, Pick<Made, 'pages' | 'pdf' | 'words'>>)[id];
export const bookOf = (story: string): Hon | undefined => HON.find((h) => h.stories.includes(story));
export const megabytes = (bytes: number): string => `${Math.max(0.1, Math.round(bytes / 104857.6) / 10)}MB`;
export const honFile = (base: string, id: string, kind: 'pdf' | 'epub'): string => `${base}stories/hon/${id}.${kind}`;
