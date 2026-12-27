/*
 * 帰り道。公園にいた6さいのユイが、いまの町を教えてくれる。
 * ユイの目印は、ユイにしか見えていないもの。まがる所が合うと、クレヨンの絵になって見える（DOODLE）。
 * 道は、行きとは反対の順。SAY は、まがってみた所でユイが言うこと。
 */
import { circ, line, poly, ring, row } from './pen.js';

export const KID_HELLO = ['ねえ、えきに行くの？　ユイ、近道しってるよ。', 'おばあちゃんのお店？　しらない。でも、いまの町なら、ぜんぶしってる。'];
export const KID = [
  { id: 'k-inu', name: '帰りの1つめ', goal: 'dagashi', plots: ['kusuri', 'sanba', 'dagashi', 'inu'], short: '三つごのロボットの角', ask: '三つごのロボットの角を、まがるの。',
    more: ['おなかを押すと、あったかいのか、つめたいのをうむの。', '夜は目がひかるよ。だから、こわくないの。'] },
  { id: 'k-eiga', name: '帰りの2つめ', goal: 'dance', plots: ['futon', 'eigakan', 'pan', 'dance'], short: 'ずっと逃げている人たちの角', ask: 'つぎは、ずーっと逃げてる人たちの所。',
    more: ['おにがいないのに、逃げてるの。', 'いくら走っても、おんなじ所にいるんだよ。'] },
  { id: 'k-kawa', name: '帰りの3つめ', goal: 'kasa', plots: ['kasa', 'akichi', 'hana', 'hashi'], short: '口をあけたおばけの角', ask: '口をあけたおばけがいるから、そこ。',
    more: ['歯がね、いっぱい。上にしか、はえてないの。', 'ユイも、そこで1本とられた。'] },
  { id: 'k-furo', name: '帰りの4つめ', goal: 'shichi', plots: ['kori', 'pump', 'sento', 'shichi'], short: 'くつ下の観覧車の角', ask: 'くつ下が観覧車にのってる所。',
    more: ['4台もあるの。のるのは、くつ下とタオル。', 'おりたら、ほかほか。かたっぽだけ、帰ってこないときもある。'] },
  { id: 'k-ekimae', name: '帰りのさいご', goal: 'toko', plots: ['gas', 'photo', 'tabako', 'toko'], short: 'エレベーターにとじこめられた人の角', ask: 'さいごはね、とげとげの人が、エレベーターにとじこめられてる角。',
    more: ['とげとげの人は、ずっと手をあげてるの。「すみませーん」って。', 'みどりの人。おみずは月に1回でいいんだって。'] },
];
export const KID_SAY = {
  dagashi: ['ね、三つごでしょ。まんなかの子が、いちばんおねえさん。', '前のいすは、ロボットの順番をまつ所。'],
  dance: ['ほら、逃げてる。きのうも逃げてた。', 'ユイ、おうえんしたことある。手をふってくれたけど、止まらなかった。'],
  kasa: ['あーんって、してるでしょ。', 'でも、先生はやさしいの。歯をとったら、シールくれた。'],
  shichi: ['ぐるぐる。いちばん上に来たくつ下は、町がぜんぶ見えるんだよ。'],
  toko: ['いた！　まだ、とじこめられてる。', '「もうすぐ出られるよ」って、いつも言ってあげるの。'],
  kusuri: ['ここは、犬がべつの犬になって出てくる所。', '入った犬と、出てきた犬を、ユイはかぞえてる。ちゃんと合ってた。'],
  sanba: ['ここの犬は、ユイのことを、ずっとどろぼうだと思ってる。'],
  inu: ['ここは、ねこの会社。あさ、みんな来て、ねるの。'],
  futon: ['パンのにおいで、おなかが鳴る角。鳴ったら、まがっちゃだめ。'],
  eigakan: ['お母さんが「すぐ終わるから」って言って、終わらない所。'],
  pan: ['ここの取っ手は、だれかがたべかけたの。'],
  akichi: ['ここは階段の公園。上まで行って、おりるだけ。たのしいよ。'],
  hana: ['お花やさん。おばさんが、しおれた子をくれるの。', 'ユイのうちで、また立つんだよ。'],
  hashi: ['ここは、へびの道。まっすぐあるくと、おちるの。', '……なにに？　しらない。'],
  kori: ['ピザの家。屋根のけむりを吸うと、ただなの。'],
  pump: ['おにいちゃんの塾。入る時は大きい口で、出る時は小さい声。'],
  sento: ['ここは、だれかの服がだれかの服になる所。'],
  gas: ['車のねる所。いびきは、しない。'],
  photo: ['スマホのびょういん。画面がわれた子が、ならんでるの。'],
  tabako: ['ちっちゃい人の窓。ユイは、のぞける。大人は、むり。'],
};
/** 駅に着いてから */
export const KID_LAST = {
  first: ['ついた！　ここが、えき。', 'ねえ。ユイがおばあちゃんになったら、ロボットも、なくなってる？'],
  picks: [
    { say: 'なくなっているかもね', back: 'ふうん。' },
    { say: 'まだあるといいね', back: 'でも、おばあちゃんのお店は、なくなったんでしょ。' },
  ],
  end: ['じゃあ、そのときは電話で教えてあげる。', '「三つごのロボットの角を、まがって」って。'],
  bye: 'それで、ちゃんと着くよ',
};

