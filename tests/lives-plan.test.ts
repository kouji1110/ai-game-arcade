import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { placesIn } from '../src/lib/lives';
import { describe, expect, it } from 'vitest';
import { afterDeath, birthMonth, closers, frontMatter, parseCrossings, plan, yearAges, yearMentions, yearSuspects, type LifeState } from '../src/lib/lives-plan';

const life = (slug: string, extra: Partial<LifeState> = {}): LifeState => ({
  slug,
  short: slug,
  born: 2000,
  diesAt: 80,
  upTo: 2,
  lastAt: new Date('2026-12-14'),
  ended: false,
  ...extra,
});

describe('notes', () => {
  it('reads front matter and the ages in the memo', () => {
    expect(frontMatter('---\nborn: 1934\ndiesAt: 85\nended: true\nshort: "ルシア"\n---\nbody')).toEqual({
      born: 1934,
      diesAt: 85,
      ended: true,
      short: 'ルシア',
    });
    expect(frontMatter('no front matter')).toEqual({});
    const person = '---\nborn: 1934\nyears:\n  - age: 0\n    events:\n      - "a {{x}}"\n  - age: 3\n    events:\n      - "b {{y}} {{z}}"\n---\n';
    expect(yearAges(person)).toEqual([0, 3]);
    expect(yearMentions(person)).toEqual([
      { age: 0, slug: 'x' },
      { age: 3, slug: 'y' },
      { age: 3, slug: 'z' },
    ]);
    expect(yearAges('なし')).toEqual([]);
    expect(yearMentions('なし')).toEqual([]);
  });

  it('parses the crossings table', () => {
    const md = '| 人1 | 人2 | 年 | どこで | 状態 |\n|---|---|---|---|---|\n| a | b | 2026 | 教室 | 予定 |\n';
    expect(parseCrossings(md)).toEqual([{ a: 'a', b: 'b', year: 2026, where: '教室', status: '予定' }]);
  });
});

describe('plan', () => {
  it('puts the life written longest ago first and leaves finished ones out of the queue', () => {
    const p = plan(
      [
        life('new', { lastAt: new Date('2026-12-15') }),
        life('old', { lastAt: new Date('2026-12-10') }),
        life('done', { upTo: 80, ended: true }),
      ],
      [],
      2026,
    );
    expect(p.queue.map((r) => r.slug)).toEqual(['old', 'new']);
    expect(p.finished.map((r) => r.slug)).toEqual(['done']);
    expect(p.queue[0]).toMatchObject({ nextAge: 3, nextYear: 2003, left: 78 });
    expect(p.warnings).toEqual([]);
  });

  it('warns about lives that do not add up and points at due crossings', () => {
    const p = plan(
      [
        life('over', { upTo: 81 }),
        life('last', { upTo: 79 }),
        life('unmarked', { upTo: 80 }),
        life('badend', { upTo: 50, ended: true }),
        life('future', { born: 2024, upTo: 2 }),
      ],
      [
        { a: 'future', b: 'last', year: 2027, where: 'x', status: '予定' },
        { a: 'future', b: 'ghost', year: 2030, where: 'y', status: '案' },
        { a: 'future', b: 'last', year: 2027, where: 'z', status: '書いた' },
      ],
      2026,
    );
    expect(p.warnings).toHaveLength(6);
    expect(p.warnings.join('\n')).toMatch(/亡くなるはず.*\n.*最後の章[\s\S]*ended: true[\s\S]*完結[\s\S]*未来[\s\S]*ghost/);
    expect(p.due.map((c) => c.where)).toEqual(['x']);
  });
});

describe('afterDeath', () => {
  const life = (...years: [number, string][]) =>
    `---\nname: x\nyears:\n${years.map(([a, l]) => `  - age: ${a}\n    events:\n      - "${l}"`).join('\n')}\n---\n`;

  it('finds who dies and a later line where they act alive', () => {
    const r = afterDeath(
      life([10, '祖母キヨが亡くなる。缶をもらう。'], [12, '冬、父の甚八が病院で亡くなる。'], [23, '祖母キヨの目が悪くなる。'], [30, 'キヨの言っていた歌を思い出す。']),
    );
    expect(r.deaths).toEqual([
      { who: 'キヨ', age: 10 },
      { who: '甚八', age: 12 },
    ]);
    expect(r.suspects.map((s) => [s.who, s.age])).toEqual([['キヨ', 23]]);
  });

  it('skips family words alone and lines before the death', () => {
    const r = afterDeath(life([5, '祖母と市場へ行く。'], [21, '1月、祖母が亡くなる。'], [30, '祖母の畑を測る。']));
    expect(r).toEqual({ deaths: [], suspects: [] });
    expect(afterDeath('no front matter')).toEqual({ deaths: [], suspects: [] });
  });
});

