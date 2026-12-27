/**
 * 今年の漢字 for two: what one friend sends the other is a letter and the numbers of its reason, never words, so that a
 * link can put nothing on the page that the town did not say. With both letters there is a word that was in no dictionary.
 */
import type { Deeds } from './kotoshi-no-kanji';
import { LETTERS, whyOf } from './kotoshi-no-kanji';

/** What is needed to say each reason again; `book` and `game` are the ids of works. */
type Part = 'notes' | 'lost' | 'night' | 'dawn' | 'right' | 'kame' | 'lies' | 'days' | 'half' | 'books' | 'years' | 'people' | 'shots' | 'games' | 'favs' | 'tools' | 'diary' | 'break' | 'keep' | 'doors';
const PARTS: Readonly<Record<string, readonly Part[]>> = {
  声: ['notes'], 拾: ['lost'], 夜: ['night'], 朝: ['dawn'], 亀: ['right', 'kame'], 勘: ['right', 'kame'], 嘘: ['lies'], 続: ['days'], 途: ['half'], 了: ['books'], 生: ['years'], 隣: ['people'],
  写: ['shots'], 遊: ['games'], 好: ['favs'], 備: ['tools'], 記: ['diary'], 疑: ['break'], 信: ['keep'], 扉: ['doors'], 初: [], 謎: [], 静: [], 来: [],
};
const NOTHING: Deeds = { things: 9, half: 0, books: 0, games: 0, days: 0, lies: 0, lab: null, people: 0, years: 0, shots: 0, favs: 0, tools: 0, doors: 0, lost: 0, diary: 0, notes: 0, votes: { keep: 0, break: 0 } };
/** The works a reason may name, by id: both directions. */
export interface Names {
  idOf: (title: string) => string | undefined;
  titleOf: (id: string) => string | undefined;
}
export interface Letter {
  year: number;
  kanji: string;
  why: string;
}

const valueOf = (d: Deeds, p: Part): number => (p === 'right' || p === 'kame' ? (d.lab?.[p] ?? 0) : p === 'break' || p === 'keep' ? d.votes[p] : (d[p] ?? 0));

/** `2026.1.3`: the year, the letter, its numbers; and last the id of the work, where the reason names one. */
export function packLetter(year: number, kanji: string, d: Deeds, names: Names): string {
  const work = kanji === '途' && d.half === 1 ? d.open : kanji === '遊' && d.games < 5 ? d.game : undefined;
  const id = work && names.idOf(work);
  return [year, [...LETTERS].indexOf(kanji), ...PARTS[kanji]!.map((p) => valueOf(d, p)), ...(id ? [id] : [])].join('.');
}

export function openLetter(raw: string, names: Names): Letter | undefined {
  const bits = raw.split('.');
  const [year, index] = bits.slice(0, 2).map(Number);
  const kanji = [...LETTERS][index ?? -1];
  if (!kanji || !Number.isInteger(year) || year! < 2026 || year! > 2099) return undefined;
  const parts = PARTS[kanji]!;
  const said = bits.slice(2, 2 + parts.length);
  if (said.length !== parts.length || !said.every((x) => /^\d{1,4}$/.test(x))) return undefined;
  const n = Object.fromEntries(parts.map((p, i) => [p, Number(said[i])])) as Partial<Record<Part, number>>;
  const work = names.titleOf(bits[2 + parts.length] ?? '');
  const { right, kame, break: no, keep, ...plain } = n;
  const deeds: Deeds = { ...NOTHING, ...plain, votes: { keep: keep ?? 0, break: no ?? 0 }, ...(right === undefined || kame === undefined ? {} : { lab: { right, kame } }), ...(kanji === '初' ? { things: 1 } : {}), open: work, game: work };
  const why = whyOf(kanji, deeds);
  return why ? { year: year!, kanji, why } : undefined;
}

/** Each letter as it is read in a word of two, what it does in front, and what it does behind. */
const WORDS: Readonly<Record<string, readonly [yomi: string, front: string, back: string]>> = {
  声: ['こえ', '声を出しながら', '大きな声で返事をすること'],
  拾: ['ひろい', '道で拾った物を持ったまま', '落ちている物を放っておけないこと'],
  夜: ['よる', '夜中に', 'つい夜ふかしをすること'],
  朝: ['あさ', '朝いちばんに', '朝ごはんを2回食べること'],
  亀: ['かめ', 'カメのようにゆっくりと', 'こうらに入って出てこないこと'],
  勘: ['かん', '何の理由もなく', '勘だけで決めてしまうこと'],
  嘘: ['うそ', 'うそだと知りながら', 'すぐばれるうそをつくこと'],
  続: ['つづき', 'きのうの続きで', 'やめどきが分からなくなること'],
  途: ['みち', 'やりかけのまま', '途中で寝てしまうこと'],
  了: ['おわり', '全部終わらせてから', '最後まで見とどけること'],
  生: ['いき', '一生けんめいに', 'のんびり暮らすこと'],
  隣: ['となり', 'となりの人といっしょに', 'となりの家の夕飯が気になること'],
  写: ['うつし', '写真をとりながら', 'いちばんいい顔をすること'],
  遊: ['あそび', '遊んでいるふりをして', '日が暮れるまで遊ぶこと'],
  好: ['すき', '好きでたまらず', '同じ物をいくつも買うこと'],
  備: ['そなえ', '念のため', 'かばんがどんどん重くなること'],
  記: ['しるし', '日記に書きながら', '自分の書いた字が読めなくなること'],
  疑: ['うたがい', '半分うたがいながら', '箱の裏の字まで読むこと'],
  信: ['しんじ', 'だれかを信じて', '言われたとおりに待つこと'],
  扉: ['とびら', 'ドアをあけるたびに', '用もないのにあちこちあけること'],
  初: ['はつ', '生まれてはじめて', '知らない道を歩いてみること'],
  謎: ['なぞ', 'わけも言わずに', 'だれにも分からない顔をすること'],
  静: ['しず', '音を立てずに', 'だまって帰ること'],
  来: ['きたり', 'わざわざやって来て', '「また来る」と言って帰ること'],
};
export interface Futari {
  word: string;
  yomi: string;
  means: string;
}
/** The friend's letter first. Two of the same are no word. */
export function futariOf(friend: string, mine: string): Futari | undefined {
  const [a, b] = [WORDS[friend], WORDS[mine]];
  return a && b && friend !== mine ? { word: friend + mine, yomi: a[0] + b[0], means: `${a[1]}、${b[2]}。`.replace(/^(夜中に|念のため)、/, '$1') } : undefined;
}
