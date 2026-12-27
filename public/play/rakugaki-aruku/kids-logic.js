/* こどもと遊ぶ「えが あるくよ」のきまり。画面のことは、ここにはない。
   どんな絵でも歩けるようにする（足がなければ、生やす）。おうえん1回で、練習が1回すすむ。 */
import { KIDS as TRIES, createSchool } from './learn.js';
import { buildRig, isClosed, lengthOf } from './rig.js';
import { COURSES, praiseOf } from './sim.js';

export const LIMIT = { max: 60, most: 9 };
/** こどもの絵の体。線が多くても、大きい線だけが体になる */
export const bodyOf = (strokes) => buildRig(strokes, LIMIT);
export const ROAD = COURSES[0];
export const RUNS = 5; // 歩くのは5回。さいごが、おでかけ
export const MOST = 30; // 練習は30回まで
export const MARKS = [
  { id: 'hana', m: 1.2, name: 'おはな' },
  { id: 'neko', m: 3, name: 'ねこ' },
  { id: 'posuto', m: 5, name: 'ぽすと' },
  { id: 'zou', m: 7.6, name: 'ぞう' },
  { id: 'umi', m: 11, name: 'うみ' },
];
/** ゆきの やまへの道。長さは、うみと同じ（体の動きも、地面も変わらない） */
export const SNOW = [
  { id: 'ouchi', m: 1.2, name: 'おうち' },
  { id: 'daruma', m: 3, name: 'ゆきだるま' },
  { id: 'usagi', m: 5, name: 'うさぎ' },
  { id: 'momi', m: 7.6, name: 'おおきな き' },
  { id: 'yama', m: 11, name: 'ゆきやま' },
];
export const PLACES = ['umi', 'yuki'];
export const roadOf = (to) => (to === 'yuki' ? SNOW : MARKS);
/** m すすんだとき、さいごに通りすぎたもの（まだなら null） */
export const markAt = (m, to = 'umi') => roadOf(to).filter((q) => m >= q.m).at(-1) ?? null;

const boxOf = (strokes) => {
  const xs = strokes.flatMap((s) => s.pts.map((p) => p[0]));
  const ys = strokes.flatMap((s) => s.pts.map((p) => p[1]));
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
/** 小さくかいた絵は大きく、大きすぎる絵は小さく。まん中は変えない */
export function sized(strokes, low = 130, high = 210) {
  const b = boxOf(strokes);
  const big = Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
  const k = big < low ? low / big : big > high ? high / big : 1;
  if (k === 1) return strokes;
  const [cx, cy] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  return strokes.map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]) }));
}

/** 足が要るか。閉じた体があって、下までとどく線が1本もないとき */
export function needsFeet(strokes) {
  const rig = bodyOf(strokes);
  if (!rig) return true;
  if (!rig.hinges.length) return true;
  const solid = rig.ink.filter((s) => !s.deco);
  if (!solid.some((s) => s.closed)) return false; // ひもだけの子は、ひものまま
  const low = boxOf(strokes.filter((s) => isClosed(s.pts))).y1;
  return !strokes.some((s) => !isClosed(s.pts) && lengthOf(s.pts) > 24 && Math.max(s.pts[0][1], s.pts.at(-1)[1]) > low + 8);
}
/** 生やす足。いちばん低い体（体がなければ、絵のいちばん下）から、2本か、横に長ければ4本 */
export function feetFor(strokes) {
  const all = boxOf(strokes);
  // 下から三分の一の高さで、線のある幅をはかる
  const cut = all.y1 - Math.max(14, (all.y1 - all.y0) * 0.3);
  const low = strokes.flatMap((s) => s.pts).filter((p) => p[1] >= cut);
  const [x0, x1] = [Math.min(...low.map((p) => p[0])), Math.max(...low.map((p) => p[0]))];
  const wide = Math.max(40, x1 - x0);
  const mid = (x0 + x1) / 2;
  const four = wide > 120;
  const long = Math.max(56, Math.min(84, (all.y1 - all.y0) * 0.55));
  const at = four ? [-0.4, -0.18, 0.18, 0.4] : [-0.26, 0.26];
  const c = strokes.reduce((a, b) => (lengthOf(b.pts) > lengthOf(a.pts) ? b : a)).c;
  return at.map((k) => {
    const x = mid + k * wide;
    // その x で、いちばん低い線の所からはじめる
    const near = strokes.flatMap((s) => s.pts).filter((p) => Math.abs(p[0] - x) < 16);
    const y = near.length ? Math.max(...near.map((p) => p[1])) : all.y1;
    const out = Math.sign(k) * 9;
    return { c, w: 1, feet: true, pts: [[x, y - 10], [x + out * 0.5, y + long * 0.45], [x + out, all.y1 + long]] };
  });
}
/** 絵から、歩ける子を作る。grown は、生えた足（なければ空） */
export function born(raw) {
  const strokes = sized(raw.filter((s) => s.pts.length > 1 && lengthOf(s.pts) >= 8));
  if (!strokes.length) return null;
  const grown = needsFeet(strokes) ? feetFor(strokes) : [];
  const all = [...grown, ...strokes];
  const rig = bodyOf(all);
  if (!rig?.hinges.length) return null;
  return { strokes: all, grown, rig, flat: rig.plan.lines.map((q) => ({ closed: q.closed, deco: q.deco !== null })) };
}

/** 練習。1回ごとに、その回までのいちばん（遠くまで、なるべく立って）を返す */
export function* school(strokes, seed, rounds = MOST) {
  const rig = bodyOf(strokes);
  // 立って歩くと、かいた絵のままの向きで見える。ひも1本の子は、立てないので遠くまで
  const praise = rig.bodies.length || rig.hinges.length > 3 ? 'stand' : 'far';
  const c = createSchool(rig, ROAD, seed, null, praiseOf(praise));
  while (c.round < rounds) {
    if (!c.tryOne()) {
      yield null;
      continue;
    }
    // さいしょは、まん中くらいの子（たまたま歩けた子ではなく）
    const hero = c.round === 1 ? c.last[TRIES >> 1] : c.best;
    yield { round: c.round, genes: hero.genes, m: hero.m, up: hero.up };
  }
}

/** 1回のおでかけのあいだに、これだけ おうえんすると、つぎの回へ */
export const CHEERS = 7;
const ALONE = 2;
export function open() {
  return { run: 0, cheers: 0, inRun: 0, best: 0, over: false };
}
export function cheer(w) {
  if (w.over || w.run === RUNS - 1) return false;
  w.cheers = Math.min(MOST - 1, w.cheers + 1);
  w.inRun++;
  return true;
}
/** いま使う練習の回（1から）。done は、計算のすんだ回 */
export const roundOf = (w, done) => Math.max(1, Math.min(1 + w.cheers, done));
export const filled = (w) => w.inRun >= CHEERS;
/** 1回ぶんが終わった。m は、その回にすすんだ長さ */
export function endRun(w, m) {
  w.best = Math.max(w.best, m);
  w.last = m;
  w.inRun = 0;
  // おうえんがなくても、歩いたぶんだけ、すこしは覚える
  w.cheers = Math.min(MOST - 1, w.cheers + ALONE);
  if (w.run === RUNS - 1) w.over = true;
  else w.run++;
}
