import { describe, expect, it } from 'vitest';
import { eighth, ehouPaper } from '../src/lib/ehou-paper';

describe('恵方の紙', () => {
  it('says the way, the day and which way to turn, and lays the roll that way', () => {
    const right = ehouPaper(2027, 2);
    for (const word of ['2027年の恵方は', '北北西', '節分は2月3日（水）', '右を向いて食べる', 'rotate(90 ']) expect(right).toContain(word);
    expect(ehouPaper(2029, 4)).toContain('節分は2月2日（金）');
    expect(ehouPaper(2027, 4)).toContain('うしろを向いて食べる');
  });

  it('takes the nearest eighth of a turn', () => {
    expect([0, 20, 30, 90, 179, -179, -90, -10].map(eighth)).toEqual([0, 0, 1, 2, 4, 4, 6, 0]);
  });
});
