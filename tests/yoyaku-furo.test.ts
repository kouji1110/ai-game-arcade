import { describe, expect, it } from 'vitest';
import { BATHS } from '../public/play/yoyaku-gomei/furo.js';
import { answers, clash, sets, truths } from '../public/play/yoyaku-gomei/furo-logic.js';

const all = (q: any): number[][] => (q.n ? sets(q.who, q.n) : q.who.flatMap((_: number, k: number) => sets(q.who, k + 1)));

describe('ひと風呂 (予約は5名様です)', () => {
  it.each((BATHS as any[]).map((q) => [q.id, q]))('%s has one answer, and says why every other one is wrong', (_, q) => {
    expect(answers(q)).toHaveLength(1);
    for (const foes of all(q)) if (String(foes) !== String(answers(q)[0])) expect(clash(q, foes), String(foes)).toMatchObject({ s: expect.any(Number) });
    expect(q.who, 'the one who has the last word was in the bath').toContain(q.bye[0]);
    for (const [s] of q.says) expect(q.who).toContain(s);
    expect(new Set(q.says.map(([s]: [number]) => s)).size, 'one line each').toBe(q.says.length);
  });

  it('needs more than one line, except where the point is that one is enough', () => {
    for (const q of BATHS as any[]) {
      const alone = q.says.filter((s: unknown) => answers({ ...q, says: [s] }).length === 1);
      expect(alone.length, q.id).toBe(q.id === 'saka' ? 1 : 0);
    }
  });

  it('ends with the one nobody spoke of', () => {
    const last = (BATHS as any[]).at(-1);
    expect(answers(last)).toEqual([[0]]);
    expect(last.says.every(([, line]: [number, string]) => !/幹事|あなた/.test(line))).toBe(true);
  });

  it('counts the lies of the others for whoever speaks of them', () => {
    const q = (BATHS as any[]).find((b) => b.id === 'kazu');
    expect(truths(q, answers(q)[0]).filter((v: boolean) => v === false)).toHaveLength(1);
  });
});
