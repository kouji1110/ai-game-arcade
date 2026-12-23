#!/usr/bin/env node
// Usage: node scripts/rakugaki-residents.mjs
// 「らくがきが、歩きだす」の先輩たちを、5つの道で練習させて public/play/rakugaki-aruku/genes.js に書く。
// 絵（residents.js）や計算（rig.js / sim.js / learn.js）を変えたら、もう一度走らせる。
import { existsSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const dir = new URL('../public/play/rakugaki-aruku/', import.meta.url);
const out = new URL('genes.js', dir);
if (!existsSync(out)) writeFileSync(out, 'export const GENES = {};\n');
const load = (file) => import(new URL(file, dir).href);
const { RESIDENTS } = await load('residents.js');

if (isMainThread) {
  const queue = RESIDENTS.map((r) => r.id);
  const genes = {};
  await Promise.all([0, 1, 2].map(async () => {
    while (queue.length) {
      const id = queue.shift();
      genes[id] = await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: id }).on('message', ok).on('error', no));
      console.log(id, Object.entries(genes[id]).map(([c, g]) => `${c} ${g.m.toFixed(1)}m`).join('  '));
    }
  }));
  const text = RESIDENTS.map(({ id }) => `  ${id}: {\n${Object.entries(genes[id]).map(([c, g]) => `    ${c}: [${g.genes.join(',')}],`).join('\n')}\n  },`).join('\n');
  writeFileSync(out, `/* scripts/rakugaki-residents.mjs が書く。手で直さない。 */\nexport const GENES = {\n${text}\n};\n`);
} else {
  const [{ buildRig }, { COURSES, geneLength, praiseOf, run }, { createSchool }] = await Promise.all(['rig.js', 'sim.js', 'learn.js'].map(load));
  const one = RESIDENTS.find((r) => r.id === workerData);
  const rig = buildRig(one.strokes);
  const result = {};
  for (const course of COURSES) {
    if (!one.rounds) {
      const still = [1, ...Array(geneLength(rig) - 1).fill(0)];
      result[course.id] = { genes: still, m: run(rig, still, course).m };
      continue;
    }
    const school = createSchool(rig, course, 11);
    while (school.round < one.rounds) school.tryOne();
    result[course.id] = school.best;
  }
  // はじめの画面で歩く子は、立って歩く
  if (one.id === 'inu') {
    const school = createSchool(rig, COURSES[0], 11, null, praiseOf('stand'));
    while (school.round < 30) school.tryOne();
    result.poster = school.best;
  }
  parentPort.postMessage(result);
}
