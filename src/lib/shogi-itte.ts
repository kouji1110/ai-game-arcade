/**
 * After the end of 「正月に1手だけ」 it is the mother's turn, in January 2027. From that New Year on the reader makes her one
 * move: once, never taken back, kept in this browser. The granddaughter keeps the record that day. The father answers
 * on the first New Year after it. Nothing here says which two moves the mother herself had in mind.
 */
import { mayGo, nameOfMove, type Piece } from './shogi';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const JST = 9 * HOUR;
/** The first moment of a year in Japan. */
export const newYear = (year: number): number => Date.UTC(year, 0, 1) - JST;
export const FIRST_TURN = newYear(2027);
const dateOf = (t: number) => { const d = new Date(t + JST); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };

/** `since`: when the end of the story was first read. `move`: from and to, as 4655. */
export interface Kept { since: number; at?: number; move?: string }
export function parseKept(raw: string | null | undefined): Kept | undefined {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Kept> | null;
    if (!v || typeof v.since !== 'number' || !Number.isFinite(v.since)) return undefined;
    return typeof v.at === 'number' && typeof v.move === 'string' && v.move in SAID ? { since: v.since, at: v.at, move: v.move } : { since: v.since };
  } catch {
    return undefined;
  }
}

/** Every move of the mother's side, as 4655. Nothing can be taken yet. */
export function turnsOf(board: readonly Piece[]): string[] {
  const out: string[] = [];
  for (const p of board) if (p.side === 'sente') for (let f = 9; f >= 1; f--) for (let r = 1; r <= 9; r++) if (mayGo(p, [f, r], board)) out.push(`${p.file}${p.rank}${f}${r}`);
  return out;
}

