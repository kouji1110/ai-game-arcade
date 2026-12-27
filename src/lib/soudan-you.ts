/**
 * 「町の人に相談する」: the visitor's own trouble before the people in the street (scripts/soudan-you.ts). Everybody
 * there answers every trouble with the same words (`say` in soudan.ts), so nobody has to understand it. What makes the
 * answers seem to have listened is only who comes first (`FIT`). `THEN` is what came of doing as one was told: it has
 * to be true of every trouble, too, and never says that the trouble was silly.
 * Nothing is stored and nothing is sent; a link carries the words behind its `#`.
 */
import { hashString } from './next-picks';
import { ALWAYS, ASKED, TOWNSPEOPLE, type Townsman } from './soudan';

export const MAX_TROUBLE = 24;
export const HASH = '#soudan';

export const SAMPLES = ['部屋がかたづかない', '月曜日がまた来る', '3日前の返事をまだしていない', 'おもちが止まらない', 'ねむいのに、ねむれない', '何を相談するか、決まらない'] as const;

/** One line, short, no address in it. Undefined when nothing is left. */
export function cleanTrouble(raw: string): string | undefined {
  const text = raw.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().replace(/[。．.\s]+$/u, '');
  if (!text || /https?:|www\.|:\/\/|[a-z0-9]\.(com|jp|net|org)|\d{2,4}-\d{2,4}-\d{3,4}|\d{9,}|@/i.test(text)) return undefined;
  return [...text].slice(0, MAX_TROUBLE).join('');
}

/** Words nobody in this street may joke about: then they step back, and the page shows where people listen. */
const GRAVE = /死に(?!かけの?電池)|しにた|シニタ|死ん[でだじ]|自殺|自死|自傷|リスカ|リストカット|オーバードーズ|消えたい|きえたい|いなくなりたい|生きて(い?たく|る?のが|い?るのが|いけ)|生きる(の|意味)|殺|殴|なぐ(ら|る)|暴力|虐待|DV|レイプ|痴漢|性的|襲われ|ストーカー|いじめ|脅され|逃げられない|たすけて|助けて|余命|がんで|うつ病|鬱|流産|亡くな|癌|つらすぎ|もう無理|もうむり|限界/iu;
export const isGrave = (text: string): boolean => GRAVE.test(text);

const FIT: readonly (readonly [RegExp, string])[] = [
  [/片|かたづ|部屋|掃除|そうじ|ごみ|ゴミ|散らか|ちらか/, 'josetsu hansode nimotsu uriko'],
  [/眠|寝|ねむ|ねれ|朝|起き|おき/, 'hitsuji yakin kodomo hinata makura'],
  [/月曜|仕事|会社|上司|部長|会議|残業|職場|働/, 'motobuchou kanji kakashi yakin udegumi'],
  [/金|給料|高い|値段|買/, 'okami uriko kakashi madoguchi'],
  [/やせ|太|食べ|食い|おなか|もち|甘い|ダイエット|体重/, 'pan mikan oden madoguchi'],
  [/返事|返信|メール|LINE|ライン|既読|電話/i, 'henkan denwa ayamari shougi mori'],
  [/好き|恋|片思い|片想い|あの人|彼氏|彼女|結婚/, 'tsurikawa kine tsuri ido'],
  [/夫|妻|母|父|親|子ども|子供|息子|娘|兄|姉|妹|弟|けんか|ケンカ|家族|親せき/, 'ayamari rouka moufu shougakusei'],
  [/寒|冬|雪|さむ/, 'yukidaruma josetsu moufu'],
  [/忘れ|わすれ|思い出|覚え|おぼえ/, 'kane ai kinou'],
  [/迷|決ま|決め|えら|選|どっち|わから|分から/, 'futari kansoku fukuwarai jikken'],
  [/宿題|勉強|テスト|試験|受験|学校/, 'shougakusei jikken kissa shoki'],
  [/壊|こわれ|故障|直ら|なおら|パソコン|スマホ/, 'daiku kagiya henkan'],
  [/遅|おく|時間|間に合|まにあ|しめきり|締切|締め切り|急/, 'hayai shashin hako sanpun'],
  [/犬|ねこ|猫/, 'neko inu hinata'],
  [/やめ|続か|つづか|三日坊主|止まら|とまら/, 'madoguchi kinou jikken kaerimichi sekken'],
  [/話|しゃべ|人前|緊張|きんちょう|人見知り|スピーチ/, 'gasshou chouchou dachou ido damatte'],
  [/年賀|正月|大みそか|大晦日|お年玉|クリスマス/, 'santa kane okami yukidaruma'],
  [/なくし|無くし|見つから|みつから|さがし|探し/, 'uriko geta suiri maigo'],
  [/ひま|暇|たいくつ|退屈|さびし|寂し|ひとり|1人/, 'kaerimichi santa mikan neko'],
];

