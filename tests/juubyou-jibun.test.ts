import { describe, expect, it } from 'vitest';
import * as jibun from '../public/play/juubyou-damatte/jibun.js';

type Say = [number, number];
type Made = { mouth: string; aim: number; words: string[]; says: Say[] };
const { AIMS, TILL, clean, fine, lastHeard, live, mend, numberIn, pack, trial, unpack, verdict } = jibun as any;
const made = (aim: number, words: string[], says: Say[]): Made => ({ mouth: 'baa', aim, words, says });
const of = (m: Made, id: string) => trial(m).find((r: { id: string }) => r.id === id);

describe('10秒だけ、だまってて: じゃまを書く', () => {
  it('reads the last number in what somebody wrote', () => {
    const cases: [string, number | null][] = [['もう8秒だよ', 8], ['８だっけ', 8], ['3だっけ、4だっけ', 4], ['七つだよ', 7], ['十秒たった', 10], ['二十', 20], ['一緒に帰ろう', null], ['うしろ見て', null], ['にー', 2], ['いーち', 1], ['はちだよ！', 8], ['さんぽ', null], ['おにいちゃん', null]];
    for (const [words, n] of cases) expect(numberIn(words), words).toBe(n);
  });
  it('lets each of the three count in a way of their own', () => {
    const m = made(7, ['もう8秒だよ', 'いま何時？', 'ねえ'], [[2, 1], [0, 4], [1, 5]]);
    expect(of(m, 'kouchou')).toMatchObject({ time: 600, by: 0, ok: true });
    expect(of(m, 'uso')).toMatchObject({ time: 540, by: 1, ok: false });
    expect(of(m, 'kame')).toMatchObject({ time: 540, by: 1 }); // 6 letters and 4
    // nobody who never pressed counts, even when the aim is late
    expect(trial(made(14, ['ねえ'], [[0, 1]])).filter((r: { ok: boolean }) => r.ok)).toEqual([]);
  });
  it('can bring all three to every aim, and never by one word said once', () => {
    for (const aim of AIMS as number[]) {
      const words = ['1だね', '9だよ', 'いまだ', 'ねえねえねえ']; // 3, 3, 3 and 6 letters
      const early: Say[] = [[3, aim - 1.4], [1, aim - 0.9], [2, aim - 0.4]];
      const late: Say[] = [[0, aim - 9], [1, aim - 0.9], [2, aim - 0.4]].concat([[2, aim]]) as Say[];
      const says = aim < 10 ? early : late.filter(([, at]) => at <= TILL);
      expect(trial(made(aim, words, says)).map((r: { ok: boolean }) => r.ok), `${aim}`).toEqual([true, true, true]);
    }
  });
  it('shows what they are at while one talks', () => {
    const m = made(7, ['もう8秒だよ', 'ねえ', 'いま'], [[0, 1], [1, 2.4]]);
    expect(live(m, 2.5).map((r: { now: string }) => r.now)).toEqual(['9', 'まだ', '8字']);
    expect(live({ ...m, says: [...m.says, [2, 2.8]] }, 3.3).map((r: { time: number }) => r.time)).toEqual([300, 320, 320]);
  });
  it('tells a hit from somebody who only miscounted', () => {
    expect([700, 800, 801, 950, 1100, 1350].map((t) => verdict(t, 7))).toEqual(['hit', 'hit', 'off', 'no', 'no', 'off']);
  });
  it('sends the words there and the time back, and reads no broken link', () => {
    const m = made(12, ['', 'うしろ見て', '𠮷野家<b>', 'はい'], [[3, 0.2], [1, 4.4], [2, 9.9], [1, 14]]);
    const there = unpack(pack(m));
    expect(there).toEqual({ mouth: 'baa', aim: 12, words: ['うしろ見て', '𠮷野家<b>', 'はい'], says: [[2, 0.2], [0, 4.4], [1, 9.9], [0, 14]], time: null });
    for (const time of [0, 1234, 1500]) expect(unpack(pack(there, time)).time).toBe(time);
    expect(lastHeard(there, 1000)).toEqual(['𠮷野家<b>', 10]);
    expect(lastHeard(there, 10)).toBeNull();
    const link = pack(m);
    for (const bad of ['', '#jamasuru=', link.slice(0, -5), `${link}a`, link.replace('=1', '=2'), pack({ ...m, words: ['', 'x.com', 'a', 'b'] }), pack({ ...m, aim: 10 }), pack({ ...m, says: [[1, 5], [1, 3]] })]) expect(unpack(bad), bad).toBeNull();
  });
  it('cleans what is written and mends what is kept', () => {
    expect(clean('  あ\nい\u200b 12345678901')).toBe('あ い 123456');
    expect([fine('見て https://a'), fine('！？'), fine('8')]).toEqual([false, false, true]);
    expect(mend(null).words.filter(Boolean)).toHaveLength(3);
    expect(mend({ words: ['a'], aim: 9, mouth: 'x', won: { 5: 9, 9: 3 } })).toEqual({ words: ['a', '', '', '', '', ''], aim: 7, mouth: 'baa', won: { 5: 3 } });
  });
});