/** What the granddaughter wrote down. {n:2005} = the years since then. */
export const SAID: Readonly<Record<string, readonly string[]>> = {
  9796: ['おばあちゃんは、いちばんはしの歩を動かした。', 'おじいちゃんは「そこか」と言った。見ていなかった所らしい。'],
  8786: ['おばあちゃんは左の歩を出した。', '台所でおとうさんが「あ」と言った。もちのことかもしれない。'],
  7675: ['歩と歩がぶつかった。1998年におとうさんが、いちばんはじめに動かした歩です。', 'おじいちゃんは「あの10歳か」と言った。'],
  6665: ['おとうさんが14歳のとき、何か言って指した歩が前へ出た。', '何て言ったのかきいたら、おとうさんは「べつに」と言った。'],
  5655: ['まん中で、歩と歩がぶつかった。', '2005年におばあちゃんが「いつぶつかるの」ときいたら、おじいちゃんは「あと10年」と言ったそうです。{n:2005}年かかった。'],
  3635: ['右のほうで歩と歩がぶつかった。わたしが4歳のとき、おとうさんが動かした歩です。', 'その日わたしは、あまった歩を畳にならべていたそうです。おぼえていない。'],
  2726: ['おばあちゃんは飛車の前の歩を出した。本の1ページめにのっている手だそうです。', 'おとうさんは「だれも読んでなかったんだな」と言った。'],
  1716: ['おばあちゃんは、右はしの歩を1つ。', 'おじいちゃんが「意味は」ときいた。おばあちゃんは「あります」とだけ言った。'],
  9998: ['香車が1つ前に出た。はじめて動いた。', 'おばあちゃんは「ずっとだれにもさわってもらえなかったから」と言った。わたしは毎年さわっていた。'],
  1918: ['香車が1つ前に出た。', 'おじいちゃんが「そこで何をするんだ」と言った。相談なしなので、あしたの皿洗いはおじいちゃんです。'],
  2937: ['桂馬がとんだ。', 'おばあちゃんは「この動きをおぼえるのに3日かかった」と言って、もう1回やろうとして、とめられた。'],
  7786: ['左の銀が前に出た。わたしが赤ちゃんで泣いたとき、おとうさんがいそいで指した銀です。', 'おばあちゃんは「やっと落ちついて動かせた」と言った。'],
  7788: ['左の銀が、うしろに下がった。', 'おとうさんが「引くのも手だよな」と言って、おかあさんを見た。おかあさんは、もちを見ていた。'],
  7768: ['左の銀が、わたしが生まれる前にいた所へもどった。', 'おばあちゃんは「あのころは静かだったねえ」と言った。'],
  4655: ['ずるの銀が、また前へ出た。目の前は歩です。', 'おじいちゃんは天井を見た。おばあちゃんは「この子はわたしが動かしたんだから、さいごまで見ます」と言った。'],
  4645: ['ずるの銀を、歩のすぐ前においた。', 'おじいちゃんは「それは取っ」まで言って、自分の口をおさえた。'],
  4635: ['ずるの銀が右へ行った。歩に取られる所です。', 'おばあちゃんは「もともと、ただで進んだ銀だから」と言った。'],
  4657: ['ずるの銀を、ずるをした所へもどした。', 'おばあちゃんは「盤をふいたとき、ここにおいたの」と言った。', '{n:2009}年たって、はじめて自分で言ったそうです。おじいちゃんは「知ってる」と言った。'],
  4637: ['ずるの銀が下がった。おばあちゃんは「前に出たぶん、返します」と言った。', 'おじいちゃんは「いらん」と言った。'],
  6757: ['金が、王さまから1つはなれた。', 'おとうさんが「あの銀、いい所にいるなあ」と言った年の金です。おばあちゃんは、あのとき口まで出かかっていたと言った。'],
  6768: ['金が、王さまのすぐ前に来た。', 'おばあちゃんは「寒そうだったから」と言った。'],
  7888: ['金が左へ下がった。', 'おとうさんは「うーん」と言った。「うーん」は相談に入るかどうかで、もめた。'],
  7868: ['すき焼きの金が動いた。おとうさんが4時間考えて、すき焼きを3回あたためた年の金です。', 'おばあちゃんは「うちは今夜もすき焼きだよ」と言った。'],
  7988: ['角がもとの所へ帰った。おとうさんとおかあさんが、けんかした年に引いた角です。', 'おかあさんが「もう怒ってないって」と言った。'],
  7968: ['角が、ななめに1つ。もっと行ける駒なのに1つだけ。', 'おばあちゃんは「1年に1つで十分」と言った。'],
  7957: ['角が、ななめに2つ進んだ。', 'おじいちゃんが「ほう」と言った。「ほう」は、こまったときの声です。'],
  6958: ['王さまが動いた。', 'おかあさんが「自分でも動けるんだもんね」と言った。むかし、動けないと思っていたそうです。'],
  6959: ['王さまが、はじめにいた所へ帰った。', 'おばあちゃんは「おかえり」と言った。おとうさんが返事をした。'],
  6968: ['王さまが1つ前へ出た。', 'おじいちゃんは「強気だな」と言った。おばあちゃんは「ここからだと、よく見えるから」と言った。'],
  2838: ['飛車が左へ1つ。はじめて動いた。', 'おばあちゃんは「ずっと立ちっぱなしだったから」と言った。1つとなりで、また立っている。'],
  2848: ['飛車が、ずるの銀が本当はいるはずだった所に来た。', 'おばあちゃんは「あいてたから」と言った。だれのせいであいたのかは、言わなかった。'],
  2858: ['飛車がまん中に来た。', 'おじいちゃんが、すわりなおした。わたしが見たのは、はじめてです。'],
  2868: ['飛車が、王さまの目の前まで来た。', 'おとうさんが「近い近い」と言った。おばあちゃんは「家族だからいいの」と言った。'],
  2818: ['飛車が右はしへ行った。', 'おじいちゃんが「なぜ」と言った。口を出したので、あしたの皿洗いはおじいちゃんです。'],
};

