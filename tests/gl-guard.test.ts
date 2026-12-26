import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FULL, HEAVY_KEY, LEAST, PROBE, ROOM, TOO_MUCH, canShow, guess, heavyList, isHeavy, nextWidth } from '../src/lib/gl-guard';
import { siteStorage } from '../src/lib/site-storage';

/** A device that needs `perMillion` milliseconds for a million points: every frame it is asked for, until it settles. */
function device(perMillion: number, most: number) {
  const cost = (w: number) => (w * w * perMillion) / 1e6;
  const frames = [cost(PROBE), cost(PROBE)];
  if (!canShow(frames[0]!)) return { frames, width: null };
  let width: number | null = Math.min(LEAST, most);
  for (let i = 0; i < 40; i++) {
    const ms = cost(width);
    frames.push(ms);
    const next = nextWidth(ms, width, most);
    if (next === null || next === width) return { frames, width: next };
    width = next;
  }
  return { frames, width: -1 };
}

describe('pictures worked out by the visitor’s device', () => {
  it('grows only while there is room, whatever the device', () => {
    for (const cost of [0.5, 2, 8, 20, 60, 150, 300, 450]) {
      const { frames, width } = device(cost, 780);
      expect(width, `${cost} ms a million`).not.toBe(-1);
      if (width === null) continue;
      expect(Math.max(...frames), `${cost}`).toBeLessThan(TOO_MUCH);
      const last = (width * width * cost) / 1e6;
      expect(last < ROOM || width === LEAST, `${cost}: ${last} ms at ${width}`).toBe(true);
    }
    expect(device(0.5, 780).width).toBe(780);
    expect(device(2, 200).width).toBe(200);
  });
  it('gives a device up before drawing anything long on it', () => {
    // 30 ms at the smallest size is the end; only the two probes have been drawn, a quarter as long
    const slow = device(500, 780);
    expect(slow.width).toBeNull();
    expect(slow.frames).toHaveLength(2);
    expect(Math.max(...slow.frames)).toBeLessThan(TOO_MUCH / 3);
    expect(guess(2, 100, 200)).toBe(8);
  });
  it('shrinks when it gets slower, and stops when the smallest is too much', () => {
    expect(nextWidth(FULL + 4, 700, 780)).toBeLessThan(700);
    expect(nextWidth(200, 700, 780)).toBe(350);
    expect(nextWidth(TOO_MUCH - 1, LEAST, 780)).toBe(LEAST);
    expect(nextWidth(TOO_MUCH + 1, LEAST, 780)).toBeNull();
  });
  it('remembers what was too heavy, where a visitor can delete it', () => {
    expect(heavyList(null)).toEqual([]);
    expect(heavyList('{oops')).toEqual([]);
    expect(heavyList('["umi:smoker",3]')).toEqual(['umi:smoker']);
    expect(isHeavy(['umi:smoker'], 'umi:smoker')).toBe(true);
    expect(isHeavy(['umi:smoker'], 'umi:cup')).toBe(false);
    expect(isHeavy(['umi:smoker', 'umi:cup'], 'uchuu:pan')).toBe(true);
    expect(siteStorage([HEAVY_KEY], []).reader).toEqual([HEAVY_KEY]);
  });
  it('has two doors, both timed: nothing else on the site asks for WebGL (after a change: node scripts/gl-quiet.mjs)', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|astro|js|mjs)$/.test(f));
    const doors = files.filter((f) => /getContext\(\s*['"`](webgl|experimental-webgl|webgpu)/.test(readFileSync(`src/${f}`, 'utf8')));
    // The films are printed by print.ts: it takes the GPU at the first `show`, which a press asks for, and times every print.
    expect(doors.toSorted()).toEqual(['lib/film/print.ts', 'scripts/live-gl.ts']);
    const page = readFileSync('src/pages/lives/[slug]/movie.astro', 'utf8');
    expect(page.match(/projector\.show\(/g)).toHaveLength(1);
    expect(page).toContain('if (started) projector.show(');
    expect(readFileSync('src/scripts/eiga.ts', 'utf8')).toContain('if (moving) projector?.show(');
    // The sums themselves are fetched when they are needed, not with the page
    for (const f of files.filter((x) => x.endsWith('.astro'))) expect(readFileSync(`src/${f}`, 'utf8'), f).not.toMatch(/^\s*import .*lib\/(zukan\/(umi-|mikuro-)?shader|damashie\/solid)'/m);
  });
});