const shuffled = <T>(list: readonly T[], seed: string, id: (t: T) => string): T[] => [...list].sort((a, b) => hashString(seed + id(a)) - hashString(seed + id(b)) || (id(a) < id(b) ? -1 : 1));
const byId = new Map(TOWNSPEOPLE.map((p) => [p.id, p]));

/**
 * The three who answer: two whom the words call, then one who has nothing to do with them. `round` 1 and on: others.
 * The same trouble meets the same people everywhere, so two friends can talk about it.
 */
export function panel(trouble: string, round = 0): Townsman[] {
  const called = new Set(FIT.flatMap(([re, ids]) => (re.test(trouble) ? ids.split(' ') : [])));
  const first = shuffled([...called].map((id) => byId.get(id)!), trouble, (p) => p.id);
  const rest = shuffled(TOWNSPEOPLE.filter((p) => !called.has(p.id)), trouble, (p) => p.id);
  const out: Townsman[] = [];
  for (let r = 0; r <= round; r++) {
    if (first.length + rest.length < ASKED) break;
    out.length = 0;
    out.push(...first.splice(0, ASKED - 1));
    out.push(...rest.splice(0, ASKED - out.length));
  }
  return out;
}
/** So many rounds before everybody has spoken. */
export const ROUNDS = Math.floor(TOWNSPEOPLE.length / ASKED);

/** What came of doing as each of them said. At most 40 letters. */
export const THEN: Readonly<Record<string, string>> = {
  ai: 'AIは忘れていました。もう一度、最初から聞いてくれました。',
  hitsuji: '3びき目で寝ていました。4ひき目は、まだ待っているそうです。',
  yukidaruma: '待っています。いまのところ、冬です。',
  moufu: '少しずつ引いたら、何かがこっちへ来ました。毛布でした。',
  futari: '左にしました。あとで聞いたら、2人とも忘れていました。',
  mikan: 'みかんを3つ食べました。話は、まだこれからです。',
  kisha: '一面にのりました。知らない人が3人、「うちもです」と言いに来ました。',
  kansoku: '残りの40%のほうでした。かさは役に立ちました。',
  yakin: '最初から話しているうちに、こちらも寝ていました。',
  kane: 'きれいに忘れました。何を忘れたのかが、いま気になっています。',
  sokuryo: '端まで412歩でした。帰りは398歩でした。少し軽くなったようです。',
  shougakusei: '先生に電話しました。「わたしも、だれに言えばいいのか」と言われました。',
  motobuchou: '1週間後、「前向きに検討中」とはがきが来ました。',
  gasshou: 'ラララで話したら最後まで言えました。相手もラララと答えました。',
  suiri: 'いちばん関係なさそうだったのは、わたしでした。',
  nimotsu: '全部話しました。荷物が、来たときより少し重くなりました。',
  henkan: '大根を1本買いました。煮ているあいだは落ちついていました。',
  denwa: 'わたしも電話に出ました。むこうも、同じことで困っていました。',
  kakashi: '立っていました。だいたい過ぎていって、すずめが2羽残りました。',
  chouchou: 'まだ聞いています。いま、町ができて3年目のところです。',
  pan: '半分にしたら、困りごとが2つになりました。どちらも小さいです。',
  hansode: '洗いました。かわくまで、本当に考えませんでした。いま、かわきました。',
  door: 'ついて行ったら、知らない人の家でした。お茶が出ました。',
  kasa: '3か月待ちました。正式に、わたしのものになりました。',
  shougi: '3日後に来ました。「もう3日ください」。',
  hayai: '3分たちました。何も変わりませんが、カップめんができました。',
  ayamari: '謝ってもらったので、こちらも謝りました。いま、おじぎが止まりません。',
  oden: 'ひと晩おきました。困りごとに、味がしみました。',
  kanji: '多数決にしました。3対3でした。司会が、まだ手をあげていません。',
  daiku: '紙を1枚はさみました。どこにはさんだのか、もう分かりません。',
  okami: 'お茶を3ばいいただきました。お代は、まだ聞いていません。',
  mofumofu: '見てしまいました。それからは、そのことばかり考えています。',
  inu: '犬と町を2周しました。困っていたのは、1周目まででした。',
  geta: '左右でちがっていました。だれかのくつで、ここまで来たようです。',
  kagiya: '3日と5分かかりました。5分のほうは、よく覚えていません。',
  jikken: '1000回やりました。998回目で、困ることにあきました。',
  tsuri: '待っていたら来ました。長ぐつでした。左の。',
  hoshi: 'おたがいに★を1つずつ付けて、仲よくなりました。',
  koori: 'しゃがみました。となりで、もう1人しゃがんでいました。',
  neko: '（ねこがどくのを待っています。きょうは、それが仕事です）',
  hinata: '（あくびがうつりました。起きたら、3びきとも上にいました）',
  dachou: '首を低くしていたら、本当に気づかれませんでした。首が痛いです。',
  santa: 'くつ下をつるしました。朝には、かわいていました。',
  hako: 'ゆっくり行きました。おくれましたが、中身は無事です。',
  mame: '（まだ、うなずいています。うなずき終わるのは60年後だそうです）',
  kinou: 'きのうのメモが出てきました。「あしたの自分に、たのむ」。',
  josetsu: '左によせました。いま、左の人が出てきたところです。',
  nemaki: 'わたしも、2階にいたことにしました。うちは平屋です。',
  kodomo: '全部聞かれていました。朝、ひとことだけ。「がんばって」。',
  amimono: 'そっと、やりました。3回目で目が合いました。',
  kissa: '書いてみました。半分消したら、「ねむい」だけ残りました。',
  tsurikawa: '待ったら空きました。すわって、乗りすごしました。',
  juwaki: '5分話しました。番号をまちがえた人が、いちばんよく聞いてくれました。',
  fukuwarai: 'もうちょっと右にしました。左が、なつかしいです。',
  ido: '近所の人がお別れを言いに来ます。わたしは、どこへ引っ越すんでしょう。',
  madoguchi: 'いちばん下まで行きました。「悩みを続ける」しかありませんでした。',
  daruma: '（こちらも動きませんでした。困りごとだけ、さっきより近いです）',
  kaerimichi: '「ごっこ」をつけたら遊びになりました。晩ごはんまでやりました。',
  kamisama: '書いておいた紙が飛びました。何と書いたか、もう思い出せません。',
  shashin: '10秒で決めました。目をつぶっていました。',
  maigo: '泣いてみたら、まわりが少しすきました。そこに、すわりました。',
  janken: '0.2秒待ちました。むこうは、0.3秒待っていました。',
  kine: '待ちました。むこうも待っていました。もちが、かたくなりました。',
  uriko: '底まで見ました。左の長ぐつが入っていました。',
  rouka: 'ゆずったら、むこうもゆずりました。困りごとが、まん中に残りました。',
  shoki: '議事録ができました。「本人は、わりと元気だった」とあります。',
  damatte: '10秒だまっていました。その10秒は、困っていませんでした。',
  harigami: '打ちました。「困って、いる」になりました。まん中で、ひと息つけます。',
  sanpun: '7分たちました。残りの4分は、いまもどこかにあるそうです。',
  sekken: '壁まで行きました。壁は、思ったより近くでした。',
  makura: '電気を消して待ちました。先生も、いっしょに寝ていました。',
  mori: '3秒後に「わかります！」と聞こえました。いまの話かは、分かりません。',
  bijutsu: 'さわらずに見ていました。むこうから、さわってきました。',
  shutsuen: 'CMが明けました。知らないうちに、話が進んでいました。',
  udegumi: '言った本人にやってもらいました。いまは、わたしが腕を組んでいます。',
};
/** What came of a friend's answer. */
export const THEN_FRIEND = '友だちの言うとおりにしました。どうなったかは、会って話します。';

