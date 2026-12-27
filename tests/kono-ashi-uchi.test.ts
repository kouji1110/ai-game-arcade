import { describe, expect, it } from 'vitest';
import { LOOK_LIST, WAY_LIST, cleanFamily, cleanName, fromHash, planOf, toHash } from '../public/play/kono-ashi/uchi.js';
import { WAYS } from '../public/play/kono-ashi/words.js';
import { portrait } from '../public/play/kono-ashi/faces.js';

const family = cleanFamily([{ name: 'お父さん', look: 'otou', way: 'futsu', apart: true }, { name: 'ポチ', look: 'neko', way: 'gyaku', apart: false }, { name: '', look: 'nobody', way: 'nibui' }])!;

describe('この足、だれの？: うちの家族で', () => {
  it('a sent family arrives as it left, and a broken link is no family', () => {
    const plan = planOf(family)!;
    expect(fromHash(toHash(family, plan))).toEqual({ family, plan });
    for (const h of ['', '#uchi=', '#uchi=zzz', toHash(family, { strokes: 9, first: 1 }), toHash([family[0]!], plan)]) expect(fromHash(h), h).toBeNull();
  });
  it('names are letters only, and nobody is without one', () => {
    expect(cleanName('<img src=x>ははうえ')).not.toMatch(/[<>]/);
    expect(family[2]).toMatchObject({ name: '3人め', look: LOOK_LIST[0] });
  });
  it('says so when four strokes cannot tell a family apart', () => {
    const p = (way: string, apart = false) => ({ name: 'あ', look: 'otou', way, apart });
    expect(planOf(cleanFamily([p('ugokanai'), p('ugokanai')])!)).toBeNull();
    expect(cleanFamily([p('futsu', true), p('futsu', true), p('futsu', true), p('futsu')])).toBeNull();
  });
  it('knows every face and every way of sleeping it offers', () => {
    for (const look of LOOK_LIST) expect(portrait({ look, color: 'aka' })).toContain('<svg');
    for (const way of WAY_LIST) expect(WAYS).toHaveProperty(way);
  });
});
