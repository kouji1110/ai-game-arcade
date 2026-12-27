/*
 * 13回の大みそか。読むのは、靴下を編む人。順に読むと、ひとつの家の話になる（だれが編んでいるかは、どこにも書かない）。
 * people: id, name, look（faces.js）, way（logic.js）, apart（両足がはなれている）。first: はじめの1回で、何足くすぐると、かならず分かるか。
 */
const P = (id, name, look, color, way = 'futsu', more = {}) => ({ id, name, look, color, way, ...more });
const both = { apart: true };

/** 寝方。カードに出る短い言葉と、遊び方の1行 */
export const WAYS = {
  futsu: ['', 'くすぐると、動く。'],
  okure: ['1回おくれて動く', 'くすぐられたときは動かず、次にだれかをくすぐったときに動く。'],
  nibui: ['2回めから動く', '1回めは気づかない。2回めにくすぐられたときから、動く。足が2本なら、どちらの足でも合わせて2回め。'],
  ichido: ['動くのは1回だけ', 'はじめにくすぐられたときだけ動いて、あとは起きない。'],
  ugokanai: ['何をしても動かない', 'くすぐっても動かない。'],
  gyaku: ['いつも動く。さわると止まる', 'しっぽがいつも動いている。くすぐられたときだけ、止まる。'],
  tsurare: ['つられて動く', '自分がくすぐられたときのほかに、となりの人が動いたときも動く。'],
};
export const wayWords = (p, people) => (p.way === 'tsurare' ? `${people.find((q) => q.id === p.with)?.name ?? 'となり'}につられる` : p.way === 'nibui' && p.apart ? '両足あわせて2回めから' : WAYS[p.way][0]);

