import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISTRICTS, PLACES } from '../src/lib/machi';
import { BALLS, FORGETFUL, LION_ROUND, SG_FIRST, SG_LAST, ballOf, drawShogatsu, eventOf, fukuOn, gateOf, sgDay, sgStyle } from '../src/lib/machi-shogatsu';

const gates = PLACES.flatMap((p) => gateOf(p, p.district.id) ?? []);

describe('町の正月', () => {
  it('counts on from December, by the function the page sends as text', () => {
    const sent = new Function(`return (${sgDay})`)() as typeof sgDay;
    expect([[12, 25], [12, 26], [12, 31], [1, 1], [1, 15], [1, 16], [2, 1], [11, 28]].map(([m, d]) => sent(m!, d!))).toEqual([0, 26, 31, 32, 46, 0, 0, 0]);
  });

  it('puts up pine on lucky days only, all of it before the last night, and takes it down on the 7th or the 8th', () => {
    const from = new Set(gates.map((g) => g.from));
    expect([...from].toSorted()).toEqual([26, 27, 28, 30]);
    // The first evening already shows some.
    expect(gates.filter((g) => g.from === 26).length).toBeGreaterThan(8);
    expect(gates.filter((g) => g.to > 38)).toHaveLength(1);
    expect(PLACES.some((p) => p.ref === FORGETFUL)).toBe(true);
    // Snowmen of a うそさがし are counted by the reader: nothing may stand before them.
    expect(gateOf({ ref: 'uso:yukidaruma' }, 'saka')).toBeUndefined();
  });

  it('draws every district with sound numbers, and shows each thing on some day', () => {
    const all = DISTRICTS.map((d) => drawShogatsu(d.id)).map((a) => a.base + a.lights).join('');
    expect(all).not.toMatch(/NaN|undefined|Infinity/);
    const css = sgStyle();
    for (const [, span] of all.matchAll(/class="sg (s\d+-\d+)/g)) expect(css).toContain(`.${span}`);
    expect(css.match(/data-sg=/g)).toHaveLength(SG_LAST - SG_FIRST + 1);
    expect(() => drawShogatsu('nai')).toThrow('nai');
  });

  it('hides by the hour what the day alone would show: the lion once stood in eight places at a time', () => {
    const css = readFileSync('src/styles/machi-shogatsu.css', 'utf8');
    for (const h of Object.keys(LION_ROUND)) expect(css).toContain(`.machi:not([data-hour='${h}']) .sg.sg-lion.h${h}`);
    for (const what of [/\.sg-lion\.h16 \{([^}]*)\}/, /\.sg-late \{([^}]*)\}/]) expect(what.exec(css)?.[1]).toContain('!important');
  });

  it('points only to districts there are, and to nothing on an ordinary day', () => {
    const ids = DISTRICTS.map((d) => d.id);
    for (const to of Object.values(LION_ROUND)) expect(ids).toContain(to);
    for (let day = SG_FIRST; day <= SG_LAST; day++) for (let h = 0; h < 24; h++) { const e = eventOf(day, h); if (e) expect(ids).toContain(e.district); }
    expect(eventOf(28, 11)?.words).toBe('きょうは、もちつき');
    expect(eventOf(28, 20)).toBeUndefined();
    expect(eventOf(34, 14)?.district).toBe('shotengai');
    expect(eventOf(0, 12)).toBeUndefined();
    expect(eventOf(32, 6)?.district).toBe('umi');
    expect(eventOf(32, 7)?.district).toBe('jinja');
    expect([eventOf(35, 17)?.district, eventOf(36, 10)?.district, eventOf(36, 18)]).toEqual(['shotengai', 'shotengai', undefined]);
  });

  it('the drum holds ten balls, and the style shuts the stand at the hours the script does', () => {
    expect(BALLS.reduce((n, b) => n + b.of, 0)).toBe(10);
    expect([0, 0.39, 0.4, 0.85, 0.95, 0.9999].map((r) => BALLS.indexOf(ballOf(r) as any))).toEqual([0, 0, 1, 4, 5, 5]);
    const shut = /\.machi:is\(([^)]*)\) \.sg\.sg-shop/.exec(readFileSync('src/styles/machi-shogatsu.css', 'utf8'))![1]!;
    for (let h = 0; h < 24; h++) expect(shut.includes(`'${h}'`), `${h}`).toBe(!fukuOn(36, h));
  });
});
