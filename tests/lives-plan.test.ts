import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { frontMatter, memoAges, parseCrossings, plan, type LifeState } from '../src/lib/lives-plan';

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
    expect(memoAges('- 9歳: 上の行は数えない\n## 章ごとの覚え書き\n\n- 0歳（1934）: a\n- 1歳: b\n')).toEqual([0, 1]);
    expect(memoAges('なし')).toEqual([]);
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

describe('the real notes', () => {
  const pub = 'src/content/lives';
  const people = readdirSync(pub)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''));
  const chapterOf = (slug: string): ({ file: string } & Record<string, unknown>)[] =>
    existsSync(`${pub}/${slug}`)
      ? readdirSync(`${pub}/${slug}`).map((f) => ({ file: f, ...frontMatter(readFileSync(`${pub}/${slug}/${f}`, 'utf8')) }))
      : [];

  it('agree with the public files: birth year, death age, memo for every chapter', () => {
    for (const slug of people) {
      const p = frontMatter(readFileSync(`${pub}/${slug}.md`, 'utf8'));
      const noteText = readFileSync(`docs/lives/${slug}.md`, 'utf8');
      const note = frontMatter(noteText);
      expect(note.born, slug).toBe(p.born);
      expect(typeof note.diesAt, `${slug} diesAt`).toBe('number');
      const ages = chapterOf(slug).map((c) => Number(c.age));
      expect(Math.max(-1, ...ages), `${slug} written past diesAt`).toBeLessThanOrEqual(Number(note.diesAt));
      expect(p.ended === true, `${slug} ended`).toBe(ages.includes(Number(note.diesAt)));
      const memo = memoAges(noteText);
      for (const age of ages) expect(memo, `${slug} memo for ${age}歳`).toContain(age);
    }
  });

  it('write each crossing on both sides, in the same year', () => {
    const born = new Map(people.map((s) => [s, Number(frontMatter(readFileSync(`${pub}/${s}.md`, 'utf8')).born)]));
    const text = (slug: string, age: number) =>
      existsSync(`${pub}/${slug}/${String(age).padStart(2, '0')}.md`)
        ? readFileSync(`${pub}/${slug}/${String(age).padStart(2, '0')}.md`, 'utf8')
        : '';
    for (const slug of people) {
      for (const c of chapterOf(slug)) {
        const body = readFileSync(`${pub}/${slug}/${c.file}`, 'utf8');
        for (const m of body.matchAll(/- person: ([a-z0-9-]+)\s+age: (\d+)/g)) {
          const [, other, age] = m;
          expect(people, `${slug}/${c.file} → ${other}`).toContain(other);
          expect(born.get(other)! + Number(age), `${slug}/${c.file} year`).toBe(born.get(slug)! + Number(c.age));
          expect(text(other, Number(age)), `${other}/${age} names ${slug}`).toContain(`person: ${slug}`);
        }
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
