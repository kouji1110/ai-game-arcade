import { describe, expect, it } from 'vitest';
import { phrases } from '../src/lib/film/engine';
import { recordedLength } from '../src/lib/radio/cast';
import { START_EVERY, halvesHeard, layCall, nextStart, saidAt } from '../src/lib/radio/hanbun/plan';
import { CALLS } from '../src/lib/radio/hanbun/words';

describe('半分だけ聞こえる電話', () => {
  it.each(CALLS.map((c) => [c.id, c] as const))('%s: every line has its voice and nobody is cut short', (_, call) => {
    const { said, length } = layCall(call);
    for (const s of said) {
      expect([...s.text].length, s.text).toBeLessThanOrEqual(42);
      if (!s.taps) expect(recordedLength(s.voice, s.text), s.text).toBeGreaterThan(0);
      for (const other of said) if (other.side !== s.side && other.at > s.at) expect(other.at).toBeGreaterThanOrEqual(s.at + s.len);
    }
    expect(length).toBeLessThan(110);
    // The card shows a line that is really said on that side.
    for (const side of ['a', 'b'] as const) expect(said.some((s) => s.side === side && s.text.includes(call.bait[side]))).toBe(true);
  });

  it('in the call between the two stations both sides speak at the same moments', () => {
    const { said } = layCall(CALLS.find((c) => c.id === 'moshi')!);
    const at = (side: 'a' | 'b') => said.filter((s) => s.side === side).map((s) => s.at);
    expect(at('a')).toEqual(at('b'));
  });

  it('two phones begin at the same half minute, with time to fetch the voices', () => {
    for (const sec of [0, 11.2, 25.9, 26.1, 59.5]) {
      const start = nextStart(sec);
      expect(start % START_EVERY).toBe(0);
      expect(start - sec).toBeGreaterThanOrEqual(4);
      expect(start - sec).toBeLessThan(START_EVERY + 4);
    }
  });

  it('counts a half as heard once most of it was on the air', () => {
    const { said } = layCall(CALLS[0]);
    const mine = said.flatMap((s, i) => (s.side === 'a' ? [i] : []));
    expect(halvesHeard(said, new Set(mine))).toEqual({ a: true, b: false });
    expect(halvesHeard(said, new Set(mine.slice(0, 2)))).toEqual({ a: false, b: false });
    expect(saidAt(said, 'a', said[0].at + 0.1)?.text).toBe(said[0].text);
    expect(saidAt(said, 'b', said[0].at + 0.1)).toBeUndefined();
  });

  it('never breaks a line inside the name of the town', () => {
    expect(phrases('いえ。となり町ラジオは、こちらです。')).toEqual(['いえ。', 'となり町ラジオは、', 'こちらです。']);
  });
});
