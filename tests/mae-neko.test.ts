/** 前はねこ、横はさかな: every work can be done as light as the page says, and pieces fall as they should. */
import { describe, expect, it } from 'vitest';
import { canGlue, chip, count, dailyIndex, grade, holeSides, holes, index, limitFor, makeBlock, pack, pieces, unpack } from '../public/play/mae-neko-yoko-sakana/logic.js';
import { DAILY, STAGES } from '../public/play/mae-neko-yoko-sakana/forms.js';

interface Work { front: string; side: string; best: number; form: string }
const works = [...STAGES, ...DAILY] as Work[];

describe('works', () => {
  it('the AI form keeps both shadows, hangs together and weighs what it says', () => {
    expect(works.length).toBeGreaterThan(100);
    for (const w of works) {
      const name = `${w.front}:${w.side}`;
      const b = makeBlock(w.front, w.side);
      const form = unpack(w.form, b.size);
      expect(count(form), name).toBe(w.best);
      expect(holes(b, form).total, name).toBe(0);
      expect(pieces(b, form), name).toHaveLength(1);
      expect(form.every((v: number, i: number) => !v || b.hull[i]), name).toBe(true);
      expect(pack(form), name).toBe(w.form);
    }
  });
  it('no pair comes twice', () => {
    expect(new Set(works.map((w) => `${w.front}:${w.side}`)).size).toBe(works.length);
  });
});

describe('rules', () => {
  const b = makeBlock('jugi', 'yane');
  it('a piece that hangs on nothing falls, and the shadow shows a hole', () => {
    // The foot of the cross is one cube wide: cutting its upper half drops the lower.
    const { solid, fallen } = chip(b, b.hull, index(b, 2, 2, 1))!;
    expect(fallen).toEqual([index(b, 2, 2, 0)]);
    expect(holes(b, solid).total).toBe(4);
    expect(canGlue(b, solid, index(b, 2, 2, 1))).toBe(true);
    expect(canGlue(b, solid, index(b, 2, 2, 0))).toBe(false);
  });
  it('grades by the AI record', () => {
    expect([39, 40, 41, 43, 44, 50, 51].map((n) => grade(n, 40))).toEqual([4, 3, 2, 2, 1, 1, 0]);
    expect(limitFor(1, 40)).toBe(50);
  });
  it('the day picks a work, the first day the first one', () => {
    expect([dailyIndex('2026-12-23', 120), dailyIndex('2026-12-25', 120), dailyIndex('2027-04-22', 120)]).toEqual([0, 2, 0]);
  });
});

describe('which shadow has the hole', () => {
  it('names the front, the side or both, and only what the last cut opened', () => {
    // 「影に穴」 did not say which of the two shadows, nor which side of the table is the front (2026-12-24).
    const b = makeBlock('neko', 'sakana');
    const none = holes(b, new Uint8Array(b.hull));
    expect(holeSides(none)).toBe('');
    const with1 = (key: 'front' | 'side', from = none) => {
      const more = { front: new Uint8Array(from.front), side: new Uint8Array(from.side), total: from.total + 1 };
      more[key][0] = 1;
      return more;
    };
    const front = with1('front');
    expect(holeSides(front)).toBe('前');
    expect(holeSides(with1('side'))).toBe('横');
    expect(holeSides(with1('side', front))).toBe('前と横');
    expect(holeSides(with1('side', front), front)).toBe('横');
  });
});
