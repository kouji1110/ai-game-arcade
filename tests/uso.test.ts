import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { handLetters } from '../scripts/lib/uso-letters.mts';
import { USO_CASES, publishedUso } from '../src/data/uso';
import letters from '../src/data/uso/letters.json';
import { isFutureDay } from '../src/lib/dates';
import { byWho, judge, pairKey, parseUso, usoResult } from '../src/lib/uso';

describe.each(USO_CASES.map((c) => [c.slug, c] as const))('うそさがし %s', (_slug, c) => {
  const ids = c.docs.flatMap((d) => d.lines.map((l) => l.id));
  const { answer } = c;

  it('is dated, and every line has its own id', () => {
    expect(isFutureDay(c.publishedAt, new Date())).toBe(false);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has something to say about every line that is not the answer', () => {
    expect(ids).toEqual(expect.arrayContaining([answer.lie, ...answer.proofs]));
    const rest = ids.filter((id) => id !== answer.lie && !answer.proofs.includes(id));
    expect(Object.keys(answer.notes).toSorted()).toEqual(rest.toSorted());
  });

  it('has a short name for every record, and no two alike', () => {
    const tabs = c.docs.map((d) => d.tab);
    expect(new Set(tabs).size).toBe(tabs.length);
    // Seven of them and the hint stand in one row on a phone.
    for (const t of tabs) expect(t.length).toBeLessThanOrEqual(4);
  });

  it('carries every letter of its handwritings (else: node scripts/ts.mjs scripts/uso-fonts.mts)', () => {
    for (const [hand, needed] of Object.entries(handLetters(c))) {
      const has = new Set((letters as Record<string, string>)[`${c.slug}-${hand}`]);
      expect([...needed].filter((ch) => !has.has(ch)).join('')).toBe('');
      expect(existsSync(`public/uso/${c.slug}-${hand}.woff2`)).toBe(true);
      expect(existsSync(`public/uso/${hand}-LICENSE.txt`)).toBe(true);
    }
  });

  it('writes its pairs so that they are found', () => {
    for (const key of Object.keys(answer.pairs)) {
      const [a, b] = key.split('+');
      expect(ids, key).toEqual(expect.arrayContaining([a, b]));
      expect(pairKey(a, b)).toBe(key);
    }
  });

  it('is solved by the lie with a proof, and by nothing else', () => {
    const solved = ids.flatMap((a, i) => ids.slice(i + 1).filter((b) => judge(answer, a, b).solved).map((b) => pairKey(a, b)));
    expect(solved.toSorted()).toEqual(answer.proofs.map((p) => pairKey(p, answer.lie)).toSorted());
    for (const a of ids) for (const b of ids) if (a !== b && !judge(answer, a, b).solved) expect(judge(answer, a, b).say.length).toBeGreaterThan(0);
  });
});

describe('うそさがし: the papers', () => {
  it('puts what one person says in a row under one name', () => {
    expect(byWho([{ id: 'a', who: 'x', text: '1' }, { id: 'b', who: 'x', text: '2' }, { id: 'c', who: 'y', text: '3' }]).map((g) => [g.who, g.lines.length])).toEqual([['x', 2], ['y', 1]]);
    expect(byWho([{ id: 'a', text: '1' }, { id: 'b', text: '2' }])).toHaveLength(1);
  });

  it('never styles one line apart from the others', () => {
    // The look must not tell the lie: no rule and no part of the page may name a line.
    const css = readFileSync('src/styles/uso-papers.css', 'utf8') + readFileSync('src/styles/uso.css', 'utf8');
    const ids = USO_CASES.flatMap((c) => c.docs.flatMap((d) => d.lines.map((l) => l.id)));
    expect(css).not.toMatch(/data-line|nth-child\([^)]*\)[^{]*uso-line|uso-line[^{]*nth-/);
    const paper = readFileSync('src/components/UsoPaper.astro', 'utf8');
    for (const id of ids) expect(paper).not.toContain(id);
    expect(paper).not.toContain('answer');
  });
});

describe('うそさがし: the reader', () => {
  it('says when one of two lines is right, without saying which', () => {
    const v = judge(USO_CASES[0].answer, 't-oe-bag', 'o-bell');
    expect(v).toMatchObject({ solved: false, right: 1 });
    expect(v.say).toHaveLength(1);
  });

  it('keeps drafts off the site', () => {
    expect(publishedUso([{ ...USO_CASES[0], draft: true }])).toEqual([]);
  });

  it('reads back what was kept, and survives rubbish', () => {
    expect(parseUso('{"a":{"tries":2,"hints":1,"done":"found"},"b":{"tries":-1,"done":"x"},"c":null}')).toEqual({
      a: { tries: 2, hints: 1, done: 'found' },
      b: { tries: 0, hints: 0, done: '' },
      c: { tries: 0, hints: 0, done: '' },
    });
    for (const raw of [null, '', '[]', '3', '{']) expect(parseUso(raw)).toEqual({});
  });

  it('sends a result that gives nothing away', () => {
    expect(usoResult('題', { tries: 2, hints: 0, done: 'found' })).toBe('うそさがし「題」\n2回目で、うそを見つけた（ヒントなし）');
  });
});
