/* 年表と、生きものひとりひとりに付ける言葉。島で本当に起きたことだけを言う。 */
import { FINDS } from './finds.js';
import { EVENTS, LAND } from './world.js';

const pick = (list, n) => list[Math.abs(Math.floor(n)) % list.length];
const years = (gens) => `${(gens * 100).toLocaleString('ja-JP')}年`;
export const yearOf = (gen) => years(gen);

const LANDED = {
  umi: ['海に入った。泳げないので、底を歩いている。', '海へ。まるい体は浮くので、すこしこまっている。'],
  mori: ['林へ。実は、まだ見上げるだけ。', '林に着いた。木を、足だと思っている。'],
  ana: ['洞くつへ。だれにも見つからないので、色はどうでもよくなった。', '洞くつの入口で、頭を打った。それでも入った。'],
  iwa: ['岩山をのぼりはじめた。1段目に、100年かかった。', '岩山へ。上に何があるかは、知らない。'],
  hara: ['草原に、もどってきた。'],
  tani: ['吹きあげ谷に、落ちた。すこしだけ、ゆっくり落ちた。', '谷へ。下から風が吹いている。足は、何の役にも立っていない。'],
};
const EVENT = {
  takaku: '木が、のびた。実は、ずっと上。', hikuku: '木がたおれて、実が低くなった。', samuku: '寒くなった。小さい子から、ふるえている。', atataka: 'あたたかくなった。',
  uminosachi: '海が、ゆたかになった。', hideri: '草原が、かれた。', kusa: '草が、しげった。', rakuban: '洞くつの天井が、下がった。', kinoko: '洞くつに、光るきのこ。',
  kaze: '谷の風が、強くなった。', jishin: '地しん。岩山の段が、高くなった。', kiba: 'いちばん速い子に、きばが生えた。', inseki: 'いん石が、落ちた。', hashika: 'はやり病。数の多い種類から、いなくなった。', hashi: '流木にのって、どこへでも行けるようになった。',
};
const WHY = { ue: '食べものが足りなかった', tabe: 'きばの子に、食べられた', toshi: '年をとって、子がつづかなかった', samusa: '寒さに、まけた', jiko: 'あの日を、こえられなかった', tori: '目立って、鳥につかまった' };
export const whyOf = (kind) => WHY[Object.entries(kind.ends).sort((a, b) => b[1] - a[1])[0][0]];

/** 年表の1行。{ text, big, id, kind }。言うほどのことでなければ null。 */
export function line(n, kinds, book) {
  const kind = n.kind === null || n.kind === undefined ? null : kinds[n.kind];
  const name = kind ? nearName(kind, kinds) : '';
  const c = n.id ? book.get(n.id) : null;
  if (n.type === 'start') return { text: n.guest ? `島に、「${kinds[0].name}」と「${kinds[1].name}」が着いた。8ひきずつ。` : '島に、最初の子が着いた。', big: true, kind: 0 };
  if (n.type === 'end') return { text: `「${kinds[n.kind].name}」の子孫が、ひとりもいなくなった。${years(n.gen)}、つづいた。島は、もう1ぴきの子孫のものに。`, big: true, kind: n.kind };
  if (n.type === 'land') return { text: `${name}が、${pick(LANDED[n.home], n.gen + n.id)}`, id: n.id, kind: n.kind };
  if (n.type === 'event') return { text: EVENT[n.event], big: true, event: n.event };
  if (n.type === 'kind') return { text: born(kind, kinds, c, n.gen), id: n.id, kind: n.kind };
  if (n.type === 'lost') {
    if (kind.from === null) return { text: `「${kind.name}」と同じ形の子は、もういない。${years(n.gen)}、つづいた。`, big: true, kind: 0 };
    if (kind.peak < 8 && n.gen - kind.born < 14) return null;
    return { text: `${name}が、いなくなった。${years(n.gen - kind.born)}、生きた。いちばん多かったわけは「${whyOf(kind)}」。`, kind: n.kind };
  }
  if (n.type === 'find') {
    const f = FINDS.find((q) => q.id === n.find);
    return { text: `図鑑に「${f.name}」。${f.note}。`, find: n.find, id: n.id };
  }
  return null;
}
/** 名前のついていない種は、名前のある先祖で呼ぶ。 */
export function nearName(kind, kinds) {
  let k = kind;
  while (k && !k.name && k.from !== null) k = kinds[k.from];
  if (k?.name && k.from === null) return `「${k.name}」`;
  return k?.name || 'だれか';
}
function born(k, kinds, c, gen) {
  const from = k.from === null ? null : nearName(kinds[k.from], kinds);
  const place = LAND[k.home].name;
  if (!c) return `${place}に、${k.name}。`;
  const tail = [
    c.fang > 0.35 ? '草には、もう見向きもしない。' : '',
    c.v < 0.05 ? 'ほとんど、うごかない。それで生きていけるらしい。' : '',
    c.v > 2.2 ? '速い。どこへ急いでいるのかは、だれも知らない。' : '',
    c.h > 280 ? '高い所の実を、ひとりじめしている。' : '',
    c.thick > 1.9 ? '太い。重くて、強くて、よく食べる。' : '',
    c.thick < 0.55 ? '糸のように細い。力はないけれど、腹もへらない。' : '',
    c.strokes.length > 9 ? '足が多い。どれが前足かは、本人も決めていない。' : '',
    c.strokes.length === 1 ? '線1本に、なってしまった。' : '',
    c.home === 'tani' && c.loft > 0.85 ? '落ちてこない。飛ぶことを、思いついたわけではない。' : '',
    c.home === 'umi' && c.v > 0.7 ? '泳ぎかたは、だれにも教わっていない。' : '',
    c.home === 'ana' && c.h < 120 ? '天井に合わせて、低くなった。' : '',
  ].find(Boolean);
  const start = pick([`${place}で、${from}の子孫から、${k.name}が分かれた。`, `${place}に、${k.name}。もとは、${from}。`, `${k.name}が、ふえている。${from}とは、もう似ていない。`], gen + k.id);
  return `${start}${tail ?? ''}`;
}

