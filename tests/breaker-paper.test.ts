import { describe, expect, it } from 'vitest';
import { ampOf, BASE, CONTRACTS, type House } from '../src/lib/breaker';
import { hasNumber, paperOf, paperSvg, paperWords, STANDING, USABLE, type Paper } from '../src/lib/breaker-paper';

const house = (amp: number, own?: House['own']): House => ({ amp, rangeAlone: false, own });
const KITCHEN = ['range', 'kettle', 'suihan', 'dryer'];
const all = (ids: readonly string[]) => Array.from({ length: 2 ** ids.length }, (_, b) => ids.filter((_, i) => b & (1 << i)));
/** Whether somebody who keeps to the sheet may do this. */
const allowed = (p: Paper, s: readonly string[]) =>
  !s.some((id) => p.never.includes(id)) && !p.pairs.some((two) => two.every((id) => s.includes(id))) && (p.most === null || s.filter((id) => p.of.includes(id)).length <= p.most);

describe('冷蔵庫に貼る紙', () => {
  it('never lets anything through that is over the contract, whatever the house', () => {
    const use = USABLE.map((d) => d.id);
    for (const amp of CONTRACTS) for (const stay of all(STANDING.map((d) => d.id))) for (const own of [undefined, { range: 2400, kettle: 300 }]) {
      const h = house(amp, own && { range: own.range / 100, kettle: own.kettle / 100 });
      const p = paperOf(use, stay, h)!;
      const rest = ['reizoko', ...stay.filter((id) => !p.off.includes(id))];
      for (const s of all(use)) if (s.length && allowed(p, s)) expect([...rest, ...s].reduce((n, id) => n + ampOf(id, h), BASE), `${amp}A ${s}`).toBeLessThanOrEqual(amp + 0.01);
    }
  });

  it('says it as shortly as the house allows', () => {
    expect(paperOf(KITCHEN, ['eakon', 'tv'], house(30))).toMatchObject({ off: [], most: 1, of: KITCHEN, pairs: [] });
    expect(paperOf(KITCHEN, ['eakon', 'tv', 'kotatsu'], house(30))).toMatchObject({ off: ['kotatsu'], most: 1 });
    expect(paperOf(KITCHEN, ['eakon', 'tv'], house(40))).toMatchObject({ most: 2, pairs: [['range', 'suihan']] });
    expect(paperOf(['range', 'suihan'], ['eakon', 'tv'], house(40))).toMatchObject({ most: null, pairs: [['range', 'suihan']] });
    expect(paperOf(['range', 'dryer'], [], house(60))).toBeNull();
    expect(paperOf(['range', 'kettle'], [], house(20, { range: 24 }))).toMatchObject({ never: ['range'] });
  });

  it('leaves out what it has no number for, and calls itself a rough guide', () => {
    expect([hasNumber('plate', {}), hasNumber('plate', { own: { plate: 13 } }), hasNumber('range', {})]).toEqual([false, true, true]);
    const p = paperOf(KITCHEN, ['eakon', 'tv'], house(40))!;
    expect(paperWords(p)).toBe('40Aの家の目安。電子レンジ、電気ケトル、炊飯器、ドライヤーは、いっしょに使うのは2つまで。電子レンジと炊飯器は、いっしょに使わない。');
    const svg = paperSvg(p, house(40), '2027年1月2日');
    expect(svg).toContain('目安');
    expect(svg).toContain('延長コード');
    expect(svg).not.toMatch(/禁止|undefined|NaN/);
  });
});
