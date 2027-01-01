import { filmPlace, parseFilmMemory } from '../src/lib/film/memory';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { MARK_GAP, MARKS, planMarks } from '../src/lib/film/parade-marks';
import { ALL_FILMS as FILMS } from '../src/lib/film';
import { AMINATA_ENTER, AMINATA_MOVES, EDNA_ENTER, EDNA_MOVES, GILSON_MOVES, LUCIA_ENTER, LUCIA_MOVES, MINJUN_ENTER, MINJUN_MOVES, RAVI_ENTER, RAVI_MOVES, SEVIM_MOVES, THU_ENTER, THU_MOVES, TOMA_MOVES, TORIBIO_ENTER, TORIBIO_MOVES, WAGIH_MOVES, camAt, withNear } from '../src/lib/film/moves';
import { FLOW, POINTS, ageAt, captionAt, clock, drawFilm, filmLength, flow, mix, phrases, resample, shotAt, shotStarts, stillOf, type Pt } from '../src/lib/film/engine';
import { INKS } from '../src/lib/film/print';
import { leadAt, momentAt, paradeLength, paradeNotes, pickLines, planLeads, shortLine, standsAlone, stopAt, timeOfYear, walkEnd, walkingTag, type LineSource, type Parade, type Walker } from '../src/lib/film/parade';
import { drawParade, oklch } from '../src/lib/film/parade-draw';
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

  it('breaks captions between words only', () => {
    expect(phrases('宛先の分からない絵はがきを、父が持ち帰る。')).toEqual(['宛先の', '分からない', '絵はがきを、', '父が', '持ち', '帰る。']);
    expect(phrases('「どっちが前で、どっちが後ろか」')).toEqual(['「どっちが', '前で、', 'どっちが', '後ろか」']);
  });

  it('mixes colours and writes times', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('rgb(128,128,128)');
    expect(clock(112.9)).toBe('1:52');
  });
});

describe('near and far', () => {
  it('moves the camera in shots that exist, inside their time, never wider than the picture', () => {
    for (const [slug, moves] of [['aminata-diallo', AMINATA_MOVES], ['lucia-berti', LUCIA_MOVES], ['ravi-menon', RAVI_MOVES], ['park-minjun', MINJUN_MOVES], ['gilson-amaral', GILSON_MOVES], ['toma-kautu', TOMA_MOVES], ['sevim-arslan', SEVIM_MOVES], ['wagih-nassar', WAGIH_MOVES], ['edna-piercey', EDNA_MOVES], ['toribio-condori', TORIBIO_MOVES], ['nguyen-thi-thu', THU_MOVES]] as const)
      for (const [id, stops] of Object.entries(moves)) {
        const shot = FILMS[slug]!.shots.find((s) => s.id === id);
        expect(shot, id).toBeDefined();
        stops.forEach(([t, , , zoom], i) => {
          expect(t, id).toBeGreaterThan(i ? stops[i - 1]![0] : 0);
          expect(t, id).toBeLessThan(shot!.dur);
          expect(zoom, id).toBeGreaterThanOrEqual(1);
        });
        expect(camAt(stops, 0).zoom).toBe(stops[0]![3]);
        expect(camAt(stops, 99).x).toBe(stops.at(-1)![1]);
      }
  });
});

describe('a wide screen', () => {
  const wide = { hw: 889, hh: 500 };
  const upright = { hw: 500, hh: 640 };
  it('comes nearer than a phone held upright, in every film', () => {
    for (const f of Object.values(FILMS)) {
      const near = f.shots.filter((s) => (s.cam?.(3, wide).zoom ?? 0) > (s.cam?.(3, upright).zoom ?? 0) * 1.05);
      expect(near.length, f.slug).toBeGreaterThan(f.shots.length * 0.7);
    }
  });
  it('keeps the point of the table where it was in the picture', () => {
    const [shot] = withNear([{ ...FILMS['lucia-berti']!.shots[0]!, id: 'x', cam: () => ({ x: 40, y: 10, zoom: 1.1 }) }], { x: [1.3, 100, -90] });
    const c = shot!.cam!(2, wide);
    expect(c.zoom).toBeCloseTo(1.43);
    expect((100 - c.x) * c.zoom).toBeCloseTo((100 - 40) * 1.1);
    expect((-90 - c.y) * c.zoom).toBeCloseTo((-90 - 10) * 1.1);
  });
});

