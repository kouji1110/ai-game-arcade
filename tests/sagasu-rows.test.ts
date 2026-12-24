import { describe, expect, it } from 'vitest';
import { search, type SagasuWork } from '../src/lib/sagasu';
import { rowsOf } from '../src/lib/sagasu-rows';

const works: SagasuWork[] = [
  { k: 'ゲーム', t: 'かさの店', h: '/games/k/', l: [{ s: '傘' }] },
  { k: '小説', t: '二本', h: '/stories/a/', l: [{ s: '傘は、二本あった。' }, { s: '玄関のすみに、だれかの傘が、ずっと立てかけてある。' }] },
  { k: '小説', t: '三本', h: '/stories/b/', l: [{ s: `${'あ'.repeat(50)}傘${'い'.repeat(50)}` }] },
  { k: '一生', t: 'ハンナ・コヴァルスカ', h: '/lives/h/', u: 1, b: 1945, l: [{ a: 22, s: '川のむこうへ、傘をさして行く。' }] },
];

describe('the lines that meet in one word', () => {
  const rows = rowsOf(search(works, '傘'), 3);
  it('lets the kinds take turns, one line a work', () => {
    expect(rows.map((r) => r.kind)).toEqual(['ゲーム', '小説', '一生']);
    expect(rowsOf(search(works, '傘'), 9)).toHaveLength(4);
    expect(rowsOf([], 9)).toEqual([]);
  });
  it('takes the line that fills both sides, and cuts it to them', () => {
    expect(rows[1]).toMatchObject({ word: '傘', after: `${'い'.repeat(34)}`, from: '小説「三本」' });
    expect(rows[1]!.before).toHaveLength(34);
    expect(rowsOf(search(works, '傘'), 4)[3]).toMatchObject({ before: '玄関のすみに、だれかの', word: '傘' });
  });
  it('goes to the very year of a life', () => {
    expect(rows[2]).toMatchObject({ from: 'ハンナ 22歳の年（1967年）', href: '/lives/h/#age-22' });
  });
});
