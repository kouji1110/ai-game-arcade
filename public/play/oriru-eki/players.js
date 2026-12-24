/* 計算の上で遊ぶ人たち（scripts/oriru-sim.mjs とテストが使う。ゲームは読まない） */
import { LEG, SEATS, TELL, THINGS, begin, go, mulberry, points, step, taken, telling } from './logic.js';

export function play(week, who, seed) {
  const r = mulberry(seed);
  const known = {};
  const days = week.days.map((plan, d) => {
    const s = begin(plan);
    let acted = 0;
    let time = 0;
    s.peek = who === 'peek' && d < 1; // はじめの日は、うす目で見て覚える
    while (!s.over) {
      const dt = 0.05;
      time += dt;
      if (who === 'random' && time - acted > 3) {
        acted = time;
        go(s, Math.floor(r() * SEATS));
      }
      if (who === 'peek' || who === 'signs' || who === 'memory' || who === 'things' || (who === 'both' || who === 'peek')) think(s, time);
      step(s, dt);
    }
    for (const x of s.seen) if (!x.has || x.id === 'ichiba') known[x.id] = x.at;
    return points(s);
  });
  return { days, total: days.reduce((a, b) => a + b, 0) };

  function think(s) {
    if (s.phase === 'halt') {
      // 空いた席が見えたら、行く（人の手で 0.6 秒）
      if (s.t > 1.6) {
        const i = s.seats.findIndex((p, k) => !p && !taken(s, k));
        if (i >= 0) go(s, i);
      }
      return;
    }
    const guess = (p) => {
      if (!p) return 9;
      if ((who === 'both' || who === 'peek') && p.has && THINGS[p.has]) return THINGS[p.has];
      if (who === 'things') return p.has && THINGS[p.has] ? THINGS[p.has] : 9;
      if ((who === 'memory' || (who === 'both' || who === 'peek')) && known[p.id]) return known[p.id];
      return 9;
    };
    // したくは、0.9 秒たって気づく。動くのは、ほかにもっと早い人を知らないときだけ
    const late = (p) => telling(s, p) && LEG - s.t < TELL[p.way] - 0.9;
    if (telling(s, s.seats[s.me.to]) === 2) return;
    if (who !== 'things') {
      const i = s.seats.findIndex((p, k) => p && late(p) && !taken(s, k) && !(guess(p) < 9 && guess(p) !== s.leg));
      if (i >= 0) return void go(s, i);
    }
    if (who === 'signs' || s.t < 1.5) return;
    let best = s.me.to;
    let at = guess(s.seats[best]);
    s.seats.forEach((p, k) => {
      if (guess(p) < at && guess(p) >= s.leg && !taken(s, k)) [best, at] = [k, guess(p)];
    });
    if (best !== s.me.to) go(s, best);
  }
}