describe('yearSuspects', () => {
  const life = (...years: [number, ...string[]][]) =>
    `---\nname: x\nyears:\n${years.map(([a, ...ls]) => `  - age: ${a}\n    events:\n${ls.map((l) => `      - "${l}"`).join('\n')}`).join('\n')}\n---\n`;

  it('knows the Japanese school year for the birth month', () => {
    const june = life([7, '小学校に入る。'], [12, '中学に入る。'], [16, '4月、高校に入る。'], [20, '成人式に、振袖を着る。']);
    expect(yearSuspects(june, '日本', 6).map((s) => s.split(':')[0])).toEqual(['12歳', '20歳']);
    const march = life([6, '島の小学校に入る。'], [12, '島の中学校に入る。'], [15, '春、高校に入る。']);
    expect(yearSuspects(march, '日本', 3)).toEqual([]);
  });

  it('leaves other countries and other people alone', () => {
    expect(yearSuspects(life([11, '中学に入る。']), 'メキシコ', 2)).toEqual([]);
    expect(yearSuspects(life([33, '4月、晴美が小学校に入る。'], [9, '兄が中学に入る。']), '日本', 3)).toEqual([]);
  });

  it('finds months that run backwards inside a year', () => {
    expect(yearSuspects(life([5, '10月、雨。', '雪。', '3月、晴れ。'], [6, '1月、雪。']), 'ポーランド')).toEqual(['5歳: 10月の行のあとに3月の行「3月、晴れ。」']);
  });

  it('reads the birth month from a note', () => {
    expect(birthMonth('- 生まれ: 1968年6月3日、北九州。')).toBe(6);
    expect(birthMonth('- 家族: 父')).toBeUndefined();
  });
});

describe('the real notes', () => {
  const pub = 'src/content/lives';
  const people = readdirSync(pub)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''));
  const read = (slug: string) => readFileSync(`${pub}/${slug}.md`, 'utf8');
  const note = (slug: string) => frontMatter(readFileSync(`docs/lives/${slug}.md`, 'utf8'));

  it('agree with the public files: birth year, death age, finished mark', () => {
    for (const slug of people) {
      const p = frontMatter(read(slug));
      const n = note(slug);
      expect(n.born, slug).toBe(p.born);
      expect(typeof n.diesAt, `${slug} diesAt`).toBe('number');
      const ages = yearAges(read(slug));
      expect(new Set(ages).size, `${slug} repeats a year`).toBe(ages.length);
      expect(Math.max(-1, ...ages), `${slug} written past diesAt`).toBeLessThanOrEqual(Number(n.diesAt));
      expect(p.ended === true, `${slug} ended`).toBe(ages.includes(Number(n.diesAt)));
    }
  });

  it('keep school years, 成人式 and months in the right order', () => {
    for (const slug of people) {
      const month = birthMonth(readFileSync(`docs/lives/${slug}.md`, 'utf8'));
      expect(month, `${slug} birth month`).toBeDefined();
      expect(yearSuspects(read(slug), String(frontMatter(read(slug)).country), month), slug).toEqual([]);
    }
  });

  it('never bring back someone who died earlier in the same life', () => {
    for (const slug of people) expect(afterDeath(read(slug)).suspects, slug).toEqual([]);
  });

  it('give every longer scene a year with its short lines', () => {
    for (const slug of people) {
      if (!existsSync(`${pub}/${slug}`)) continue;
      const ages = yearAges(read(slug));
      for (const file of readdirSync(`${pub}/${slug}`)) {
        const age = Number(frontMatter(readFileSync(`${pub}/${slug}/${file}`, 'utf8')).age);
        expect(file).toBe(`${String(age).padStart(2, '0')}.md`);
        expect(ages, `${slug}/${file}`).toContain(age);
      }
    }
  });

  it('mention only people who are alive that year', () => {
    for (const slug of people) {
      const born = Number(frontMatter(read(slug)).born);
      for (const m of yearMentions(read(slug))) {
        expect(people, `${slug} mentions ${m.slug}`).toContain(m.slug);
        const other = note(m.slug);
        const age = born + m.age - Number(other.born);
        expect(age, `${slug} ${m.age}歳 → ${m.slug}`).toBeGreaterThanOrEqual(0);
        expect(age, `${slug} ${m.age}歳 → ${m.slug}`).toBeLessThanOrEqual(Number(other.diesAt));
      }
    }
  });

  it('link only to published gallery works, at a seed they can draw', () => {
    for (const slug of people) {
      for (const place of placesIn(read(slug))) {
        const json = `public/art/${place.art}/work.json`;
        expect(existsSync(json), `${slug} → ${place.art}`).toBe(true);
        expect(JSON.parse(readFileSync(json, 'utf8')).draft, `${place.art} is a draft`).not.toBe(true);
        expect(place.seed, `${slug} → ${place.art}/${place.seed}`).toBeGreaterThanOrEqual(1);
        expect(place.seed).toBeLessThanOrEqual(9999);
      }
    }
  });

  it('name only real people in crossings.md', () => {
    for (const c of parseCrossings(readFileSync('docs/lives/crossings.md', 'utf8'))) {
      expect(people).toContain(c.a);
      expect(people).toContain(c.b);
      expect(['予定', '案', '書いた']).toContain(c.status);
    }
  });
});

describe('closers', () => {
  it('gives the last sentence of the newest years', () => {
    const text = '---\nyears:\n  - age: 1\n    events:\n      - "一。"\n  - age: 2\n    events:\n      - "川へ行く。魚がいた。"\n  - age: 3\n    events:\n      - "母が言う。"\n      - "帰る。「いやだ」"\n---';
    expect(closers(text, 2)).toEqual(['2歳「魚がいた。」', '3歳「「いやだ」」']);
  });
});