export const YEARS = [
  {
    year: 1, strokes: 1, first: 1,
    people: [P('no', 'のぼるさん', 'wakai', 'ai'), P('gibo', 'お義母さん', 'gibo', 'aka')],
    night: 'はじめてこの家で年をこす。2人が寝たら、編んだ靴下をはかせて、おどろかせたい。',
    morning: 'お義母さんは何も言わずに、履いたまま初もうでに行った。',
  },
  {
    year: 4, strokes: 2, first: 2,
    people: [P('no', 'お父さん', 'wakai', 'ai'), P('gibo', 'お義母さん', 'gibo', 'aka'), P('gifu', 'お義父さん', 'gifu', 'mido'), P('mi', 'みどり', 'akan', 'momo')],
    night: 'みどりが生まれて、4人になった。くすぐるのは、2回まで。3回めでだれか起きる。',
    morning: 'みどりは右と左をいちどぬいで、また履いた。',
  },
  {
    year: 5, strokes: 2, first: 2,
    people: [P('no', 'お父さん', 'wakai', 'ai', 'futsu', both), P('gibo', 'お義母さん', 'gibo', 'aka'), P('mi', 'みどり', 'akan', 'momo')],
    night: 'お義父さんは病院で年をこす。お父さんは落ちつかないのか、両足がべつべつの方を向いている。',
    morning: 'お義父さんの分は病院へ持っていった。その日のうちに履いてくれた。',
  },
  {
    year: 7, strokes: 3, first: 2,
    people: [P('mi', 'みどり', 'onna', 'momo', 'futsu', both), P('gibo', 'お義母さん', 'gibo', 'aka', 'okure', both), P('no', 'お父さん', 'otou', 'ai')],
    night: 'けんたは、わたしの背中で寝ている。お義母さんは、なんでもひと足おくれるようになった。',
    morning: 'お義父さんの分も編んでしまった。お義母さんが、2枚かさねて履いた。',
  },
  {
    year: 10, strokes: 3, first: 2,
    people: [P('ke', 'けんた', 'otoko', 'kara', 'futsu', both), P('mi', 'みどり', 'onna', 'momo'), P('no', 'お父さん', 'otou', 'ai', 'nibui', both)],
    night: 'お義母さんの編み棒をもらった。わたしのより少し細い。お父さんはつかれてよく寝ている。',
    morning: 'けんたは片方をもうなくした。まだ朝の8時なのに。',
  },
  {
    year: 12, strokes: 3, first: 3,
    people: [P('no', 'お父さん', 'otou', 'ai'), P('mi', 'みどり', 'onna', 'momo'), P('ke', 'けんた', 'otoko', 'kara', 'nibui'), P('ne', 'ねこ', 'neko', 'mido', 'gyaku'), P('ka', 'カメ', 'kame', 'aka', 'ugokanai')],
    night: 'けんたがカメをひろい、みどりがねこをひろった。どちらも、だめとは言えなかった。けんたは、はしゃぎつかれて寝た。',
    morning: 'カメは履いたまま、春まで出てこなかった。',
  },
  {
    year: 16, strokes: 3, first: 2,
    people: [P('ke', 'けんた', 'otoko', 'kara', 'futsu', both), P('mi', 'みどり', 'juudai', 'momo', 'nibui'), P('no', 'お父さん', 'otou', 'ai'), P('ne', 'ねこ', 'neko', 'mido', 'gyaku')],
    night: 'みどりは話しかけても、1回めは返事をしない。寝ていても同じだ。',
    morning: '「学校には履いて行かないからね」。みどりは、机のいちばん上の引き出しに入れた。',
  },
  {
    year: 19, strokes: 3, first: 2,
    people: [P('no', 'お父さん', 'otou', 'ai', 'futsu', both), P('ke', 'けんた', 'wakamono', 'kara', 'nibui', both), P('ne', 'ねこ', 'neko', 'mido', 'gyaku')],
    night: 'みどりは帰ってこない。お父さんは足がのばせると言いながら、のばさなかった。',
    morning: 'みどりの分は箱で送った。返事は「ねこの写真もください」だった。',
  },
  {
    year: 23, strokes: 3, first: 2,
    people: [P('mi', 'みどり', 'otona', 'momo', 'futsu', both), P('ke', 'けんた', 'wakamono', 'kara', 'futsu', both), P('ta', 'たかしさん', 'takashi', 'mido')],
    night: 'みどりが人をつれてきた。寝る直前まで正座をしていた。',
    morning: 'たかしさんは、「いただきます」と言った。もう履いているのに。',
  },
  {
    year: 26, strokes: 4, first: 2,
    people: [P('mi', 'みどり', 'otona', 'momo', 'futsu', both), P('ta', 'たかしさん', 'takashi', 'mido', 'futsu', both), P('hi', 'ひなた', 'akan', 'kara', 'ichido'), P('ne', 'ねこ', 'neko', 'aka', 'gyaku')],
    night: 'ひなたはいちど笑うと、もう何をしても起きない。ねこは、ひなたのそばをはなれない。',
    morning: 'いちばん小さい靴下がいちばんむずかしい。3回ほどいた。',
  },
  {
    year: 31, strokes: 4, first: 2,
    people: [P('mi', 'みどり', 'otona', 'momo', 'futsu', both), P('ta', 'たかしさん', 'takashi', 'mido', 'futsu', both), P('hi', 'ひなた', 'onna', 'kara'), P('yu', 'ゆうた', 'otoko', 'ai', 'tsurare', { with: 'hi' })],
    night: 'ゆうたは、ひなたが動くと動く。こたつの右のすみはねこの場所だったので、だれも足を入れない。',
    morning: '「おばあちゃん、これ、いつ来たの」とゆうたがきいた。寝ないで見はっていたらしい。',
  },
  {
    year: 36, strokes: 2, first: 1,
    people: [P('no', 'じいじ', 'jii', 'ai', 'futsu', both), P('ka', 'カメ', 'kame', 'aka', 'ugokanai')],
    night: '雪でだれも来られない。こたつがこんなに広い。',
    morning: 'じいじは、「知ってたよ」と言った。「はじめの年から」',
  },
  {
    year: 40, strokes: 4, first: 2, last: true,
    people: [P('no', 'じいじ', 'jii', 'ai', 'futsu', both), P('ha', 'お母さん', 'haha', 'aka', 'okure', both), P('ta', 'たかしさん', 'takashi', 'mido'), P('hi', 'ひなた', 'juudai', 'kara', 'nibui')],
    night: '編みながら、お母さんが寝てしまった。編み棒をそっとぬいた。のこりは、わたしがやる。',
    morning: '1足あまった。わたしの大きさだった。いつ、編んだのだろう。',
  },
];
