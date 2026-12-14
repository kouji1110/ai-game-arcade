// いくつもの一生: who to write next, and what does not add up. Run with `npm run lives`.
// Reads src/content/lives/ (public) and docs/lives/ (private notes, never deployed).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { frontMatter, memoAges, parseCrossings, plan } from '../src/lib/lives-plan.ts';

const PUB = 'src/content/lives';
const NOTES = 'docs/lives';
const thisYear = Number(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' }).slice(0, 4));
const fmt = (d) => (d ? d.toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' }) : '―');

const lives = [];
const problems = [];
for (const file of readdirSync(PUB).filter((f) => f.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, '');
  const pub = frontMatter(readFileSync(`${PUB}/${file}`, 'utf8'));
  if (pub.draft === true) continue;
  const notePath = `${NOTES}/${slug}.md`;
  if (!existsSync(notePath)) {
    problems.push(`${slug}: 非公開メモ ${notePath} がない`);
    continue;
  }
  const noteText = readFileSync(notePath, 'utf8');
  const note = frontMatter(noteText);
  const dir = `${PUB}/${slug}`;
  const chapters = existsSync(dir)
    ? readdirSync(dir).map((f) => frontMatter(readFileSync(`${dir}/${f}`, 'utf8'))).filter((c) => c.draft !== true)
    : [];
  const ages = chapters.map((c) => Number(c.age));
  const memo = memoAges(noteText);
  for (const age of ages) if (!memo.includes(age)) problems.push(`${slug}: ${age}歳の覚え書きがない`);
  const dates = chapters.map((c) => new Date(String(c.publishedAt))).filter((d) => !Number.isNaN(d.getTime()));
  lives.push({
    slug,
    short: String(pub.short),
    born: Number(pub.born),
    diesAt: Number(note.diesAt),
    upTo: ages.length ? Math.max(...ages) : -1,
    lastAt: dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : undefined,
    ended: pub.ended === true,
  });
}

const crossings = existsSync(`${NOTES}/crossings.md`) ? parseCrossings(readFileSync(`${NOTES}/crossings.md`, 'utf8')) : [];
const p = plan(lives, crossings, thisYear);

console.log(`いくつもの一生 — ${lives.length}人（書いている${p.queue.length}・完結${p.finished.length}）、${thisYear}年\n`);
console.log('書く順（いちばん長く書いていない人から）');
for (const [i, r] of p.queue.entries()) {
  const future = r.nextYear > thisYear ? '・未来' : '';
  console.log(
    `${String(i + 1).padStart(2)}. ${r.short.padEnd(8, '　')} ${r.slug.padEnd(20)} ${r.upTo}歳まで（最後 ${fmt(r.lastAt)}）→ 次 ${r.nextAge}歳・${r.nextYear}年${future}　残り${r.left}章`,
  );
}
if (p.finished.length) console.log(`\n完結: ${p.finished.map((r) => `${r.short}（${r.diesAt}歳）`).join('、')}`);
if (p.due.length) {
  console.log('\n時期が来たつながり');
  for (const c of p.due) console.log(`- ${c.year}年 ${c.a} × ${c.b}: ${c.where}（${c.status}）`);
}
const all = [...problems, ...p.warnings];
if (all.length) {
  console.log('\n気をつけること');
  for (const w of all) console.log(`- ${w}`);
}
