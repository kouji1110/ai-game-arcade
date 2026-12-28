/*
 * はらなかった写真（画面なし）: 見本と同じ1枚を撮る。見本は、町の9枚か、友だちがリンクで送ってきた1枚。
 * 写真は、みんなの時計だけで決まる。だから、だれかが撮った写真は、かならず同じに撮れる。
 * リンクに入るのも、どの場所か・時計の数・題の番号だけ（言葉は入らない）。
 */
import { W, H, beatOf, begin, onFilm } from './logic.js';
import { STAGES } from './stages.js';

/** t は、シャッターを切ったときのみんなの時計。note は、同じに撮れたら読める裏の1行 */
export const SAMPLES = [
  { id: 'soft', title: '考えていること', t: [1.852, 1.852], note: '聞いたら「夕飯のこと」と言った。' },
  { id: 'gum', title: '日がさがはえた', t: [0, 0.2, 1.975], note: '髪をとかしていたら、開いた。' },
  { id: 'bus', title: 'どちらもゆずらない', t: [0.658, 1.025], note: 'カメが勝った。' },
  { id: 'hige', title: 'おじさんの記念写真', t: [0.977, 0.306, 0.175], note: 'おじさんは「うまく撮れた？」と聞いた。' },
  { id: 'te', title: 'つまむ', t: [8.761, 1.125, 2.333], note: 'つまんだら、連れて帰れると思った。' },
  { id: 'shiofuki', title: 'はえた', t: [2.698, 1.964], note: 'おじさんは3秒だけ、よろこんだ。' },
  { id: 'tenshi', title: '前に出る', t: [2.639, 0.802, 1.369, 4.258], note: 'おじいちゃんは「ゆずる」と言った。' },
  { id: 'hanabi', title: 'いいことを思いついた', t: [4.806, 3.389], note: '「なに？」と聞いたら「さあ」と言った。' },
  { id: 'dango', title: 'おだんご頭', t: [4.139, 0.433, 3.069, 0.042], note: '「もう1こ、つけて」と言われて、30分待った。' },
];
/** 友だちに出すときの題。番号で送るので、足すときは終わりに */
export const TITLES = ['心霊写真', '会心の1枚', '証拠', 'これは偶然です', '母には見せない', '芸術', 'なぜ撮ったのか', '目撃者はわたしだけ', 'まだ怒られていない', '奇跡', 'いつもの朝', '題はあとで'];

export const stageOf = (id) => STAGES.find((st) => st.id === id);
/** 1枚につき、どれもこのずれまで（写真のピクセル） */
export const NEAR = 44;

const seen = (st, th, t) => (th.touch ?? [[0, 0, 0.3]]).some(([ax, ay, r]) => {
  const p = onFilm(st, th, t, [ax, ay]);
  const m = r * p.s;
  return p.x > -m && p.x < W + m && p.y > -m && p.y < H + m;
});
/** 0〜1 で回る物どうしのずれ */
const round = (a, b) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));

/** いまの写真 t と見本 goal をくらべる。形は logic.js の judge と同じ */
export function match(st, t, goal) {
  const miss = [];
  let gap = 0;
  st.things.forEach((th, i) => {
    if (!seen(st, th, t[i]) && !seen(st, th, goal[i])) return;
    const mid = th.touch?.[0] ?? [0, 0];
    const a = onFilm(st, th, t[i], mid);
    const b = onFilm(st, th, goal[i], mid);
    const place = Math.hypot(a.x - b.x, a.y - b.y) + (th.sky ? 0 : Math.abs(a.s - b.s) * 0.5);
    const beat = st.needs.find((n) => n.a === th.id && n.beat)?.beat[0];
    const shape = th.go?.how === 'boom' ? Math.abs(a.at.p - b.at.p) * 220 : beat ? round(beatOf(t[i], beat), beatOf(goal[i], beat)) * 260 : 0;
    const d = Math.max(place, shape);
    if (d > NEAR) miss.push({ a: th.id, name: th.name, from: [a.x, a.y], to: [b.x, b.y], d: place, shape: place <= NEAR });
    gap = Math.max(gap, (d / NEAR) * 34);
  });
  miss.sort((a, b) => b.d - a.d);
  const ok = !miss.length;
  return { ok, fine: ok && gap <= 13, gap, miss, hide: [], percent: ok ? Math.round(100 - Math.max(0, gap - 3) * 0.6) : 0 };
}
/** まだだれも動かしていない写真は、出せない */
export const untouched = (st, t) => match(st, t, begin(st).t).ok;

export const HASH = '#onaji-shashin=';
export const pack = (id, t, title) => HASH + [id, ...t.map((v) => Math.max(0, Math.round(v * 1000))), title].join('.');
export function unpack(hash) {
  const m = /^#onaji-shashin=([a-z]{2,12})((?:\.\d{1,7}){2,4})\.(\d{1,2})$/.exec(String(hash ?? ''));
  const st = m && stageOf(m[1]);
  if (!st) return null;
  const t = m[2].slice(1).split('.').map((v) => Number(v) / 1000);
  const title = TITLES[Number(m[3])];
  return title && t.length === st.things.length ? { id: st.id, t, title } : null;
}
