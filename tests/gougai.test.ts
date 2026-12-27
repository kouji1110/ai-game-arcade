import { describe, expect, it } from 'vitest';
import { askHash, fromAsk, whatOfRecord } from '../src/lib/shinbun/gougai-what';
import { MAX_WHAT, MOODS, PLACES, SAMPLES, SEEN, cleanWhat, firstFront, fromHash, secondFront, stamp, toHash, type Gougai } from '../src/lib/shinbun/gougai';

const at = Date.parse('2026-12-28T02:10:00+09:00');
const one = (more: Partial<Gougai> = {}): Gougai => ({ what: 'みかんが甘かった', place: 0, seen: 0, mood: 0, at, ...more });
const every = PLACES.flatMap((_, place) => SEEN.flatMap((_, seen) => MOODS.flatMap((_, mood) => SAMPLES.map((what) => one({ what, place, seen, mood })))));

describe('号外', () => {
  it('takes one short line, and nothing that leads elsewhere', () => {
    expect(cleanWhat('  みかんが\n甘かった。 ')).toBe('みかんが甘かった');
    expect(cleanWhat('「あ」と言った')).toBe('『あ』と言った');
    for (const bad of ['', '  ', 'あ'.repeat(MAX_WHAT + 1), 'https://a.example', 'www.a', 'abc.com']) expect(cleanWhat(bad)).toBeUndefined();
    for (const s of SAMPLES) expect(cleanWhat(s)).toBe(s);
  });

  it('travels in a link and comes out the same', () => {
    const g = one({ what: '50% & #1 = 100点？', place: 5, seen: 3, mood: 2 });
    expect(fromHash(toHash(g))).toEqual(g);
    for (const bad of ['', '#d=a&k=900&t=abcde', '#d=a&k=00&t=abcde', '#d=a&k=000&t=!', '#d=https://a.example&k=000&t=abcdef']) expect(fromHash(bad)).toBeUndefined();
  });

  it('writes whole sentences for every answer, always the same ones', () => {
    for (const g of every)
      for (const f of [firstFront(g), secondFront(g)]) {
        for (const s of [...f.body, f.sorry, f.hut, ...f.ads]) {
          expect(s).toMatch(/[。）]$/);
          expect(s).not.toMatch(/undefined|。。|「「/);
          expect(s.split('「').length).toBe(s.split('」').length);
        }
        expect([...f.deck].length).toBeLessThanOrEqual(20);
      }
    expect(firstFront(one())).toEqual(firstFront(one()));
    expect(firstFront(one()).head).toBe('みかんが甘かった');
  });

  it('makes a headline of a record', () => {
    expect(whatOfRecord('ポイ一枚', 'さいこう 12匹・紙2枚')).toBe('ポイ一枚で12匹');
    expect(whatOfRecord('このページを閉じないでください', '9回お茶をいれた')).toBe('9回お茶をいれた');
    expect(whatOfRecord('ポイ一枚', '')).toBeUndefined();
    expect(fromAsk(askHash('ポイ一枚で12匹 & 1#'))).toBe('ポイ一枚で12匹 & 1#');
    expect(fromAsk('#d=a')).toBeUndefined();
  });

  it('knows the time in Japan', () => {
    expect(stamp(at)).toEqual({ month: 12, date: 28, week: '月', hour: '午前2時すぎ' });
    expect(stamp(Date.parse('2027-01-01T12:40:00+09:00')).hour).toBe('午後0時半ごろ');
  });
});
