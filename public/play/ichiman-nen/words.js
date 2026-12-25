/* 年表と、生きものひとりひとりに付ける言葉。島で本当に起きたことだけを言う。 */
import { FINDS } from './finds.js';
import { EVENTS, LAND } from './world.js';

const pick = (list, n) => list[Math.abs(Math.floor(n)) % list.length];
const years = (gens) => `${(gens * 100).toLocaleString('ja-JP')}年`;
export const yearOf = (gen) => years(gen);

const LANDED = {
  umi: ['海に入った。泳げないので、底を歩いている。', '海へ。まるい体は浮くので、すこしこまっている。'],
  mori: ['林へ。実は、まだ見上げるだけ。', '林に着いた。木を足だと思っている。'],
  ana: ['洞くつへ。だれにも見つからないので、色はどうでもよくなった。', '洞くつの入口で頭を打った。それでも入った。'],
  iwa: ['岩山をのぼりはじめた。1段目に、100年かかった。', '岩山へ。上に何があるかは知らない。'],
  hara: ['草原にもどってきた。'],
  tani: ['吹きあげ谷に落ちた。すこしだけゆっくり落ちた。', '谷へ。下から風が吹いている。足は何の役にも立っていない。'],
};
const EVENT = {
  takaku: '木がのびた。実は、ずっと上。', hikuku: '木がたおれて実が低くなった。', samuku: '寒くなった。小さい子からふるえている。', atataka: 'あたたかくなった。',
  uminosachi: '海がゆたかになった。', hideri: '草原がかれた。', kusa: '草がしげった。', rakuban: '洞くつの天井が下がった。', kinoko: '洞くつに光るきのこ。',
  kaze: '谷の風が強くなった。', jishin: '地しん。岩山の段が高くなった。', kiba: 'いちばん速い子にきばが生えた。', inseki: 'いん石が落ちた。', hashika: 'はやり病。数の多い種類からいなくなった。', hashi: '流木にのって、どこへでも行けるようになった。',
};
const WHY = { ue: '食べものが足りなかった', tabe: 'きばの子に食べられた', toshi: '年をとって、子がつづかなかった', samusa: '寒さにまけた', jiko: 'あの日をこえられなかった', tori: '目立って鳥につかまった' };
export const whyOf = (kind) => WHY[Object.entries(kind.ends).sort((a, b) => b[1] - a[1])[0][0]];