export interface Case {
  trouble: string;
  /** Those who answered. */
  who: Townsman[];
  /** Whose word was followed. */
  took?: Townsman;
  /** What a friend would say. */
  friend?: string;
}

/** Japanese in an address becomes nine letters for one; so it is a third as long. */
const pack = (words: string) => btoa(String.fromCharCode(...new TextEncoder().encode(words))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (packed: string | null): string => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob((packed ?? '').replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
  } catch {
    return '';
  }
};

export function toHash({ trouble, who, took, friend }: Case): string {
  return `${HASH}?${new URLSearchParams({ t: pack(trouble), p: who.map((p) => p.id).join('.'), ...(took && { k: took.id }), ...(friend && { f: pack(friend) }) })}`;
}

export function fromHash(hash: string): Case | undefined {
  if (!hash.startsWith(`${HASH}?`)) return undefined;
  const q = new URLSearchParams(hash.slice(HASH.length + 1));
  const trouble = cleanTrouble(unpack(q.get('t')));
  if (!trouble) return undefined;
  const who = [...new Set((q.get('p') ?? '').split('.'))].flatMap((id) => byId.get(id) ?? []);
  // Somebody has moved away since the link was made: whoever would come today comes.
  const three = who.length === ASKED ? who : panel(trouble);
  return { trouble, who: three, took: three.find((p) => p.id === q.get('k')), friend: cleanTrouble(unpack(q.get('f'))) };
}

const quoted = (words: string) => (words.startsWith('（') ? words : `「${words}」`);
/** What goes along with the link: the whole talk can be read without opening it. */
export function letter({ trouble, who, took, friend }: Case): string {
  if (friend) return `「${trouble}」への、わたしの答えです。\n「${friend}」`;
  return [`「${trouble}」と、町の人に相談しました。`, ...who.map((p) => `${p.name}${quoted(p.say)}`), ...(took ? [`→ ${took.id === ALWAYS ? 'AI' : took.name}の言うとおりにしました。${THEN[took.id]}`] : []), 'あなたなら、何と言いますか。'].join('\n');
}
