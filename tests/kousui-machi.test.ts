/** 降水確率の町の10人: %が、そのまま傘を持つ人の数になる。 */
import { describe, expect, it } from 'vitest';
import { PEOPLE, speaker, tally, tallyWord, umbrellas, voiceOf } from '../public/play/kousui-kakuritsu/machi.js';

const TENS = Array.from({ length: 11 }, (_, i) => i * 10);

describe('降水確率の町の10人', () => {
  it('has as many umbrellas in ten people as the forecast says', () => {
    for (const p of TENS) expect(umbrellas(p)).toBe(p / 10);
  });

  it('lets the person at the edge speak, who would have done the other thing 10% away', () => {
    for (const p of TENS) {
      const wet = speaker(p, true);
      const vain = speaker(p, false);
      expect(wet?.at ?? 110).toBe(p + 10);
      expect(vain?.at ?? 0).toBe(p);
      // 言葉の中の%は、放送した%そのもの（か、その人が傘を持つ%）
      for (const [who, lines] of [[wet, wet?.wet], [vain, vain?.vain]] as const)
        for (const line of lines ?? []) {
          expect(line).toContain(who!.name);
          for (const m of line.matchAll(/(\d+)%/g)) expect([p, 100 - p, who!.at]).toContain(Number(m[1]));
        }
      expect(voiceOf(p, true, 0)).not.toBe('');
      if (vain) expect(voiceOf(p, false, 0)).not.toBe(voiceOf(p, false, 1));
    }
  });

  it('counts who got wet and who carried an umbrella for nothing', () => {
    const t = tally([70, 20, 0], [{ rained: true }, { rained: false }, { rained: true }]);
    expect(t.map((x) => x.wet)).toEqual([1, 1, 1, 1, 1, 1, 1, 2, 2, 2]);
    expect(t.map((x) => x.vain)).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(tallyWord(t)).toBe('ぬれた人は、あわせて13人。いらなかった傘は2本。');
    expect(tallyWord(PEOPLE.map(() => ({ wet: 0, vain: 0 })))).toContain('だれもぬれず');
  });
});
