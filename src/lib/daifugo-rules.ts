/**
 * 大富豪のルール、どれでいく？ (/tools/daifugo/): the sixteen house rules as cards, what each of them was measured to do,
 * and the words of the paper that is sent to the family. Pure; tested in tests/daifugo.test.ts.
 */
import type { RuleId, Rules, Tally } from './daifugo';

export interface HouseRule {
  id: RuleId;
  name: string;
  /** What stands in the corner of its card. */
  mark: string;
  suit: '♠' | '♠♠' | '♥' | '♦' | '♣' | '';
  /** The rule, as one reads it aloud. */
  how: string;
  /** What families quarrel about, and how the page itself plays it. */
  ask: string;
}

export const HOUSE_RULES: readonly HouseRule[] = [
  { id: 'koukan', name: 'カード交換', mark: '2', suit: '♥', how: '配ったあと、大貧民はいちばん強い2枚を大富豪に渡す。大富豪はいらない2枚を返す。富豪と貧民は1枚ずつ。', ask: '3人のときは、大富豪と大貧民だけが交換する。' },
  { id: 'miyako', name: '都落ち', mark: 'K', suit: '♠', how: '大富豪は、次の回も1番に上がれないと、その場で大貧民になる。', ask: '落ちたら、残りのカードは伏せて終わり。' },
  { id: 'kakumei', name: '革命', mark: '4枚', suit: '♦', how: '同じ数字を4枚いっぺんに出すと、その回が終わるまで強さが逆になる。3がいちばん強くて、2がいちばん弱い。', ask: 'ジョーカーを入れた4枚でもよい。もう一度起きたら元にもどる。' },
  { id: 'hachi', name: '8切り', mark: '8', suit: '♣', how: '8を出したら、そこで場を流す。出した人が、次を好きに出せる。', ask: '8を2枚で出しても流れる。' },
  { id: 'jback', name: '11バック', mark: 'J', suit: '♥', how: 'Jを出したら、場が流れるまで強さが逆になる。', ask: '革命のあいだは、逆の逆で元の強さ。' },
  { id: 'hansoku', name: '反則上がり', mark: '×', suit: '', how: '最後に2かジョーカーを出して上がると、負け。', ask: '8切りがあるなら8もだめ。革命のあいだは2のかわりに3がだめ。' },
  { id: 'shibari', name: 'しばり', mark: '', suit: '♠♠', how: '前の人と同じマークを出したら、場が流れるまでそのマークしか出せない。', ask: 'ジョーカーはいつでも出せる。' },
  { id: 'kaidan', name: '階段', mark: '567', suit: '♦', how: '同じマークで3枚以上つづく数字は、まとめて出せる。返すほうも同じ枚数の階段で。', ask: 'ジョーカーは階段に入れない。' },
  { id: 'supe3', name: 'スペ3返し', mark: '3', suit: '♠', how: '1枚で出たジョーカーに、スペードの3だけが勝てる。', ask: '勝ったら場を流して、3を出した人から。' },
  { id: 'five', name: '5飛ばし', mark: '5', suit: '♣', how: '5を出した枚数だけ、次の人の番をとばす。', ask: '2枚なら2人とばす。' },
  { id: 'seven', name: '7渡し', mark: '7', suit: '♥', how: '7を出した枚数だけ、いらないカードを次の人に渡す。', ask: '渡して手が空になったら、上がり。' },
  { id: 'ten', name: '10捨て', mark: '10', suit: '♦', how: '10を出した枚数だけ、いらないカードを捨てられる。', ask: '捨てて手が空になったら、上がり。' },
  { id: 'reverse', name: '9リバース', mark: '9', suit: '♠', how: '9を出したら、その回が終わるまで回る順番が逆になる。', ask: '2枚なら元のまま。5飛ばしや7渡しも新しい向きで。ジョーカーは9に数えない。' },
  { id: 'ambulance', name: '救急車', mark: '99', suit: '♥', how: '9を2枚いっぺんに出すと場が流れて、出した人から。', ask: '9とジョーカーの2枚では流れない。9リバースもあるときは、向きは変わらない。' },
  { id: 'storm', name: '砂嵐', mark: '333', suit: '♣', how: '3を3枚いっぺんに出すと、どんなカードにも勝って場が流れる。', ask: '何枚の場でも階段でも革命中でもよい。ジョーカーは3の代わりにしない。' },
  { id: 'bomber', name: '12ボンバー', mark: 'Q', suit: '♦', how: 'Qを出した枚数だけ数字を言う。言われた数字のカードは、全員がその場で捨てる。', ask: '言った人も捨てる。捨てて空なら反則なしで上がり。同時ならQを出した人から順に。' },
];

export interface Measured {
  /** % of the deals after which the 大貧民 is not the 大貧民 again. */
  up: number;
  /** % of the deals after which the 大富豪 still is. */
  keep: number;
  /** How often cards are laid down in one deal. */
  laid: number;
}
/**
 * Four players, two jokers: `base` has the exchange of cards alone, every other line that and the one rule more; `koukan` is
 * the game without the exchange. Measured by scripts/daifugo-effect.mts (16,000 deals each; about ±1).
 */
