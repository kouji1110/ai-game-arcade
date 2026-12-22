import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FILMS } from '../src/lib/film';
import { POINTS, ageAt, clock, drawFilm, filmLength, flow, mix, resample, shotAt, shotStarts, type Pt } from '../src/lib/film/engine';
import { frontMatter, yearAges } from '../src/lib/lives-plan';

describe('film engine', () => {
  it('spaces points evenly, whatever the path', () => {
    const pts = resample([[0, 0], [10, 0], [10, 90]], 11);
    expect(pts).toHaveLength(11);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[1]).toEqual([10, 0]);
    expect(pts[10]).toEqual([10, 90]);
  });

  it('flows from one shape to the next, start of the line first', () => {
    const a: Pt[] = [[0, 0], [1, 0], [2, 0]];
    const b: Pt[] = [[0, 10], [1, 10], [2, 10]];
    expect(flow(a, b, 0)).toEqual(a);
    expect(flow(a, b, 1)).toEqual(b);
    const half = flow(a, b, 0.5);
    expect(half[0][1]).toBeGreaterThan(half[2][1]);
  });

  it('mixes colours and writes times', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('rgb(128,128,128)');
    expect(clock(112.9)).toBe('1:52');
  });
});

/** A canvas that only checks the numbers it is given. */
function checkingCanvas() {
  const bad: string[] = [];
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get: (o, key: string) => {
      if (key in o) return o[key];
      if (key.startsWith('create')) return () => ({ addColorStop: (at: number) => at >= 0 && at <= 1 || bad.push(`${key} stop ${at}`) });
      return (...args: unknown[]) => {
        if (args.some((x) => typeof x === 'number' && !Number.isFinite(x))) bad.push(`${key}(${args.join()})`);
        if (key === 'arc' && (args[2] as number) < 0) bad.push('arc radius < 0');
      };
    },
    set: (o, key: string, v) => {
      if (key === 'globalAlpha' && !(v >= 0 && v <= 1)) bad.push(`alpha ${v}`);
      o[key] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, bad };
}

describe.each(Object.entries(FILMS))('film of %s', (slug, film) => {
  const text = readFileSync(`src/content/lives/${slug}.md`, 'utf8');
  const person = frontMatter(text);

  it('is of a finished life and only shows years that were written', () => {
    expect(person.ended).toBe(true);
    expect(film.born).toBe(person.born);
    const ages = film.shots.flatMap((s) => (s.age === undefined ? [] : [s.age]));
    expect(ages).toEqual(ages.toSorted((a, b) => a - b));
    for (const age of ages) expect(yearAges(text)).toContain(age);
    expect(ages.at(-1)).toBe(Math.max(...yearAges(text)));
  });

  it('is one to three minutes long and counts up to the last age', () => {
    expect(filmLength(film)).toBeGreaterThan(60);
    expect(filmLength(film)).toBeLessThan(180);
    const starts = shotStarts(film);
    expect(shotAt(film, starts[3] + 1)).toEqual({ index: 3, local: 1 });
    expect(shotAt(film, 9999).index).toBe(film.shots.length - 1);
    expect(ageAt(film, 0)).toBeUndefined();
    expect(ageAt(film, starts.at(-1)! - 0.1)).toBe(film.shots.findLast((s) => s.age !== undefined)!.age);
  });

  it('draws every half second, wide and tall, with sound numbers', () => {
    const { ctx, bad } = checkingCanvas();
    for (let t = 0; t <= filmLength(film); t += 0.5) {
      drawFilm(ctx, film, t, 1600, 900);
      drawFilm(ctx, film, t, 800, 1000);
    }
    expect(bad.slice(0, 5)).toEqual([]);
    for (const s of film.shots) expect(resample(s.line(1, { hw: 500, hh: 625 }))).toHaveLength(POINTS);
  });

  it('has a score in order, inside the film', () => {
    const at = film.notes.map((n) => n.at);
    expect(at).toEqual(at.toSorted((a, b) => a - b));
    expect(at.at(-1)).toBeLessThan(filmLength(film));
  });
});
