import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fold } from '../public/play/rakugaki-aruku/nenga-card.js';
import { LONGEST, clean, pack, slim, unpack } from '../public/play/rakugaki-aruku/nenga-code.js';
import { HERD } from '../public/play/rakugaki-aruku/nenga-herd.js';
import { lightAt, luck } from '../public/play/rakugaki-aruku/nenga-road.js';
import { createWalker, kindOf, leftText, lengthText, newYear, paceOf, tomorrow, townText, whereIs } from '../public/play/rakugaki-aruku/nenga-walk.js';
import { RESIDENTS } from '../public/play/rakugaki-aruku/residents.js';
import { buildRig } from '../public/play/rakugaki-aruku/rig.js';
import { FPS, geneLength } from '../public/play/rakugaki-aruku/sim.js';

const jst = (text: string) => Date.parse(`${text}+09:00`);
const sheep = HERD[1]!;
const card = {
  strokes: sheep.strokes, genes: sheep.genes, name: 'もこ', to: 'おばあちゃん', from: 'はな', say: 'ことしも元気でね😀\nまた行くね', color: 2,
  depart: jst('2026-12-24T18:30:00'), due: jst('2027-01-01T00:00:00'), trips: 3, walked: 12300, back: true,
};

describe('歩いてとどく年賀状: the letter in the link', () => {
  it('comes back as it was written, with exactly the same walk', () => {
    const code = pack(card);
    expect(code).toMatch(/^[\w-]+$/);
    expect(code.length).toBeLessThan(700);
    expect(unpack(`#${code}`)).toEqual(card);
  });

  it('takes every drawing of the barn, and none of them loses its joints', () => {
    for (const r of RESIDENTS) {
      const strokes = slim(r.strokes);
      const rig = buildRig(strokes);
      const genes = [1.2, ...Array.from({ length: geneLength(rig) - 1 }, (_, i) => [0.31, 0.402, -0.12][i % 3]!)];
      expect(unpack(pack({ ...card, strokes, genes }))).toMatchObject({ strokes, genes });
      expect(rig.hinges.length, r.id).toBe(buildRig(r.strokes).hinges.length);
    }
    const touch = [...sheep.genes, ...Array.from({ length: geneLength(buildRig(sheep.strokes), 'touch') - sheep.genes.length }, (_, i) => (i % 2 ? 0.25 : -0.6))];
    expect(unpack(pack({ ...card, genes: touch }))?.genes).toEqual(touch);
  });

  it('opens nothing from a broken or foreign link', () => {
    const code = pack(card);
    for (const bad of ['', '#', '#abc', `#${code.slice(0, 90)}`, `#Z${code.slice(1)}`, '#<script>alert(1)</script>', null]) expect(unpack(bad)).toBeNull();
  });

  it('keeps words short and free of hidden letters', () => {
    expect(clean('  あ\u200b\u202eい\nう ', 10)).toBe('あいう');
    expect(clean('あ\r\n\n\nい', 10, true)).toBe('あ\nい');
    expect(clean('😀😀😀', 5)).toBe('😀😀');
    expect(clean('あ'.repeat(99), LONGEST.say)).toHaveLength(60);
  });

  it('thins a long line without moving it, and leaves a short one alone', () => {
    const wavy = Array.from({ length: 200 }, (_, i) => [20 + i * 1.5, 100 + 30 * Math.sin(i / 9)]);
    const [line, dash] = slim([{ c: 1, pts: wavy }, { c: 2, pts: [[10, 10], [60, 10]] }]);
    expect(line.pts.length).toBeLessThan(64);
    expect(line.pts[0]).toEqual([20, 100]);
    expect(dash).toEqual({ c: 2, w: 1, pts: [[10, 10], [60, 10]] });
  });

  it('uses the same way of writing numbers as the eggs of 1万年後', () => {
    const [a, b] = ['ichiman-nen', 'rakugaki-aruku'].map((g) => readFileSync(`public/play/${g}/bits.js`, 'utf8'));
    expect(a === b).toBe(true);
  });
});