export const EFFECT: Readonly<Record<RuleId | 'base', Measured>> = {
  koukan: { up: 84, keep: 23, laid: 37 },
  base: { up: 65, keep: 40, laid: 35 },
  kakumei: { up: 67, keep: 39, laid: 35 },
  hachi: { up: 66, keep: 41, laid: 35 },
  jback: { up: 63, keep: 34, laid: 35 },
  supe3: { up: 65, keep: 40, laid: 35 },
  kaidan: { up: 66, keep: 40, laid: 35 },
  shibari: { up: 65, keep: 40, laid: 35 },
  miyako: { up: 85, keep: 40, laid: 32 },
  hansoku: { up: 61, keep: 48, laid: 36 },
  five: { up: 65, keep: 38, laid: 35 },
  seven: { up: 67, keep: 37, laid: 34 },
  ten: { up: 66, keep: 39, laid: 32 },
  reverse: { up: 65, keep: 40, laid: 35 },
  ambulance: { up: 65, keep: 39, laid: 35 },
  storm: { up: 66, keep: 38, laid: 35 },
  bomber: { up: 69, keep: 38, laid: 30 },
};

/** What the numbers of one rule say. Only what stayed true when the players were made to play in another way. */
export const VERDICT: Readonly<Record<RuleId, string>> = {
  koukan: '大富豪にいちばん得なルール。入れると、大貧民が抜け出せる回が84%から65%にへります。',
  miyako: '大貧民の味方。入れると、大貧民が抜け出せる回が65%から85%にふえます。',
  kakumei: '派手なわりに、順位はほとんど変わりません。入れても、大貧民が抜け出せる回は65%から67%。',
  hachi: '気持ちいいルールですが、だれの得にもなりません。入れても、順位の動きはほぼ同じでした。',
  jback: '大富豪に少しきびしいルール。入れると、大富豪が1番を守れる回が40%から34%にへります。',
  hansoku: 'カードを出す順番で差がつくルール。強いカードを最後まで持っていると、上がれなくなります。',
  shibari: '頭は使いますが、入れても、順位の動きはほぼ同じでした。',
  kaidan: '手は早くへりますが、入れても、順位の動きはほぼ同じでした。',
  supe3: 'めったに起きないけれど、起きると盛り上がるルール。入れても、順位の動きはほぼ同じでした。',
  five: 'とばされた人がおこるだけ。入れても、順位の動きはほぼ同じでした。',
  seven: '大富豪に少しだけきびしいルール。入れると、大富豪が1番を守れる回が40%から37%にへります。',
  ten: '早く終わるルール。入れると、1回に場へ出す数が35回から32回にへります。',
  reverse: '順番が入れかわってにぎやかになるルール。入れても、順位の動きはほぼ同じでした。',
  ambulance: '呼ぶと気持ちいいルール。入れても、順位の動きはほぼ同じでした。',
  storm: '3が切り札に化けるルール。入れても、順位の動きはほぼ同じでした。',
  bomber: 'いちばん早く終わるルール。入れると、1回に場へ出す数が35回から30回にへります。',
};

export const COMMON: readonly RuleId[] = ['koukan', 'kakumei', 'hachi', 'miyako'];

export interface House {
  rules: Rules;
  players: number;
  jokers: 1 | 2;
}

/** A house in an address: `r=<rules as bits, in hex>.<players>.<jokers>`. */
export function codeOf(house: House): string {
  const mask = HOUSE_RULES.reduce((m, r, i) => (house.rules.has(r.id) ? m | (1 << i) : m), 0);
  return `${mask.toString(16)}.${house.players}.${house.jokers}`;
}
export function houseOf(code: string): House | null {
  const m = /^([0-9a-f]{1,4})\.([3-6])\.([12])$/.exec(code);
  if (!m) return null;
  const mask = parseInt(m[1]!, 16);
  return { rules: new Set(HOUSE_RULES.filter((_, i) => mask & (1 << i)).map((r) => r.id)), players: Number(m[2]), jokers: m[3] === '1' ? 1 : 2 };
}

/** Where the two houses are not of one mind. */
export const quarrels = (a: Rules, b: Rules): HouseRule[] => HOUSE_RULES.filter((r) => a.has(r.id) !== b.has(r.id));

/** The places from the first to the last. */
export function places(players: number): string[] {
  if (players === 3) return ['大富豪', '平民', '大貧民'];
  return ['大富豪', '富豪', ...Array<string>(players - 4).fill('平民'), '貧民', '大貧民'];
}

/** What kind of house this is, told by what happened in it. */
export function kindOf(rules: Rules, sum: Tally): string {
  const [up, keep] = [sum.up / sum.games, sum.keep / sum.games];
  if (!rules.has('koukan')) return '毎回ふりだしの家';
  if (rules.has('miyako')) return up >= 0.8 ? '大富豪がよく落ちる家' : '落ちるのも上がるのも早い家';
  if (keep >= 0.45) return '大富豪が居すわる家';
  if (keep <= 0.35) return '大富豪が長つづきしない家';
  return `大貧民が${Math.round(1 / Math.max(0.05, 1 - up))}回に1回は居残る家`;
}

export function paperText(house: House, link: string): string {
  const on = HOUSE_RULES.filter((r) => house.rules.has(r.id));
  const off = HOUSE_RULES.filter((r) => !house.rules.has(r.id));
  return [
    `大富豪、このルールでいきます（${house.players}人・ジョーカー${house.jokers}枚）`,
    `あり：${on.map((r) => r.name).join('・') || 'なし'}`,
    `なし：${off.map((r) => r.name).join('・') || 'ぜんぶあり'}`,
    link,
  ].join('\n');
}