const C = { red: '#e2503f', blue: '#2f7fc4', green: '#3f9a57', yellow: '#f2b824', black: '#3a3040', pink: '#f08aa0' };
/** クレヨンの線。少しずれた2本でかく */
const cr = (c, w, ...p) => line(c, w, ...p) + `<g opacity=".55" transform="translate(1.6 -1.8)">${line(c, w * 0.6, ...p)}</g>`;
const smile = (c, x, y, r, w = 5) => `<path d="M${x - r} ${-y}Q${x} ${-y + r * 1.3} ${x + r} ${-y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const eyes = (x, y, d, r = 9) => circ(x - d, y, r, '#fff') + circ(x + d, y, r, '#fff') + ring(x - d, y, r, C.black, 4) + ring(x + d, y, r, C.black, 4) + circ(x - d + 2, y - 1, r * 0.42, C.black) + circ(x + d + 2, y - 1, r * 0.42, C.black);
/** 画用紙の空。太陽と雲 */
export const paper = (w, seed) => `<rect x="0" y="-412" width="${w}" height="620" fill="#fff6df"/>${row(9, (i) => cr('#a9d8ee', 7, 6, 384 - i * 15, w - 10, 392 - i * 15 + ((i * 7 + seed) % 9)))}${seed % 2 ? circ(w - 56, 318, 25, C.yellow) + row(9, (i) => cr(C.red, 5, w - 56 + 33 * Math.cos(i * 0.7), 318 + 33 * Math.sin(i * 0.7), w - 56 + 46 * Math.cos(i * 0.7), 318 + 46 * Math.sin(i * 0.7))) : cr('#fff', 15, 40, 322, 66, 334, 92, 320, 120, 330)}${row(Math.floor(w / 13), (i) => cr(C.green, 4, 5 + i * 13, -2, 8 + i * 13, 9 + ((i * 5 + seed) % 8)))}`;

/** 目印の場所の絵の上に、ユイがかきたすもの。座標は plots.js の now と同じ */
export const DOODLE = {
  dagashi: () => [[68, C.blue], [140, C.red], [212, C.green]].map(([x, c], i) => eyes(x, 128, 11) + cr(c, 7, x - 28, 72, x - 40, 92 + i * 3) + cr(c, 7, x + 28, 72, x + 38, 96 - i * 3) + cr(C.black, 4, x, 146, x, 164) + circ(x, 168, 6, C.yellow) + smile(C.black, x, 47, 13)).join(''),
  dance: () => row(3, (i) => cr(C.blue, 4, 98 + i * 70, 116, 98 + i * 70, 128) + circ(98 + i * 70, 111, 4, C.blue)) + `<g transform="translate(34 0)">${poly(C.red, -26, 4, 26, 4, 34, 62, 18, 84, -18, 84, -34, 62)}${poly(C.yellow, -20, 80, -12, 106, -6, 82)}${poly(C.yellow, 20, 80, 12, 106, 6, 82)}${eyes(0, 60, 11, 8)}${smile(C.black, 0, 36, 13)}${cr(C.red, 9, 26, 56, 48, 70)}</g>`,
  kasa: () => row(12, (i) => poly('#fff', 22 + i * 19, 126, 38 + i * 19, 126, 30 + i * 19, 96) + cr(C.black, 3, 22 + i * 19, 126, 30 + i * 19, 96, 38 + i * 19, 126)) + eyes(135, 226, 44, 24) + cr(C.black, 8, 60, 268, 104, 256) + cr(C.black, 8, 166, 256, 210, 268) + poly(C.pink, 126, 2, 226, 2, 212, 40, 176, 54, 140, 40) + cr(C.red, 4, 176, 4, 176, 40),
  shichi: () => [70, 113, 156, 199].map((x, i) => ring(x, 40, 18, [C.red, C.blue, C.yellow, C.green][i], 6)).join('') + ring(136, 306, 62, C.red, 8) + row(6, (i) => { const a = i * 1.047 + 0.3; const [x, y] = [136 + 62 * Math.cos(a), 306 + 62 * Math.sin(a)]; return cr(C.blue, 4, 136, 306, x, y) + `<path transform="translate(${x.toFixed(1)} ${(-y).toFixed(1)})" d="M-7 -6H5V10H17V20H-1Q-7 18 -7 10Z" fill="${[C.yellow, C.pink, C.green][i % 3]}" stroke="${C.black}" stroke-width="3" stroke-linejoin="round"/>`; }),
  toko: () => circ(228, 90, 7, '#fff') + eyes(228, 82, 6, 5) + smile(C.black, 228, 70, 4, 3) + cr(C.green, 7, 236, 62, 246, 84, 246, 100) + ring(228, 62, 46, C.red, 6) + `<g transform="translate(150 -190)"><path d="M-104 -30H78Q96 -30 96 -12V18Q96 34 80 34H74L82 58 52 34H-104Q-120 34 -120 18V-12Q-120 -30 -104 -30Z" fill="#fff" stroke="${C.black}" stroke-width="5" stroke-linejoin="round"/></g><text x="138" y="-180" font-size="30" text-anchor="middle" fill="${C.black}" font-weight="700" class="kidword">すみませーん</text>`,
};
