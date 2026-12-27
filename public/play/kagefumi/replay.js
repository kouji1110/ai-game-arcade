/* いちばん遠くでふんだ瞬間の記録。画面のことは知らない（絵は rewatch.js） */
export const KEEP = 1.6; // ふむ前にのこす秒
export const AFTER = 0.6; // ふんだあとの秒
export const SLOW = 0.35;
export const HOLD = 1.8; // ふんだ所で止まる、見る人の秒
export const LEAST = 1; // これより近い影は、見せるほどではない（m）
export const metres = (m) => (m >= 9.95 ? String(Math.round(m)) : m.toFixed(1));

const frameOf = (g) => ({
  t: g.t,
  lights: g.lights, // tick ごとに新しく作られるので、そのまま持てる
  shade: g.shade,
  oni: g.all.indexOf(g.oni),
  all: g.all.map(({ x, y, vx, vy, step, count, hidden }) => ({ x, y, vx, vy, step, count, hidden })),
});

/** tick のたびに note する。あなたがそれまでより遠くの影をふんだら、前後を切りとる。 */
export function recorder() {
  let ring = [];
  let cut = null; // あとの秒を集めているところ
  let clip = null;
  let best = LEAST;
  let seen = 0;
  return {
    note(g) {
      const now = frameOf(g);
      ring.push(now);
      while (ring[0].t < g.t - KEEP - 1e-6) ring.shift();
      let fresh = false;
      for (; seen < g.log.length; seen++) {
        const e = g.log[seen];
        if (e.by !== 'you' || e.why !== 'step' || e.far <= best) continue;
        best = e.far;
        // ふんだ こまでは、鬼はまだ あなた
        const at = { ...now, oni: 0 };
        cut = { frames: [...ring.slice(0, -1), at], step: ring.length - 1, to: g.all.findIndex((p) => p.id === e.id), far: e.far };
        fresh = true;
      }
      if (!cut) return;
      if (!fresh) cut.frames.push(now);
      if (g.over || g.t >= cut.frames[cut.step].t + AFTER - 1e-6) [clip, cut] = [cut, null];
    },
    clip: () => clip,
  };
}

/** こま a から b へ k だけ進んだ広場（draw.js の paint にそのまま渡せる形）。 */
export function viewOf(g, a, b = a, k = 0) {
  const mix = (p, q) => p + (q - p) * k;
  const all = g.all.map((p, n) => {
    const s = a.all[n];
    const e = b.all[n];
    return { ...p, ...s, x: mix(s.x, e.x), y: mix(s.y, e.y), step: mix(s.step, e.step) };
  });
  return { day: g.day, t: mix(a.t, b.t), lights: a.lights, shade: a.shade, all, oni: all[a.oni] };
}

/** 見はじめて sec 秒のときに見せるもの。line は、ものさしの線がどこまで引けたか（0 は線なし）。 */
export function momentAt(clip, sec) {
  const { frames, step } = clip;
  const [from, mid, to] = [frames[0].t, frames[step].t, frames.at(-1).t];
  const before = (mid - from) / SLOW;
  const after = (to - mid) / SLOW;
  const still = (line, done = false) => ({ a: step, b: step, k: 0, line, done });
  const run = (t) => {
    let n = 0;
    while (n < frames.length - 2 && frames[n + 1].t <= t) n++;
    const b = Math.min(frames.length - 1, n + 1);
    const span = frames[b].t - frames[n].t;
    return { a: n, b, k: span > 0 ? Math.max(0, Math.min(1, (t - frames[n].t) / span)) : 0, line: 0, done: false };
  };
  if (sec < before) return run(from + sec * SLOW);
  if (sec < before + HOLD) return still(Math.min(1, 0.02 + (sec - before) / 0.6));
  if (sec < before + HOLD + after) return run(mid + (sec - before - HOLD) * SLOW);
  return still(1, true);
}
