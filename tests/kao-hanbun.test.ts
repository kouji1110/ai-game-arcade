import { describe, expect, it } from 'vitest';
import { KINDS, LINK_DAYS, dayNo, dayToPress, dayWords, hashOf, isWhole, merge, parseBooks, press, putBook, readHash, sendWords, sheet, waiting, type Book } from '../src/lib/kao-hanbun';

const T = dayNo(Date.parse('2026-12-28T18:00:00+09:00'));
const empty = (): Book => ({ id: 'ab12', me: 'a', days: {} });

describe('半分ずつの顔', () => {
  it('goes to the other and back through links alone', () => {
    const sent = press(empty(), T, 'c');
    const there = readHash(hashOf(sent), T)!;
    expect(there).toMatchObject({ id: 'ab12', me: 'b', days: { [T]: { a: 'c' } } });
    expect(dayToPress(there, T + 1)).toBe(T);
    const answered = press(there, T, 'l');
    const home = merge(sent, readHash(hashOf(answered), T)!);
    expect(home.me).toBe('a');
    expect(home.days[T]).toEqual({ a: 'c', b: 'l' });
    expect(sendWords(sent, T, T)).toMatch(/^きょうは「ねむい」.*？$/);
    expect(sendWords(answered, T, T + 1)).toMatch(/12月28日の顔.*？$/);
  });
  it('keeps one\'s own half when an older link is opened, and takes the other\'s', () => {
    const here = press(press(empty(), T - 1, 'a'), T, 'b');
    const old = readHash(`#k=ab12.b.${(T - 1).toString(36)}.kd`, T)!;
    expect(merge(here, old).days).toEqual({ [T - 1]: { a: 'a', b: 'd' }, [T]: { a: 'b' } });
  });
  it('carries at most two months, the newest', () => {
    const b = empty();
    for (let i = 0; i < 100; i++) b.days[T + i] = { a: 'a', b: 'b' };
    const back = readHash(hashOf(b), T + 99)!;
    expect(Object.keys(back.days)).toHaveLength(LINK_DAYS);
    expect(back.days[T + 99]).toEqual({ a: 'a', b: 'b' });
    expect(sheet(b, T + 99)).toHaveLength(LINK_DAYS);
  });
  it('takes nothing else out of a link', () => {
    const t = T.toString(36);
    for (const bad of ['', '#k=', `#k=ab12.c.${t}.aa`, `#k=ab12.a.${t}.a`, `#k=ab12.a.${t}.--`, `#k=ab12.a.${t}.zz`, `#k=ab12.a.${t}.<b`, `#k=ab12.a.zzz.aa`]) expect(readHash(bad, T), bad).toBeUndefined();
    expect(parseBooks('[{"id":"<b>","me":"a","days":{}},{"id":"ab12","me":"a","days":{"20815":{"a":"<i>","b":"c"},"x":{"a":"a"}}},null,5]')).toEqual([{ id: 'ab12', me: 'a', days: { 20815: { b: 'c' } } }]);
    expect(parseBooks('no')).toEqual([]);
  });
  it('leaves the days nobody pressed open', () => {
    const b = press(press(empty(), T, 'a'), T + 3, 'b');
    expect(sheet(b, T + 4)).toEqual([T, T + 1, T + 2, T + 3, T + 4]);
    expect(isWhole(b.days[T])).toBe(false);
    expect(sheet(empty(), T)).toEqual([]);
    expect(dayWords(T)).toBe('12月28日');
  });
  it('tells on the home page only of what can be done', () => {
    const now = Date.parse('2026-12-28T18:00:00+09:00');
    const say = (b: Book) => waiting(JSON.stringify(putBook([], b)), now)?.line;
    expect(say({ ...empty(), days: { [T - 1]: { b: 'c' } } })).toBe('相手の半分が待っています');
    expect(say(press(empty(), T - 1, 'a'))).toContain('空いています');
    expect(say(press(empty(), T, 'a'))).toBeUndefined();
    expect(say(press(empty(), T - 20, 'a'))).toBeUndefined();
  });
  it('has a mouth in the middle for every kind, so that any two halves make a face', () => {
    expect(new Set(KINDS.map((k) => k.id)).size).toBe(KINDS.length);
    for (const k of KINDS) expect(k.gap, k.say).toMatch(/M101 1[1-4]\d/);
  });
});
