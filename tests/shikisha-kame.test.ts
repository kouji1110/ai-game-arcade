import { describe, expect, it } from 'vitest';
import { SONGS, beatsOf, countWords, notesOf, partsOf } from '../public/play/shikisha-kame/songs.js';
import { BLOW, begin, beat, breathOf, gapCode, gapOf, pack, paceOf, playAll, score, sings, strokesOf, unpack } from '../public/play/shikisha-kame/logic.js';

type Stroke = { gap: number; size: number; col: number };
type Seen = { is: string; col: number }[];
type Run = ReturnType<typeof begin>;
/** Plays a song; `hand` sees the choir as it was `late` beats ago. */
function play(no: number, hand: (seen: Seen, k: number) => Partial<Stroke>, { sec = SONGS[no].tempo, late = 2 } = {}): Run {
  const s = begin(SONGS[no]);
  const past: Seen[] = [];
  for (let k = 0; k < strokesOf(SONGS[no]); k++) {
    past.push(s.who.map((p: { is: string; col: number }) => ({ ...p })));
    beat(s, { gap: gapCode(sec), size: 1, col: 2, ...hand(past[Math.max(0, past.length - 1 - late)]!, k) });
  }
  return s;
}
const trouble = ['doze', 'asleep', 'coat', 'away'];
/** Turns to whoever is in trouble (the coat first), otherwise stays where the hand is. */
const careful = (size: number) => {
  let col = 2;
  return (seen: Seen) => {
    const all = seen.filter((p) => trouble.includes(p.is));
    const next = all.find((p) => p.is === 'away') ?? all.find((p) => p.is === 'coat') ?? all[0];
    if (next) col = next.col;
    return { size, col };
  };
};

describe('指揮者がカメ', () => {
  it('has a chord for every beat and one letter for every note', () => {
    for (const song of SONGS) {
      expect(song.chords.length, song.name).toBe(beatsOf(song));
      for (const [letters, notes] of countWords(song)) expect(letters, song.name).toBe(notes);
      expect(song.show.length).toBe(song.words.length);
      for (const n of notesOf(song)) expect(n.midi).toBeGreaterThan(56);
      expect(partsOf(song).every((p: { mid: number; bass: number }) => p.mid > p.bass)).toBe(true);
    }
  });
  it('is won by somebody who looks, and lost by a hand that only keeps time', () => {
    for (const no of [0, 1, 2, 3]) {
      expect(score(play(no, careful(1))), `careful ${no}`).toBeGreaterThanOrEqual(92);
      for (const col of [0, 2, 5]) for (const size of [0, 1, 3]) expect(score(play(no, () => ({ size, col }))), `staying ${no} ${col} ${size}`).toBeLessThan(80);
      expect(score(play(no, (_, k) => ({ col: k % 6 }))), `in turn ${no}`).toBeLessThan(80);
      expect(score(play(no, (_, k) => ({ col: Math.abs((k % 10) - 5) }))), `there and back ${no}`).toBeLessThan(80);
      expect(score(play(no, (_, k) => ({ col: Math.floor(k / 2) % 6 }))), `two each ${no}`).toBeLessThan(85);
    }
  });
  it('needs a hand that stops in the birthday song, and one that hurries more and more in the galop', () => {
    const [stops, runs] = [SONGS[4], SONGS[5]];
    const look = careful(1);
    // the gap of stroke k is the time spent on beat k - 2 (one stroke of breath comes first)
    const wait = (sec: number) => (seen: Seen, k: number) => ({ ...look(seen), gap: gapCode(stops.waits!.includes(k - 2) ? sec : stops.tempo) });
    expect(score(play(4, wait(1.6)))).toBeGreaterThanOrEqual(90);
    expect(score(play(4, wait(0.6)))).toBeLessThan(80);
    const starts = runs.lines.map((_: string, n: number) => n * 8);
    const pace = (k: number) => paceOf(runs, starts, Math.max(0, k - 2));
    expect(score(play(5, (seen, k) => ({ ...look(seen), gap: gapCode(pace(k)) })))).toBeGreaterThanOrEqual(88);
    for (const sec of [0.6, 0.45, 0.3]) expect(score(play(5, look, { sec })), `always ${sec}`).toBeLessThan(80);
    for (const no of [4, 5]) for (const col of [0, 2, 5]) expect(score(play(no, () => ({ size: 1, col }))), `staying ${no} ${col}`).toBeLessThan(80);
  });
  it('has a song in which somebody must not be looked at', () => {
    const wake = (numb: string) => {
      let col = 2;
      return (seen: Seen) => {
        const shut = new Set(seen.filter((p) => p.is === numb).map((p) => p.col));
        const next = seen.find((p) => ['doze', 'asleep'].includes(p.is) && !shut.has(p.col));
        if (next) col = next.col;
        else if (shut.has(col)) col = [0, 1, 2, 3, 4, 5].filter((c) => !shut.has(c)).sort((a, b) => Math.abs(a - col) - Math.abs(b - col))[0]!;
        return { col };
      };
    };
    expect(score(play(6, wake('numb')))).toBeGreaterThanOrEqual(95);
    expect(score(play(6, wake('nobody')))).toBeLessThan(SONGS[6].pass);
    for (const col of [0, 1, 2, 3, 4, 5]) expect(score(play(6, () => ({ col }))), `staying ${col}`).toBeLessThan(80);
    for (const each of [1, 2, 4]) expect(score(play(6, (_, k) => ({ col: Math.floor(k / each) % 6 }))), `${each} each`).toBeLessThan(80);
  });
  it('blows the candles out when the hand is large', () => {
    expect(score(play(1, careful(BLOW)))).toBeLessThan(75);
  });
  it('runs out of breath when it is slow, and loses people when the pace jumps', () => {
    expect(score(play(3, careful(1), { sec: 2 }))).toBeLessThan(75);
    const slow = careful(1);
    expect(score(play(3, (seen, k) => ({ ...slow(seen), gap: gapCode(k % 4 ? 0.4 : 1) })))).toBeLessThan(75);
  });
  it('holds the last note as long as the breath that is left', () => {
    const s = begin(SONGS[3]);
    const n = strokesOf(SONGS[3]);
    for (let k = 0; k < n; k++) beat(s, { gap: gapCode(k === n - 1 ? 30 : 0.5), size: 1, col: 2 });
    expect(s.done).toBe(true);
    expect(s.held).toBe(0);
    expect(breathOf(0)).toBeGreaterThan(8);
  });
  it('opens a sent link to the very same performance', () => {
    const strokes: Stroke[] = Array.from({ length: strokesOf(SONGS[3]) }, (_, k) => ({ gap: gapCode(0.4 + (k % 7) / 50), size: k % 4, col: k % 6 }));
    const link = pack(3, false, strokes);
    expect(link.length).toBeLessThan(220);
    expect(unpack(`#${link}`)).toEqual({ songNo: 3, free: false, strokes });
    expect(score(playAll(3, false, strokes))).toBeGreaterThan(0);
    for (const bad of ['', '#f1D', `#${link}A`, '#f1Z__', '#kyou', `${link.slice(0, -1)}!`]) expect(unpack(bad)).toBeNull();
    expect(Math.abs(gapOf(gapCode(0.5)) - 0.5)).toBeLessThan(0.01);
  });
  it('lets everybody sing when nothing is asked', () => {
    const s = begin(SONGS[3], true);
    for (let k = 0; k < strokesOf(SONGS[3]); k++) beat(s, { gap: gapCode(0.5), size: 3, col: k % 6 });
    expect(s.who.every(sings)).toBe(true);
    expect(score(s)).toBe(100);
  });
});

