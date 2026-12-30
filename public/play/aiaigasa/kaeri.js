/*
 * 10人と歩き終えた人にだけ来る場面。こんどは、あなたが傘を忘れている。10人が来て、みんなで傘をさしかける。
 * 押した人のほうを見ると、その人は傘をまん中にもどす（あなたが10回してきたこと）。計算だけで、絵は draw.js の crowd。
 */
/** 来る順。row 1 は奥の列。rim は傘の高さ、come は来たときのひとこと、dry は見られたときの言いわけ。 */
export const COMING = [
  { kind: 'imouto', x: -58, h: 88, w: 17, row: 0, rim: 138, come: 'あ、いた！ 入る？', dry: 'わたし、長ぐつだから平気' },
  { kind: 'senpai', x: 146, h: 143, w: 25, row: 1, rim: 196, come: '傘ならあるよ。これが4本め', dry: 'この肩？ こういうもようだよ' },
  { kind: 'baachan', x: 108, h: 114, w: 22, row: 0, rim: 164, come: 'ほら、こっちへ寄りな', dry: 'ばあちゃんは、もう縮まないよ' },
  { kind: 'mother', x: -48, h: 128, w: 21, row: 1, rim: 190, come: 'またわすれたの', dry: 'ぬれてないよ' },
  { kind: 'inu', x: -112, h: 44, w: 25, row: 0, rim: 0, come: 'わん', dry: 'わふ。わふ' },
  { kind: 'tomodachi', x: 46, h: 134, w: 21, row: 1, rim: 190, come: '……入れば', dry: '……こっち見なくていいから' },
  { kind: 'buchou', x: 58, h: 58, w: 27, row: 0, rim: 116, come: 'いえ、とおりかかっただけです', dry: 'わたしは、これがいいのです' },
  { kind: 'ano-hito', x: 94, h: 128, w: 20, row: 1, rim: 186, come: 'このまえ、入れてもらったから', dry: '雨、きらいじゃないよ' },
  { kind: 'itoko', x: -152, h: 170, w: 21, row: 1, rim: 236, come: 'ここ、看板ないかららくちんだ', dry: 'オレはいいって。どうせ汗だし' },
  { kind: 'ani', x: -100, h: 138, w: 22, row: 1, rim: 192, come: 'だから、おれが持つって', dry: '靴はぬれてないだろ。靴は' },
];
const EVERY = 2.1; // つぎの人が来るまで
const WALK = 0.8; // 歩いてくる秒数
export const LOOK = 1.5; // 見ている秒数
export function gather() {
  return { t: 0, next: 1, all: COMING.map((p) => ({ ...p, came: 0, lean: 0, wet: 0, seen: false })), look: -1, till: 0, wet: 0, turn: 0, drip: null, after: null };
}
export const here = (s) => s.all.every((p) => p.came >= 1);
const to = (a, b, d) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d));
/** 1こま進める。起きたこと: ['come', i]、['here']、['end'] */
export function stepKaeri(s, dt) {
  const out = [];
  s.t += dt;
  const i = s.all.findIndex((p) => !p.came);
  if (i >= 0 && s.t >= s.next) (s.all[i].came = 0.01), (s.next = s.t + EVERY), out.push(['come', i]);
  const before = here(s);
  if (s.look >= 0 && s.t > s.till) s.look = -1;
  s.all.forEach((p, n) => {
    if (p.came) p.came = Math.min(1, p.came + dt / WALK);
    p.lean = to(p.lean, p.came >= 1 && s.look !== n ? 1 : 0, dt * (s.look === n ? 9 : 2.6));
    if (p.lean > 0.5) p.wet = Math.min(0.62, p.wet + dt * 0.05);
  });
  if (!before && here(s)) out.push(['here']);
  const side = s.look < 0 ? 0 : Math.sign(s.all[s.look].x);
  s.turn = to(s.turn, side, dt * 7);
  // だれも来ないうちは、まるごとぬれる。来てからは、しずくが左の肩にだけ
  const n = s.all.filter((p) => p.came >= 1).length;
  if (n > 3) (s.drip = ((s.drip ?? 0) + dt / 0.8) % 1), (s.wet = Math.min(0.34, s.wet + dt * 0.012));
  if (s.after === null && s.look < 0 && s.all.every((p) => p.seen)) s.after = s.t + 1.6;
  if (s.after !== null && s.t >= s.after) out.push(['end']), (s.after = Infinity);
  return out;
}
/** その人のほうを見る。もう来ている人だけ。 */
export function lookAt(s, i) {
  if (!s.all[i] || s.all[i].came < 1 || s.look === i) return false;
  (s.look = i), (s.till = s.t + LOOK), (s.all[i].seen = true);
  return true;
}
/** 押すと、待たずにつぎの人が来る。 */
export const hurry = (s) => void (s.next = Math.min(s.next, s.t));