const PAWN = ['おじいちゃんが歩を取った。', 'この将棋で、はじめて取られた駒です。おばあちゃんは「1年前から、あげるつもりだった」と言った。', '取った歩は、冷蔵庫の下に行かないように、おぼんにのせた。'];
const SILVER = ['おじいちゃんが、ずるの銀を取った。この将棋で、はじめて取られた駒です。', '「やっと取った」と言って、ずっと手に持っていた。', 'おばあちゃんは「それ、大事にしてくださいね」と言った。'];
const QUIET = ['おじいちゃんは、はしの歩を1つ。1年考えて、それだけです。', '「去年の手がいい手だったから、動けないんだ」と言った。', 'おばあちゃんは、もう1回言ってとたのんだ。'];
/** The father's answer: he takes what stands before a pawn of his, or moves the pawn at the edge. */
const TAKES: Readonly<Record<string, readonly string[]>> = { 7675: PAWN, 5655: PAWN, 3635: PAWN, 4655: SILVER, 4645: SILVER, 4635: SILVER };

/** The end of the entry: a move that gives something away was not the one she thought about for a year; an odd one was neither. */
const ODD = new Set(['9796', '1716', '9998', '1918', '2937', '2838', '2868', '2818']);
const closing = (move: string): string =>
  move in TAKES ? 'おとうさんが「それを1年考えてたの」ときいた。おばあちゃんは「考えていたのは、もう1つのほう」と言った。'
  : ODD.has(move) ? '「2つのうちの、どっちだったの」ときいたら、おばあちゃんは「3つめ」と言った。'
  : '「もう1つのほうは、どこだったの」ときいたら、おばあちゃんは「おじいちゃんの返事を見てから」と言った。';

export interface Entry { head: string; who: string; took: string; name: string; move: string; words: readonly string[] }
export const tookWords = (ms: number): string => {
  const [days, hours, minutes] = [Math.floor(ms / DAY), Math.floor(ms / HOUR), Math.floor(ms / 60_000)];
  return days ? `${days}日` : hours ? `${hours}時間` : minutes ? `${minutes}分` : `${Math.max(1, Math.floor(ms / 1000))}秒`;
};
const fill = (words: readonly string[], year: number) => words.map((w) => w.replace(/\{n:(\d+)\}/, (_, y: string) => String(year - Number(y))));
const fumi = (year: number) => `記録 文 ${year - 2018}歳`;

export function motherEntry(kind: string, kept: Required<Kept>): Entry {
  const { y, m, d } = dateOf(kept.at);
  const [f, r] = [Number(kept.move[2]), Number(kept.move[3])];
  return {
    head: `${y}年${m}月${d}日`, who: fumi(y), took: tookWords(kept.at - kept.since), name: nameOfMove('sente', f, r, kind), move: kept.move,
    words: [...fill(SAID[kept.move]!, y), closing(kept.move)],
  };
}
export const answerAt = (kept: Required<Kept>): number => newYear(dateOf(kept.at).y + 1);
export function fatherEntry(kept: Required<Kept>, now: number): Entry | undefined {
  const at = answerAt(kept);
  if (now < at) return undefined;
  const { y } = dateOf(at);
  const takes = TAKES[kept.move];
  const [f, r] = [Number(kept.move[2]), Number(kept.move[3])];
  const move = takes ? `${f}${r - 1}${f}${r}` : '9394';
  return { head: `${y}年1月1日`, who: fumi(y), took: '1年', name: nameOfMove('gote', Number(move[2]), Number(move[3]), '歩'), move, words: takes ?? QUIET };
}
/** 「あと1日と4時間」 until her turn. */
export function untilTurn(now: number): string | undefined {
  const left = FIRST_TURN - now;
  if (left <= 0) return undefined;
  const [d, h] = [Math.floor(left / DAY), Math.floor((left % DAY) / HOUR)];
  return d ? `あと${d}日${h ? `と${h}時間` : ''}` : h ? `あと${h}時間` : `あと${Math.ceil(left / 60_000)}分`;
}
/** 「おかえりなさい」: her turn has come for somebody who read to the end, or he has answered. */
export function itteRow(raw: string | null, now: number, told: readonly string[]): { line: string; more: string; told?: string } | undefined {
  const kept = parseKept(raw);
  if (!kept || now < FIRST_TURN) return undefined;
  if (!kept.move) return { line: '母の番になりました', more: 'かわりに1手だけ指せます' };
  const key = `itte:${kept.at}`;
  return now >= answerAt(kept as Required<Kept>) && !told.includes(key) ? { line: '父が指しました', more: 'あなたの1手への返事です', told: key } : undefined;
}
