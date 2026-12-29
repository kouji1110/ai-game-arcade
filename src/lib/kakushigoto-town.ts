/**
 * The five people of the town in 「かくしごとは数字に出る」 (docs/works/stories.md). Each hides one thing, and each of the five things
 * is known to one of the others, who keeps quiet about it: the same word, said beside that one, moves the number too. What tells
 * who it is stands in what the five say (where they were, and when). Three small jumps are never explained by anybody: they are
 * about the visitor, and the last page is for them.
 */
import { roundOf, type Secret } from './kakushigoto';

export type Who = 'mic' | 'bath' | 'bus' | 'desk' | 'kame';
export interface Neighbour extends Secret {
  id: Who;
  who: string;
  little: string;
  /** Its small jump has nothing to do with the secret: nobody says why. */
  stray?: true;
  /** What everybody would say about the secret: 「…ことを、だれかが知っています」. */
  about: string;
  /** Who of the others knows it, and what they say once their number has told. */
  knower: Who;
  hush: string;
}
export const TOWN: readonly Neighbour[] = [
  {
    id: 'mic', who: '町の放送係', jump: '迷子', little: '地図', plain: ['マイク', 'お弁当', '夕方のチャイム'],
    secret: 'きのうお知らせした大人の迷子は、わたしです。4時のバスで寝すごして終点で道に迷い、電話で自分をお知らせしました。',
    about: '放送係が迷子だった', knower: 'bus', hush: '終点まで、同じバスでした。よく寝ていたので、起こしませんでした。すみません。',
  },
  {
    id: 'bath', who: '銭湯の番台', jump: '体重計', little: '上着', stray: true, plain: ['石けん', 'げた箱', '牛乳'],
    secret: 'うちの体重計は、2キロ軽く出ます。直していません。毎日3時から夜まで番台にすわって、テレビと、にこにこ帰る人を見ています。',
    about: '銭湯の体重計が2キロ軽い', knower: 'desk', hush: 'うちではかると、みなさん2キロふえるんです。『銭湯のは合ってるのに』と言われて、だまっています。',
  },
  {
    id: 'bus', who: '3番バスの運転手', jump: '休みの日', little: '窓ぎわ', plain: ['手ぶくろ', '切符', '目ざまし'],
    secret: 'きのうは休みでした。でも朝いちばんから最終まで、3番バスにお客さんとして乗っていました。ブレーキの音が好きなんです。',
    about: '運転手が休みの日も3番バスに乗っている', knower: 'kame', hush: '朝、となりの席でした。バスが止まるたびに、うなずいていました。',
  },
  {
    id: 'desk', who: 'みどり医院の受付', jump: '呼び出し', little: 'クリーニング', stray: true, plain: ['スリッパ', '診察券', '体温計'],
    secret: '「つぎの方、どうぞ」の声は、録音です。体重と血圧をはかるとき以外は、奥でおせんべいを食べています。',
    about: '医院の呼び出しの声が録音だ', knower: 'mic', hush: '『どうぞ』の前の息つぎが、毎回同じなんです。声の仕事なので、気になっていました。',
  },
  {
    id: 'kame', who: 'カメの部長', jump: '相撲', little: '背中', stray: true, plain: ['レタス', '名刺', '会議'],
    secret: 'きのうは冬眠と言って休みました。本当は、朝いちばんの3番バスで相撲を見に行きました。前から3列めで、夕方までいました。',
    about: 'カメの部長が相撲を見に行った', knower: 'bath', hush: '夕方のテレビに、こうらが映っていました。前から3列めで、手をふっていました。',
  },
];
export const neighbour = (id: Who): Neighbour => TOWN.find((n) => n.id === id)!;
export const triesFor = (n: number): number => (n === 0 ? 3 : 2);

/** Whose secret is asked about next, the plainest first. */
export const ASKED: readonly Who[] = ['kame', 'bath', 'mic', 'desk', 'bus'];

/** Somebody else's word said beside one of the five: it only moves the one who knows. */
export function besides(about: Neighbour, listener: Neighbour): { calm: number; upper: number; knows: boolean } {
  const { calm } = roundOf(listener);
  const knows = about.knower === listener.id;
  const nudge = [...`${about.id}${listener.id}`].reduce((a, c) => a + c.codePointAt(0)!, 0);
  return { calm, upper: calm + (knows ? 27 + (nudge % 7) : (nudge % 5) - 2), knows };
}

/** The three jumps nobody has explained, whether the visitor said the word or not. */
export const strays = (): { who: string; word: string; upper: number }[] =>
  TOWN.filter((n) => n.stray).map((n) => ({ who: n.who, word: n.little, upper: roundOf(n).words.find((w) => w.word === n.little)!.upper }));

/** What all five have been keeping from the visitor. */
export const ABOUT_YOU: readonly (readonly [Who, string])[] = [
  ['kame', '背中に、クリーニングのタグがついています。'],
  ['bath', '上着をぬぐときに気づくと思っていました。'],
  ['desk', 'お名前は、聞かなくてもタグに書いてありました。'],
  ['bus', 'きのうの朝のバスから、ついていました。'],
  ['mic', '町じゅうにお知らせするか、1日まよいました。'],
];
export const YOU = 172;
