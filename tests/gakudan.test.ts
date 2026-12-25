import { describe, expect, it } from 'vitest';
import { BREATHS, CLAP_BEAT, clockTime, drumTime, saturday, type Member } from '../src/lib/radio/hall/gakudan';

const first = saturday(1);
const last = saturday(7);
const of = (m: Member) => last.notes.filter((n) => n.by === m);

describe('太鼓が走る楽団', () => {
  it('has the drummer play exactly the same on the first and on the last Saturday', () => {
    expect(first.notes.length).toBeGreaterThan(150);
    expect(of('taiko')).toEqual(first.notes);
  });
  it('lets him run downhill, and leaves the watchmaker about seven seconds alone', () => {
    expect(drumTime(33) - drumTime(32)).toBeCloseTo(0.6, 1);
    expect(drumTime(96) - drumTime(95)).toBeCloseTo(60 / 132, 3);
    expect(drumTime(96)).toBeCloseTo(50.4, 0);
    expect(clockTime(96) - drumTime(96)).toBeGreaterThan(6.5);
    const alone = last.notes.filter((n) => n.at > drumTime(96) + 0.01);
    expect(new Set(alone.map((n) => n.by))).toEqual(new Set(['tokei']));
    expect(alone).toHaveLength(11);
  });
  it('is silent where the flute breathes and where the lid falls', () => {
    const near = (beat: number) => last.notes.filter((n) => n.by !== 'tokei' && n.beat >= beat && n.beat < beat + 0.9).map((n) => n.by);
    for (const b of BREATHS) expect(near(b)).toEqual([]);
    expect(new Set(near(CLAP_BEAT))).toEqual(new Set(['yakan']));
    // Nothing sounds on into it either.
    for (const b of [...BREATHS, CLAP_BEAT]) for (const n of last.notes) if (!['tokei', 'yakan', 'taiko'].includes(n.by) && n.beat < b) expect(n.at + n.len).toBeLessThanOrEqual(drumTime(b) + 0.001);
  });
  it('keeps each habit: the bass comes second, the clarinet has no B', () => {
    for (const n of of('souko')) expect(n.beat % 2).toBe(1);
    expect(of('hoso').some((n) => n.key % 12 === 11)).toBe(false);
    expect(new Set(of('hoso').filter((n) => n.key % 12 === 10).map((n) => Math.floor(n.beat / 4) + 1))).toEqual(new Set([12, 15, 20]));
    // Where he plays it nobody plays the right one.
    for (const bar of [12, 15, 20]) expect(last.notes.some((n) => ['souko', 'fue', 'yao'].includes(n.by) && Math.floor(n.beat / 4) + 1 === bar && n.key % 12 === 11)).toBe(false);
  });
  it('fills 24 bars with the tune', () => {
    const end = Math.max(...of('fue').map((n) => n.beat));
    expect(end).toBe(92);
    expect(Math.max(...of('hoso').map((n) => n.beat))).toBe(92);
  });
});