/** 生きものの札に書く、ひとこと。 */
export function remark(c, world) {
  const n = c.id * 7 + 3;
  const lines = [];
  if (c.ate) lines.push(`${c.ate}ひき、食べました。`.replace(/([1680])ひき/, '$1ぴき').replace('3ひき', '3びき'));
  if (c.fang > 0.35 && !c.ate) lines.push(pick(['きばはあります。まだ、だれにも追いつけません。', 'こわい顔をしていますが、おなかがすいているだけです。'], n));
  if (c.home === 'umi') lines.push(c.v > 0.9 ? pick(['泳いでいます。足だったところで。', '海の中では、この島でも速いほうです。'], n) : c.v < 0.15 ? pick(['泳いでいるというより、ういています。', '波まかせです。'], n) : '少しずつ、泳ぎになってきました。');
  if (c.home === 'mori') lines.push(c.reach > world.isle.fruit ? pick(['実に、頭がとどきます。', '背のびをしなくても、食べられます。'], n) : pick(['実には、とどきません。落ちるのを待っています。', '上ばかり見ています。'], n));
  if (c.home === 'ana') lines.push(c.h > world.isle.roof * 1.4 ? pick(['ここで暮らすには、大きすぎます。ずっと、ねころんでいます。', '頭を、よく打ちます。'], n) : pick(['天井の下を、ちょうどよく通ります。', '暗いので、自分が何色か知りません。'], n));
  if (c.home === 'iwa') lines.push(c.v > 0.5 ? pick(['段を、つぎつぎこえます。', '高い所が、すきなようです。'], n) : pick(['1段目の下に、ずっといます。', 'のぼっては、もどってきます。'], n));
  if (c.home === 'hara') lines.push(c.v > 1.8 ? pick(['草原を、走りぬけます。', '止まりかたを、知りません。'], n) : pick(['草を食べて、寝て、少し歩きます。', '急ぐ用は、ありません。'], n));
  if (c.home === 'tani') lines.push(c.loft > 0.85 ? pick(['飛んでいます。足だったもので。', 'もう、何年も地面を見ていません。', '風が止まったらどうするかは、考えていません。'], n) : c.loft > 0.4 ? pick(['ときどき、浮きます。', '落ちるのが、おそくなってきました。'], n) : '谷の底を、歩いています。上は、にぎやかです。');
  if (c.age >= 6) lines.push('もう、かなりのお年です。');
  else if (c.e > 1.8) lines.push('おなかは、いっぱいです。');
  else if (c.e < 0.3) lines.push('おなかが、すいています。');
  return lines.slice(0, 2).join('');
}
export const eventOf = (id) => EVENTS.find((e) => e.id === id);

/** 1万年の記録の、いちばん上の言葉。 */
export function closing(kinds, first, last) {
  const alive = kinds.filter((k) => k.known && k.alive);
  if (kinds[1]?.root === 1) {
    const n = [0, 1].map((r) => kinds.filter((k) => k.root === r).reduce((sum, k) => sum + k.alive, 0));
    const [a, b] = [kinds[0].name, kinds[1].name];
    if (!n[0] || !n[1]) return `島にいるのは、みんな「${n[0] ? a : b}」の子孫です。「${n[0] ? b : a}」のことは、家系図だけがおぼえています。`;
    return `「${a}」の子孫が${n[0]}、「${b}」の子孫が${n[1]}。1万年では、決まりませんでした。`;
  }
  if (alive.some((k) => k.id === 0)) return '最初の子は、まだいます。1万年、変わらないことをえらびました。';
  if (alive.length === 1) return 'のこったのは、1種類だけ。ほかの子は、みんな昔の話です。';
  if (last.home === 'tani') return 'いちばん多いのは、飛んでいる子。はじめの子は、とべませんでした。';
  if (last.home === 'umi') return 'いちばん多いのは、海の子。陸を歩いていたことは、だれもおぼえていません。';
  if (last.strokes.length >= first.strokes.length + 5) return `線${first.strokes.length}本だった子が、線${last.strokes.length}本になりました。だれも、かき足していません。`;
  if (last.strokes.length < first.strokes.length) return '1万年かけて、線がへりました。いらなかったようです。';
  return `${alive.length}種類が、1ぴきのらくがきから。`;
}
