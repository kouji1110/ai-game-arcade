/**
 * 「ダイヤ」の20の朝をえらぶ: node scripts/daiya-asa.mjs（30秒ほど）→ public/play/daiya/mornings.js
 * 形（駅と電車の数）ごとに問題をたくさん作り、次を満たすものだけを残す。
 *  - でたらめに待たせて着ける割合（luck）が、その朝の幅の中にある
 *  - 5日目からは、「短く待つほうを待たせる」「先に来たほうを通す」「先に着くほうを通す」のどれだけでも、間にあわない
 *  - 6日目は、うしろから来た電車が、貨物を駅で追いぬく
 *  - 赤と青は、かならず駅ですれちがう（将棋を1手ずつさすため）
 */
import { writeFileSync } from 'node:fs';
await import('../public/play/daiya/rail.js');
const R = globalThis.DaiyaRail;

const PLAN = [
  { S: 3, L: 2, room: 6, luck: [0.3, 1] },
  { S: 4, L: 2, luck: [0.3, 0.55], some: true },
  { S: 4, L: 3, room: 1, luck: [0.15, 0.4], some: true },
  { S: 4, L: 3, luck: [0.15, 0.3], some: true },
  { S: 4, L: 3, one: 1, luck: [0.08, 0.3], none: true },
  { S: 5, L: 3, slow: 1, pass: true, luck: [0.06, 0.3], none: true },
  { S: 5, L: 4, room: 2, luck: [0.1, 0.25], none: true },
  { S: 5, L: 4, luck: [0.05, 0.12], none: true },
  { S: 5, L: 4, slow: 1, luck: [0.04, 0.1], none: true },
  { S: 5, L: 4, one: 1, luck: [0.02, 0.08], none: true },
  { S: 5, L: 4, one: 1, by: 1, luck: [0.01, 0.06], none: true },
  { S: 5, L: 5, room: 1, luck: [0.02, 0.07], none: true },
  { S: 5, L: 5, one: 1, slow: 1, luck: [0.01, 0.05], none: true },
  { S: 6, L: 4, one: 2, luck: [0.005, 0.04], none: true },
  { S: 6, L: 5, one: 1, luck: [0.002, 0.03], none: true },
  { S: 6, L: 5, one: 1, by: 1, luck: [0.001, 0.02], none: true },
  // 17日目から: おそい貨物、しめきりが2本、待てない駅が2つ、その両方
  { S: 6, L: 5, slow: 1, luck: [0.001, 0.02], none: true },
  { S: 6, L: 5, by: 2, luck: [0.0005, 0.02], none: true },
  { S: 6, L: 5, one: 2, luck: [0.0005, 0.02], none: true },
  { S: 6, L: 5, one: 2, slow: 1, luck: [0.0005, 0.012], none: true },
];

export const passAt = (p, tt) => {
  for (let i = 0; i < tt[0].st.length; i++) {
    const s = tt[0].st[i];
    const j = tt[1].st.indexOf(s);
    if (!p.two[s] || j < 0 || i >= tt[0].dep.length || j >= tt[1].dep.length || !i || !j) continue;
    if (tt[0].arr[i] <= tt[1].dep[j] && tt[1].arr[j] <= tt[0].dep[i]) return s;
  }
  return -1;
};

const out = [];
PLAN.forEach((shape, d) => {
  const rnd = R.mulberry32(20261 + d * 101);
  const t0 = Date.now();
  let tries = 0;
  for (;;) {
    if (Date.now() - t0 > 60000) throw new Error('day ' + (d + 1) + ': nothing found');
    tries++;
    const p = R.draft(rnd, shape);
    if (!p) continue;
    if (p.end < 20 && shape.S > 3) continue;
    // 早くできる順に、ふるいにかける
    const good = Object.values(R.HABITS).filter((h) => R.habit(p, h) < R.FAR).length;
    if (shape.none && good) continue;
    if (shape.some && good === 3) continue;
    const w = R.solve(p, null, 6000);
    // おそい貨物を、駅で追いぬかないと着けない朝
    if (shape.pass && !w) continue;
    if (shape.pass && !p.trains.some((a, i) => p.trains.some((b, j) => i !== j && a.from === b.from && a.start < b.start && R.timetable(p, w)[i].done > R.timetable(p, w)[j].done && !b.slow))) continue;
    if (!w || passAt(p, R.timetable(p, w)) < 0) continue;
    if (!R.troubles(p, R.timetable(p, R.plain(p))).some((b) => b.kind === 'x')) continue;
    const luck = R.luck(p, R.mulberry32(5), d > 15 ? 4000 : 600);
    if (luck < shape.luck[0] || luck > shape.luck[1]) continue;
    p.trains.forEach((t) => {
      if (!t.slow) delete t.slow;
    });
    out.push({ ...p, two: p.two.map(Number) });
    console.log('day', d + 1, 'tries', tries, 'luck', luck.toFixed(3), 'habits', good, 'end', p.end, (Date.now() - t0) + 'ms');
    break;
  }
});
writeFileSync(
  new URL('../public/play/daiya/mornings.js', import.meta.url),
  '// scripts/daiya-asa.mjs が書いたもの。手で直さない。\n(function (root) {\n  root.DaiyaMornings = [\n' + out.map((p) => '    ' + JSON.stringify(p) + ',\n').join('') + "  ];\n})(typeof window !== 'undefined' ? window : globalThis);\n",
);
