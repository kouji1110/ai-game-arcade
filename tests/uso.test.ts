import { describe, expect, it } from 'vitest';
import { USO_CASES, publishedUso } from '../src/data/uso';
import { isFutureDay } from '../src/lib/dates';
import { judge, pairKey, parseUso, usoResult } from '../src/lib/uso';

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
