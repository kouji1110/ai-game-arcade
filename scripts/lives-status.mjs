// いくつもの一生: who to write next, and what does not add up. Run with `npm run lives`.
// Reads src/content/lives/ (public) and docs/lives/ (private notes, never deployed).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { afterDeath, birthMonth, frontMatter, parseCrossings, plan, yearAges, yearSuspects, closers } from '../src/lib/lives-plan.ts';

const PUB = 'src/content/lives';
const NOTES = 'docs/lives';
const thisYear = Number(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' }).slice(0, 4));
const fmt = (d) => (d ? d.toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' }) : '―');

const lives = [];
const byCountry = new Map();
const byDecade = new Map();
const problems = [];
const gone = [];
const ends = [];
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
  const pubText = readFileSync(`${PUB}/${file}`, 'utf8');
  const ages = yearAges(pubText);
  const dead = afterDeath(pubText);
  if (dead.deaths.length) gone.push(`${pub.short}: ${dead.deaths.map((d) => `${d.who}（${d.age}歳の年）`).join('、')}`);
  for (const s of dead.suspects)
    problems.push(`${pub.short}: ${s.who}は${s.diedAt}歳の年に亡くなったのに、${s.age}歳の行に出てくる（思い出の行なら気にしない）「${s.line.slice(0, 40)}」`);
  for (const s of yearSuspects(pubText, String(pub.country), birthMonth(noteText))) problems.push(`${pub.short}: ${s}`);
  if (pub.ended !== true) ends.push(`- ${pub.short}（${pub.country}）: ${closers(pubText, 4).join(' ／ ')}`);
  const updated = new Date(String(pub.updatedAt));
  byCountry.set(String(pub.country), (byCountry.get(String(pub.country)) ?? 0) + 1);
  const d = Math.floor(Number(pub.born) / 10) * 10;
  byDecade.set(d, (byDecade.get(d) ?? 0) + 1);
  lives.push({
    slug,
    short: String(pub.short),
    born: Number(pub.born),
    diesAt: Number(note.diesAt),
    upTo: ages.length ? Math.max(...ages) : -1,
    lastAt: Number.isNaN(updated.getTime()) ? undefined : updated,
    ended: pub.ended === true,
  });
}

const crossings = existsSync(`${NOTES}/crossings.md`) ? parseCrossings(readFileSync(`${NOTES}/crossings.md`, 'utf8')) : [];
const p = plan(lives, crossings, thisYear);

console.log(`いくつもの一生 — ${lives.length}人（書いている${p.queue.length}・完結${p.finished.length}）、${thisYear}年\n`);
console.log(`国: ${[...byCountry].map(([k, v]) => `${k}${v}`).join('・')}`);
console.log(`生まれた年代: ${[...byDecade].toSorted((a, b) => a[0] - b[0]).map(([k, v]) => `${k}年代${v}`).join('・')}\n`);
console.log('書く順（いちばん長く書いていない人から）');
for (const [i, r] of p.queue.entries()) {
  const future = r.nextYear > thisYear ? '・未来' : '';
  console.log(
    `${String(i + 1).padStart(2)}. ${r.short.padEnd(8, '　')} ${r.slug.padEnd(20)} ${r.upTo}歳まで（最後 ${fmt(r.lastAt)}）→ 次 ${r.nextAge}歳・${r.nextYear}年${future}　残り${r.left}年`,
  );
}
if (p.finished.length) console.log(`\n完結: ${p.finished.map((r) => `${r.short}（${r.diesAt}歳）`).join('、')}`);
if (p.due.length) {
  console.log('\n時期が来たつながり');
  for (const c of p.due) console.log(`- ${c.year}年 ${c.a} × ${c.b}: ${c.where}（${c.status}）`);
}
if (gone.length) {
  console.log('\n本文で亡くなった人（このあとの年に生きて出さない）');
  for (const g of gone) console.log(`- ${g}`);
}
console.log('\nさいごの4年の、終わり方（レビュー: 「どの年も、小さい物か、気のきいた一言で締める」。つづきは、ちがう終わり方で。docs/lives/README.md の「年の終わり方」）');
for (const e of ends) console.log(e);
const all = [...problems, ...p.warnings];
if (all.length) {
  console.log('\n気をつけること');
  for (const w of all) console.log(`- ${w}`);
}