/** 年表の1行。{ text, big, id, kind }。言うほどのことでなければ null。 */
export function line(n, kinds, book) {
  const kind = n.kind === null || n.kind === undefined ? null : kinds[n.kind];
  const name = kind ? nearName(kind, kinds) : '';
  const c = n.id ? book.get(n.id) : null;
  if (n.type === 'start') {
    const late = n.guest && !kinds[1].type;
    return { text: !n.guest ? '島に最初の子が着いた。' : late ? `島に、「${kinds[0].name}」が着いた。「${kinds[1].name}」のたまごは、1000年あとに流れつく。` : `「${kinds[0].name}」は草原に、「${kinds[1].name}」は林に着いた。8ひきずつ。`, big: true, kind: 0 };
  }
  if (n.type === 'arrive') return { text: `「${kinds[1].name}」のたまごが草原に流れついた。8ぴき、かえった。`, big: true, kind: 1, id: n.id };
  if (n.type === 'end') return { text: `「${kinds[n.kind].name}」の子孫がひとりもいなくなった。${years(n.gen)}、つづいた。島はもう1ぴきの子孫のものに。`, big: true, kind: n.kind };
  if (n.type === 'land') return { text: `${name}が${pick(LANDED[n.home], n.gen + n.id)}`, id: n.id, kind: n.kind };
  if (n.type === 'event') return { text: EVENT[n.event], big: true, event: n.event };
  if (n.type === 'kind') return { text: born(kind, kinds, c, n.gen), id: n.id, kind: n.kind };
  if (n.type === 'lost') {
    if (kind.from === null) return { text: `「${kind.name}」と同じ形の子はもういない。${years(n.gen)}、つづいた。`, big: true, kind: 0 };
    if (kind.peak < 8 && n.gen - kind.born < 14) return null;
    return { text: `${name}がいなくなった。${years(n.gen - kind.born)}、生きた。いちばん多かったわけは「${whyOf(kind)}」。`, kind: n.kind };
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
  if (!c) return `${place}に${k.name}。`;
  const tail = [
    c.fang > 0.35 ? '草にはもう見向きもしない。' : '',
    c.v < 0.05 ? 'ほとんどうごかない。それで生きていけるらしい。' : '',
    c.v > 2.2 ? '速い。どこへ急いでいるのかは、だれも知らない。' : '',
    c.h > 280 ? '高い所の実をひとりじめしている。' : '',
    c.thick > 1.9 ? '太い。重くて、強くて、よく食べる。' : '',
    c.thick < 0.55 ? '糸のように細い。力はないけれど、腹もへらない。' : '',
    c.strokes.length > 9 ? '足が多い。どれが前足かは本人も決めていない。' : '',
    c.strokes.length === 1 ? '線1本になってしまった。' : '',
    c.home === 'tani' && c.loft > 0.85 ? '落ちてこない。飛ぶことを思いついたわけではない。' : '',
    c.home === 'umi' && c.v > 0.7 ? '泳ぎかたは、だれにも教わっていない。' : '',
    c.home === 'ana' && c.h < 120 ? '天井に合わせて低くなった。' : '',
  ].find(Boolean);
  const start = pick([`${place}で${from}の子孫から${k.name}が分かれた。`, `${place}に${k.name}。もとは${from}。`, `${k.name}がふえている。${from}とはもう似ていない。`], gen + k.id);
  return `${start}${tail ?? ''}`;
}

/** 生きものの札に書く、ひとこと。 */
export function remark(c, world) {
  const n = c.id * 7 + 3;
  const lines = [];
  if (c.ate) lines.push(`${c.ate}ひき、食べました。`.replace(/([1680])ひき/, '$1ぴき').replace('3ひき', '3びき'));
  if (c.fang > 0.35 && !c.ate) lines.push(pick(['きばはあります。まだ、だれにも追いつけません。', 'こわい顔をしていますが、おなかがすいているだけです。'], n));
  if (c.home === 'umi') lines.push(c.v > 0.9 ? pick(['泳いでいます。足だったところで。', '海の中ではこの島でも速いほうです。'], n) : c.v < 0.15 ? pick(['泳いでいるというより、ういています。', '波まかせです。'], n) : '少しずつ泳ぎになってきました。');
  if (c.home === 'mori') lines.push(c.reach > world.isle.fruit ? pick(['実に頭がとどきます。', '背のびをしなくても、食べられます。'], n) : pick(['実には、とどきません。落ちるのを待っています。', '上ばかり見ています。'], n));
  if (c.home === 'ana') lines.push(c.h > world.isle.roof * 1.4 ? pick(['ここで暮らすには大きすぎます。ずっとねころんでいます。', '頭をよく打ちます。'], n) : pick(['天井の下をちょうどよく通ります。', '暗いので、自分が何色か知りません。'], n));
  if (c.home === 'iwa') lines.push(c.v > 0.5 ? pick(['段をつぎつぎこえます。', '高い所がすきなようです。'], n) : pick(['1段目の下にずっといます。', 'のぼっては、もどってきます。'], n));
  if (c.home === 'hara') lines.push(c.v > 1.8 ? pick(['草原を走りぬけます。', '止まりかたを知りません。'], n) : pick(['草を食べて、寝て、少し歩きます。', '急ぐ用はありません。'], n));
  if (c.home === 'tani') lines.push(c.loft > 0.85 ? pick(['飛んでいます。足だったもので。', 'もう何年も地面を見ていません。', '風が止まったらどうするかは、考えていません。'], n) : c.loft > 0.4 ? pick(['ときどき浮きます。', '落ちるのが、おそくなってきました。'], n) : '谷の底を歩いています。上はにぎやかです。');
  if (c.age >= 6) lines.push('もうかなりのお年です。');
  else if (c.e > 1.8) lines.push('おなかは、いっぱいです。');
  else if (c.e < 0.3) lines.push('おなかが、すいています。');
  return lines.slice(0, 2).join('');
}
export const eventOf = (id) => EVENTS.find((e) => e.id === id);

const heads = (n) => `${n}${[1, 6, 8, 0].includes(n % 10) ? 'ぴき' : n % 10 === 3 ? 'びき' : 'ひき'}`;
/** 1万年の記録の、いちばん上の言葉。この島で本当に起きたことから、いちばん大きな変化を2つまで。 */
export function closing(kinds, first, folk) {
  if (kinds[1]?.root === 1) {
    const [a, b] = [0, 1].map((r) => ({ name: kinds[r].name, n: kinds.filter((k) => k.root === r).reduce((sum, k) => sum + k.alive, 0), end: Math.max(0, ...kinds.filter((k) => k.root === r && k.died !== null).map((k) => k.died)) }));
    if (!a.n || !b.n) {
      const [on, off] = a.n ? [a, b] : [b, a];
      return `いま島にいるのは、ぜんぶ「${on.name}」の子孫です。「${off.name}」の子孫は${years(off.end)}にいなくなりました。`;
    }
    return `「${a.name}」の子孫が${heads(a.n)}、「${b.name}」の子孫が${heads(b.n)}。${a.n === b.n ? '同じ数です。' : `多いのは「${a.n > b.n ? a.name : b.name}」です。`}`;
  }
  const alive = kinds.filter((k) => k.known && k.alive).sort((p, q) => q.alive - p.alive);
  const main = folk.filter((c) => c.kind === alive[0]?.id);
  const mean = (get) => main.reduce((sum, c) => sum + get(c), 0) / (main.length || 1);
  const [lines, mass, tall] = [mean((c) => c.strokes.length), mean((c) => c.mass), mean((c) => c.h)];
  const old = first.strokes.length;
  const fast = folk.slice().sort((p, q) => q.v - p.v)[0];
  const fly = folk.filter((c) => c.home === 'tani' && c.loft > 0.85).length;
  const swim = folk.filter((c) => c.home === 'umi' && c.v > 0.25).length;
  const fang = folk.filter((c) => c.fang > 0.35).length;
  const ratio = (a, b) => (a > 0 && b > 0 ? Math.abs(Math.log(a / b)) : 0);
  const facts = [
    [alive.length === 1 ? 9 : 0, 'のこったのは、1種類だけでした。'],
    [kinds[0].alive ? 5 : 0, `はじめと同じ形の子がまだ${heads(kinds[0].alive)}います。`],
    [fly > 2 ? 1.5 + fly / 14 : 0, `${heads(fly)}が空を飛んでいます。`],
    [swim > 4 ? 0.7 + swim / 24 : 0, `${heads(swim)}が海を泳いでいます。`],
    [fang ? 1 + fang / 6 : 0, `きばのある子が${heads(fang)}います。`],
    [Math.abs(lines - old) >= 1.5 ? 0.6 + Math.abs(lines - old) / 4 : 0, `線は${old}本から${Math.round(lines)}本に${lines > old ? 'ふえ' : 'へり'}ました。`],
    [ratio(mass, first.mass) * 1.6, `重さは、${Math.round(first.mass)}kgから${Math.round(mass)}kgになりました。`],
    [ratio(tall, first.h) * 1.7, `背は${(first.h / 100).toFixed(1)}mから${(tall / 100).toFixed(1)}mになりました。`],
    [fast ? fast.v / 1.9 : 0, `いちばん速い子は、1秒に${fast?.v.toFixed(1)}m${fast?.home === 'umi' ? '泳ぎ' : fast?.home === 'tani' ? '飛び' : '走り'}ます。`],
  ].filter(([k]) => k > 0.35).sort((a, b) => b[0] - a[0]);
  return facts.slice(0, 2).map(([, text]) => text).join('') || `1ぴきのらくがきが、${alive.length}種類になりました。`;
}