describe('from one scene to the next', () => {
  it('names only scenes that exist, and does not come from the same side every time', () => {
    for (const [slug, enter] of [['aminata-diallo', AMINATA_ENTER], ['lucia-berti', LUCIA_ENTER], ['ravi-menon', RAVI_ENTER], ['park-minjun', MINJUN_ENTER], ['edna-piercey', EDNA_ENTER], ['toribio-condori', TORIBIO_ENTER], ['nguyen-thi-thu', THU_ENTER]] as const)
      for (const [id, from] of Object.entries(enter)) expect(FILMS[slug]!.shots.find((s) => s.id === id)?.enter, `${slug} ${id}`).toEqual(from);
    // Only the film whose camera never leaves the yard stays where it is.
    for (const f of Object.values(FILMS)) {
      if (f.shots.every((s) => s.stays)) expect(f.shots.every((s) => String(s.enter) === '0,0'), f.slug).toBe(true);
      else expect(new Set(f.shots.map((s) => String(s.enter))).size, f.slug).toBeGreaterThanOrEqual(3);
    }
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
        if (key === 'measureText') return { width: 100 };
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

  it('is one to three and a half minutes long and counts up to the last age', () => {
    expect(filmLength(film)).toBeGreaterThan(60);
    expect(filmLength(film)).toBeLessThan(210);
    const starts = shotStarts(film);
    expect(shotAt(film, starts[3] + 1).index).toBe(3);
    expect(shotAt(film, starts[3] + 1).local).toBeCloseTo(1);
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

  it('shows each scene in the list by its face, or late, when all of it is drawn', () => {
    for (const s of film.shots) {
      const at = stillOf(s);
      expect(at, s.id).toBeGreaterThan(FLOW);
      expect(at, s.id).toBeLessThan(s.dur);
      const face = s.close?.[0];
      if (face) expect(at >= face.from && at < face.to, s.id).toBe(true);
    }
  });

  it('cuts to a face only after the line has arrived, one at a time, and comes back before the shot ends', () => {
    for (const s of film.shots) (s.close ?? []).forEach((c, i, all) => {
      expect(c.from, s.id).toBeGreaterThan(i ? all[i - 1]!.to : FLOW);
      expect(c.to - c.from, s.id).toBeGreaterThan(1.4);
      expect(c.to, s.id).toBeLessThan(s.dur - 0.5);
    });
  });

  it('has a score in order, inside the film', () => {
    const at = film.notes.map((n) => n.at);
    expect(at).toEqual(at.toSorted((a, b) => a - b));
    expect(at.at(-1)).toBeLessThan(filmLength(film));
  });
});

describe.each(Object.entries(FILMS))('captions of the film of %s', (slug, film) => {
  const letters = (s: (typeof film.shots)[number]) => [...s.caption.replace('\n', '')].length;
  it('leave time to look: at most four letters and a half a second, three and a half over the film, and scenes without a word', () => {
    for (const s of film.shots) expect(letters(s) / s.dur, s.id).toBeLessThanOrEqual(4.5);
    expect(film.shots.reduce((n, s) => n + letters(s), 0) / filmLength(film)).toBeLessThanOrEqual(3.5);
    // Two scenes or more say nothing; the list under the film tells them.
    const silent = film.shots.filter((s) => s.age !== undefined && !s.caption);
    expect(silent.length).toBeGreaterThanOrEqual(2);
    for (const s of film.shots) expect(Boolean(s.silent), s.id).toBe(silent.includes(s));
  });

  it('are gone before the scene ends, after they could be read', () => {
    for (const s of film.shots) {
      if (!s.caption) continue;
      expect(captionAt(s, 2.4), s.id).toBe(1);
      expect(captionAt(s, Math.min(s.dur - 0.5, 2.2 + letters(s) / 5)), s.id).toBeCloseTo(1);
      expect(captionAt(s, s.dur), s.id).toBe(0);
    }
  });

  it('is printed in inks of its own', () => {
    expect(INKS[film.slug]).toBeDefined();
    // Its finished pictures: node scripts/film-kao.mjs
    for (const s of film.shots) if (s.age !== undefined) expect(existsSync(`public/films/scenes/${slug}/${s.id}.jpg`), s.id).toBe(true);
    expect(existsSync(`public/films/tall-${slug}.jpg`)).toBe(true);
  });
});

describe('みんなの一生、早送り', () => {
  const who = (id: string, born: number, upTo: number, ended = false): Walker => ({ id, short: id, born, upTo, ended, hue: born % 360 });
  const [a, b, c] = [who('a', 1950, 40, true), who('b', 1970, 30), who('c', 2010, 25)];
  const source = (walker: Walker, mention?: { age: number; id: string }): LineSource => ({
    walker,
    years: Array.from({ length: walker.upTo + 1 }, (_, age) => ({
      age,
      scene: false,
      events: [{ text: `${walker.id}の${age}歳の年に、こんなことがあった。`, mentions: mention?.age === age ? [mention.id] : [] }],
    })),
  });
  const lines = pickLines([source(a), source(b, { age: 14, id: 'a' }), source(c, { age: 3, id: 'a' })], 1950, 2035, planLeads([a, b, c], 'a'));
  // Every kind of picture, all in one life.
  const stand = [...new Set(MARKS.map((m) => m.kind))].map((kind, i) => ({ id: 'a', age: i * 2, kind, label: kind, word: '' }));
  const parade: Parade = { from: 1950, to: 2035, now: 2026, walkers: [a, b, c], leads: planLeads([a, b, c], 'a'), marks: planMarks([a, b, c], stand), lines };

  it('cuts a line at a full stop, not inside a quote, and drops ones too short or too long', () => {
    expect(shortLine('父は「帰れ。もう来るな」と言って、戸をしめた。次の日、父はまた戸を開けて、同じことを、同じ声で、もう一度言った。')).toBe('父は「帰れ。もう来るな」と言って、戸をしめた。');
    expect(shortLine('雪がふる。')).toBeUndefined();
    expect(shortLine(`${'あ'.repeat(60)}。`)).toBeUndefined();
  });

  it('keeps each line up long enough to read, and shows births, meetings and the end of a life', () => {
    for (const [i, l] of lines.entries()) if (i) expect(l.year - lines[i - 1].year).toBeGreaterThanOrEqual(3);
    expect(lines[0]).toMatchObject({ year: 1950, id: 'a', age: 0 });
    expect(lines.find((l) => l.year === 1984)).toMatchObject({ id: 'b', with: ['a'] });
    expect(lines.some((l) => l.id === 'a' && l.age === 40)).toBe(true);
    // Nobody is met on the road after they are gone.
    expect(lines.filter((l) => l.year > 1990).every((l) => l.with.length === 0)).toBe(true);
  });

  it('gives someone to follow, and hands over when that life stops', () => {
    expect(parade.leads.map((l) => l.id)).toEqual(['a', 'b']);
    expect(planLeads([a, b, c], 'b').map((l) => l.id)).toEqual(['b']);
    expect(leadAt(parade.leads, 1949)).toBeUndefined();
    expect(leadAt(parade.leads, 1980)).toBe('a');
    expect(leadAt(parade.leads, 1995)).toBe('b');
    const led = lines.filter((l) => l.id === leadAt(parade.leads, l.year + 0.5) && l.year < 2001);
    expect(led.length).toBeGreaterThanOrEqual(lines.filter((l) => l.year < 2001).length / 2 - 1);
  });

  it('leaves out lines that lean on the one before', () => {
    expect(standsAlone('セヴィムはそれをまねて、子犬に名前をつける。')).toBe(false);
    expect(standsAlone('同じ月、大きな橋がかかる。')).toBe(false);
    expect(standsAlone('父が船を買う。その船で島へ渡る。')).toBe(true);
    expect(standsAlone('母は「それはだめ」と言った。')).toBe(true);
  });

  it('walks every year once, then visits everyone on the way back', () => {
    expect(momentAt(parade, 0).phase).toBe('title');
    expect(Math.floor(momentAt(parade, timeOfYear(parade, 1984) + 0.1).at)).toBe(1984);
    let at = Infinity;
    for (let t = walkEnd(parade); t < paradeLength(parade); t += 0.1) {
      const m = momentAt(parade, t);
      expect(m.at).toBeLessThanOrEqual(at + 1e-9);
      at = m.at;
    }
    expect(at).toBeCloseTo(stopAt(a));
    expect(momentAt(parade, paradeLength(parade)).phase).toBe('end');
  });

  it('never shows one person at two ages at once', () => {
    expect(walkingTag('a', 'a', 17.4, { id: 'a', age: 16 })).toBe('a');
    expect(walkingTag('a', 'a', 16.9, { id: 'a', age: 16 })).toBe('a 16歳');
    expect(walkingTag('a', 'a', 17.4, { id: 'b', age: 3 })).toBe('a 17歳');
    expect(walkingTag('a', 'a', 17.4)).toBe('a 17歳');
  });

  it('draws every half second, wide and tall, with sound numbers', () => {
    const { ctx, bad } = checkingCanvas();
    for (let t = 0; t <= paradeLength(parade); t += 0.5) {
      drawParade(ctx, parade, t, 1600, 900, 'sans-serif');
      drawParade(ctx, parade, t, 800, 1000, 'sans-serif', 2);
    }
    expect(bad.slice(0, 5)).toEqual([]);
    expect(oklch(1, 0, 0)).toBe('#ffffff');
  });

  it('only stands up things that are written in that year of the life', () => {
    for (const m of MARKS) {
      const person = parse(readFileSync(`src/content/lives/${m.id}.md`, 'utf8').split(/^---$/m)[1]) as { years: { age: number; events: string[] }[] };
      expect(person.years.find((y) => y.age === m.age)?.events.join(''), `${m.id} ${m.age}`).toContain(m.word);
    }
  });

  it('keeps things apart, and leaves out years that are not written yet', () => {
    const plan = (id: string, age: number) => ({ id, age, kind: 'crane' as const, label: 'x', word: '' });
    const marks = planMarks([a, b], [plan('b', 1), plan('a', 20), plan('a', 21), plan('b', 31), plan('nobody', 1)]);
    expect(marks.map((m) => [m.id, m.age])).toEqual([['a', 20], ['a', 21], ['b', 1]]);
    for (const [i, m] of marks.entries()) if (i) expect(m.at - marks[i - 1].at).toBeGreaterThanOrEqual(MARK_GAP - 1e-9);
  });

  it('has music in order, thicker while more people walk', () => {
    const notes = paradeNotes(parade);
    const at = notes.map((n) => n.at);
    expect(at).toEqual(at.toSorted((x, y) => x - y));
    expect(at.at(-1)).toBeLessThan(paradeLength(parade));
    const plucks = (year: number) => notes.filter((n) => n.kind === 'pluck' && n.at >= timeOfYear(parade, year) && n.at < timeOfYear(parade, year + 1)).length;
    expect(plucks(1955)).toBe(1);
    expect(plucks(1980)).toBe(2);
  });
});

describe('what a film page remembers', () => {
  it('goes on a little before the stop, and from the start when hardly begun or nearly over', () => {
    expect(filmPlace(60, 178)).toBe(58);
    expect(filmPlace(3, 178)).toBe(0);
    expect(filmPlace(175, 178)).toBe(0);
  });

  it('reads back what was kept, and survives rubbish', () => {
    expect(parseFilmMemory('{"muted":true,"at":{"a":12.5,"b":0,"c":"x"}}')).toEqual({ muted: true, plain: false, at: { a: 12.5 } });
    for (const raw of [null, '', 'null', '3', '{']) expect(parseFilmMemory(raw)).toEqual({ muted: false, plain: false, at: {} });
  });
});
