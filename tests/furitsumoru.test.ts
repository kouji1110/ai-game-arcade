import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 「降りつもる」: a number is a place of the town, and the same number is the same place on every device. */
const read = (path: string) => readFileSync(join(import.meta.dirname, '../public/art', path), 'utf8');
const run = (...files: string[]) => {
  const window: Record<string, any> = {};
  const context = vm.createContext({ window, console });
  for (const f of files) vm.runInContext(read(f), context);
  return window;
};

describe('降りつもる', () => {
  const { PLACES } = run('furitsumoru/things.js', 'furitsumoru/snow.js', 'furitsumoru/callers.js', 'furitsumoru/callers-town.js', 'furitsumoru/places.js');

  it('knows nine places, none of them twice', () => {
    expect(PLACES).toHaveLength(9);
    expect(new Set(PLACES.map((p: any) => p.name)).size).toBe(9);
  });

  it('never turns the bridge over: the left half is green and the right half blue', () => {
    expect(PLACES.find((p: any) => p.name === 'みどりと青の橋').flips).toBeFalsy();
  });

  it('has a left boot in every place, as the note says', () => {
    const source = read('furitsumoru/places.js');
    const parts = source.split(/\n {2}\/\/ -{10} \d /).slice(1);
    expect(parts).toHaveLength(9);
    for (const p of parts) expect(p, p.slice(0, 20)).toContain('lostBoot(S,');
  });

  it('answers in every place when its snow is brushed off', () => {
    const parts = read('furitsumoru/places.js').split(/\n {2}\/\/ -{10} \d /).slice(1);
    for (const p of parts) expect(p, p.slice(0, 20)).toContain('S.thanks(');
  });

  it('throws its dice only from the number', () => {
    for (const f of ['places.js', 'things.js', 'snow.js', 'callers.js', 'callers-town.js']) expect(read(`furitsumoru/${f}`), f).not.toContain('Math.random');
    // the clouds of a number are thrown after its place: who comes to visit must not use up a throw
    for (const f of ['callers.js', 'callers-town.js']) expect(read(`furitsumoru/${f}`), f).not.toMatch(/S\.(r|range|pick)\(/);
  });
});