describe('歩いてとどく年賀状: the way', () => {
  it('really walks: every sheep goes on for ten minutes at the speed that is written', () => {
    for (const s of HERD) {
      const rig = buildRig(s.strokes);
      expect(paceOf(rig, s.genes), s.name).toBe(s.pace);
      expect(s.pace, s.name).toBeGreaterThan(40);
    }
    const w = createWalker(buildRig(sheep.strokes), sheep.genes);
    let last = 0;
    for (let minute = 0; minute < 10; minute++) {
      for (let i = 0; i < 60 * FPS; i++) w.step();
      expect(w.at - last).toBeGreaterThan(sheep.pace * 40);
      last = w.at;
    }
  }, 60000);

  it('gets up again when it has fallen, and does not lose the way it has made', () => {
    const rig = buildRig(sheep.strokes);
    const w = createWalker(rig, [1, ...Array(geneLength(rig) - 1).fill(0)]);
    for (let i = 0; i < 13 * FPS; i++) w.step();
    expect(w.falls).toBe(3);
    expect(Math.abs(w.at)).toBeLessThan(100);
    expect(paceOf(rig, [1, ...Array(geneLength(rig) - 1).fill(0)])).toBe(0.5);
  });

  it('knows where it is at any moment, and stands still before and after', () => {
    const at = (t: string) => whereIs(card, 50, jst(t));
    expect(at('2026-12-24T18:30:00')).toMatchObject({ m: 0, arrived: false });
    expect(at('2026-12-25T18:30:00').m).toBe(72000);
    expect(at('2026-12-01T00:00:00').m).toBe(0);
    expect(at('2027-01-01T00:00:00')).toMatchObject({ left: 0, arrived: true });
    expect(at('2027-02-01T00:00:00').m).toBe(at('2027-01-01T00:00:00').all);
  });

  it('is due at New Year, and after that the next morning', () => {
    expect(newYear(jst('2026-12-24T05:00:00'))).toBe(jst('2027-01-01T00:00:00'));
    expect(newYear(jst('2026-12-31T23:59:00'))).toBe(jst('2027-01-01T00:00:00'));
    expect(newYear(jst('2027-01-01T00:00:00'))).toBeNull();
    // Nobody waits 358 days for a sheep.
    expect(newYear(jst('2027-01-08T00:00:00'))).toBeNull();
    expect(newYear(jst('2027-11-30T23:59:00'))).toBeNull();
    expect(newYear(jst('2027-12-01T00:00:00'))).toBe(jst('2028-01-01T00:00:00'));
    expect(tomorrow(jst('2027-01-02T23:59:00'))).toBe(jst('2027-01-03T07:00:00'));
  });

  it('is what the day it arrives makes of it', () => {
    expect(['2026-12-24T10:00:00', '2026-12-25T23:59:00'].map((t) => kindOf(jst(t)))).toEqual(['xmas', 'xmas']);
    expect(['2027-01-01T00:00:00', '2027-01-15T20:00:00'].map((t) => kindOf(jst(t)))).toEqual(['nenga', 'nenga']);
    expect(['2026-12-26T00:00:00', '2027-01-16T00:00:00', '2027-07-01T00:00:00'].map((t) => kindOf(jst(t)))).toEqual(['letter', 'letter', 'letter']);
  });

  it('says lengths, times and towns in plain words', () => {
    expect([12.4, 999, 1240, 98765, 1284000].map(lengthText)).toEqual(['12m', '999m', '1.2km', '98.8km', '1,284km']);
    expect([30, 61, 180, 1440, 1500, 11000].map((m) => leftText(m * 60000))).toEqual(['30分', '1時間1分', '3時間', '1日', '1日と1時間', '7日と15時間']);
    expect(townText(500)).toBe('');
    expect(townText(4000)).toMatch(/品川の手前/);
    expect(townText(370000)).toMatch(/名古屋をすぎた/);
    expect(townText(500000)).toMatch(/もうすぐ京都/);
    expect(townText(2e6)).toMatch(/鹿児島/);
  });

  it('keeps the same house at the same place, and gives a light for every hour', () => {
    expect(luck(12, 3)).toBe(luck(12, 3));
    for (let h = 0; h < 24; h += 0.5) {
      const L = lightAt(jst('2026-12-24T00:00:00') + h * 3600e3);
      expect(L.sky.every((c: string) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
      expect(L.lamp).toBeGreaterThanOrEqual(0);
    }
    expect(lightAt(jst('2026-12-24T12:00:00')).lamp).toBe(0);
    expect(lightAt(jst('2026-12-24T22:00:00')).lamp).toBe(1);
  });

  it('turns the lines of the card inside its width, never before a mark that may not begin a line', () => {
    const pen = { measureText: (t: string) => ({ width: [...t].length * 10 }) };
    expect(fold(pen, 'あいうえお。かきく\nけ', () => 50)).toEqual(['あいうえお。', 'かきく', 'け']);
    expect(fold(pen, 'あいうえおかき', (i: number) => (i ? 30 : 50))).toEqual(['あいうえお', 'かき']);
  });
});
