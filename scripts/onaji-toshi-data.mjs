#!/usr/bin/env node
// 「同じ年の4人」の材料づくり: src/content/lives/*.md の人物と各年の文を、
// public/play/onaji-toshi/data.js（window.ONAJI_TOSHI_DATA）にまとめる。
// 人物をふやしたら `npm run onaji-data` を実行する（tests/onaji-toshi.test.ts が古さを見はる）。
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const livesDir = join(root, 'src/content/lives');
const outFile = join(root, 'public/play/onaji-toshi/data.js');
const scheduleFile = join(root, 'public/play/onaji-toshi/schedule.js');

/** 表を作る前（12/18 の朝まで）に出ていた問題。表の最初の行にする。 */
export const FIRST_DAY = { day: '2026-12-18', year: 1968, slugs: ['mitsuhashi-yoko', 'iwanaga-teruyo', 'hanna-kowalska', 'lucia-berti'] };

/** schedule.js の中の表を読む（なければ最初の行だけ）。 */
export function readSchedule(text) {
  if (!text) return [FIRST_DAY];
  return JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
}

export function renderSchedule(list) {
  const rows = list.map((e) => '  ' + JSON.stringify(e)).join(',\n');
  return `// 自動で作られるファイル。直接は書きかえない: npm run onaji-data\n// 「同じ年の4人」の日わりの表。過ぎた日と今日の行は、あとから変えない。\nwindow.ONAJI_TOSHI_SCHEDULE = [\n${rows}\n];\n`;
}

/** 日本の今日（YYYY-MM-DD）。 */
const jstToday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

/** src/lib/lives.ts の lifeHue と同じ。 */
const lifeHue = (index) => Math.round((index * 137.508 + 18) % 360);

export function buildData(dir = livesDir) {
  const raw = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const text = readFileSync(join(dir, f), 'utf-8');
      const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
      if (!m) throw new Error(`${f}: front matter がありません`);
      return { slug: f.replace(/\.md$/, ''), fm: parse(m[1]) };
    })
    .filter((p) => !p.fm.draft);
  // 色は、加わった順（publishedAt、同じなら id）で決まる。サイトの lifeHues と同じ。
  const order = raw.toSorted((a, b) => String(a.fm.publishedAt).localeCompare(String(b.fm.publishedAt)) || a.slug.localeCompare(b.slug));
  const hue = new Map(order.map((p, i) => [p.slug, lifeHue(i)]));
  const people = raw
    .toSorted((a, b) => a.fm.born - b.fm.born || a.slug.localeCompare(b.slug))
    .map(({ slug, fm }) => ({
      slug,
      name: fm.name,
      short: fm.short,
      born: fm.born,
      bornPlace: fm.bornPlace,
      country: fm.country,
      hue: hue.get(slug),
      years: (fm.years ?? []).map((y) => ({ age: y.age, events: y.events })),
    }));
  return { people };
}

export function render(data = buildData()) {
  return `// 自動で作られるファイル。直接は書きかえない: npm run onaji-data\nwindow.ONAJI_TOSHI_DATA = ${JSON.stringify(data)};\n`;
}

export { outFile };

// 「何歳のときの話？」（public/play/nansai-no-toki/）も同じ材料を使う。
export const nansaiFile = join(root, 'public/play/nansai-no-toki/data.js');
export const nansaiScheduleFile = join(root, 'public/play/nansai-no-toki/schedule.js');
export function renderNansai(data = buildData()) {
  return `// 自動で作られるファイル。直接は書きかえない: npm run onaji-data\nwindow.NANSAI_DATA = ${JSON.stringify(data)};\n`;
}
export function renderNansaiSchedule(list) {
  const rows = list.map((e) => '  ' + JSON.stringify(e)).join(',\n');
  return `// 自動で作られるファイル。直接は書きかえない: npm run onaji-data\n// 「何歳のときの話？」の日わりの表。過ぎた日と今日の行は、あとから変えない。\nwindow.NANSAI_SCHEDULE = [\n${rows}\n];\n`;
}
export function readNansaiSchedule(text) {
  if (!text) return [];
  return JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const data = buildData();
  writeFileSync(outFile, render(data));
  console.log(`wrote ${outFile}`);
  const { extendSchedule } = await import('../public/play/onaji-toshi/logic.js');
  const old = readSchedule(existsSync(scheduleFile) ? readFileSync(scheduleFile, 'utf-8') : '');
  const next = extendSchedule(old, data, jstToday());
  writeFileSync(scheduleFile, renderSchedule(next));
  console.log(`wrote ${scheduleFile} (${next[0].day} - ${next[next.length - 1].day})`);

  writeFileSync(nansaiFile, renderNansai(data));
  const nansai = await import('../public/play/nansai-no-toki/logic.js');
  const oldN = readNansaiSchedule(existsSync(nansaiScheduleFile) ? readFileSync(nansaiScheduleFile, 'utf-8') : '');
  const nextN = nansai.extendSchedule(oldN, data, jstToday());
  writeFileSync(nansaiScheduleFile, renderNansaiSchedule(nextN));
  console.log(`wrote ${nansaiFile} and schedule (${nextN[0].day} - ${nextN[nextN.length - 1].day})`);
}
