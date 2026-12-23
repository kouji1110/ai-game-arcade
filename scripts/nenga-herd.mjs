#!/usr/bin/env node
// Usage: node scripts/nenga-herd.mjs   (about 40 seconds)
// The four sheep of 「歩いてとどく年賀状」 really learn to walk here: 60 rounds each, praised for walking upright.
// Writes public/play/rakugaki-aruku/nenga-herd.js. Run it again after changing the sums (rig.js, sim.js, learn.js) or a sheep.
import { writeFileSync } from 'node:fs';
import { createSchool } from '../public/play/rakugaki-aruku/learn.js';
import { slim } from '../public/play/rakugaki-aruku/nenga-code.js';
import { paceOf } from '../public/play/rakugaki-aruku/nenga-walk.js';
import { buildRig } from '../public/play/rakugaki-aruku/rig.js';
import { courseOf, praiseOf } from '../public/play/rakugaki-aruku/sim.js';

const wool = (x, y, rx, ry, n, bump = 0.09) => ({
  c: 10,
  pts: Array.from({ length: n * 5 + 1 }, (_, i) => {
    const a = (i / (n * 5)) * Math.PI * 2;
    const k = 1 + bump * Math.abs(Math.sin((a * n) / 2));
    return [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a)];
  }),
});
const ring = (c, x, y, rx, ry) => ({ c, pts: Array.from({ length: 25 }, (_, i) => [x + rx * Math.cos((i / 24) * Math.PI * 2), y + ry * Math.sin((i / 24) * Math.PI * 2)]) });
const line = (c, w, ...pts) => ({ c, w, pts });
const leg = (...pts) => line(0, 1.7, ...pts);

const SHEEP = [
  { id: 'naga', name: 'ながい', seed: 6, strokes: [wool(180, 158, 122, 28, 15, 0.12), ring(0, 318, 120, 20, 26), leg([74, 178], [66, 256]), leg([110, 184], [114, 256]), leg([180, 186], [178, 256]), leg([250, 184], [246, 256]), leg([288, 176], [296, 256])] },
  { id: 'moko', name: 'もこ', seed: 1, strokes: [wool(168, 146, 80, 50, 11), ring(0, 272, 104, 25, 31), leg([112, 176], [106, 256]), leg([140, 186], [144, 256]), leg([202, 186], [198, 256]), leg([232, 172], [238, 256]), line(0, 1, [254, 84], [232, 70])] },
  { id: 'noppo', name: 'のっぽ', seed: 6, strokes: [wool(150, 150, 58, 40, 9), wool(232, 62, 30, 26, 7, 0.12), line(10, 2.6, [192, 140], [214, 112], [226, 84]), leg([112, 176], [104, 256]), leg([186, 176], [194, 256]), line(0, 1, [250, 46], [272, 36])] },
  { id: 'maru', name: 'まる', seed: 4, strokes: [wool(180, 136, 78, 72, 12, 0.08), leg([154, 196], [146, 256]), leg([206, 196], [214, 256]), leg([106, 130], [74, 112]), leg([254, 130], [286, 112])] },
];

const out = SHEEP.map(({ id, name, seed, strokes }) => {
  const body = slim(strokes);
  const rig = buildRig(body);
  const school = createSchool(rig, courseOf('hiroba'), seed, null, praiseOf('stand'));
  while (school.round < 60) school.tryOne();
  const pace = paceOf(rig, school.best.genes);
  console.log(name, `1分で ${pace}m`, `頭の高さ ${school.best.up.toFixed(2)}`);
  return `  { id: '${id}', name: '${name}', pace: ${pace}, genes: [${school.best.genes.join(', ')}], strokes: [\n${body.map((s) => `    { c: ${s.c}, w: ${s.w}, pts: ${JSON.stringify(s.pts)} },`).join('\n')}\n  ] },`;
});
writeFileSync(new URL('../public/play/rakugaki-aruku/nenga-herd.js', import.meta.url), `/* 見本の羊。歩きかたは、本当に60回練習して覚えたもの（scripts/nenga-herd.mjs が書く。手で直さない）。 */\nexport const HERD = [\n${out.join('\n')}\n];\n`);
