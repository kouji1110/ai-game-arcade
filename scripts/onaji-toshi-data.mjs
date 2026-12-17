#!/usr/bin/env node
// 「同じ年の4人」の材料づくり: src/content/lives/*.md の人物と各年の文を、
// public/play/onaji-toshi/data.js（window.ONAJI_TOSHI_DATA）にまとめる。
// 人物をふやしたら `npm run onaji-data` を実行する（tests/onaji-toshi.test.ts が古さを見はる）。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const livesDir = join(root, 'src/content/lives');
const outFile = join(root, 'public/play/onaji-toshi/data.js');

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

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(outFile, render());
  console.log(`wrote ${outFile}`);
}
