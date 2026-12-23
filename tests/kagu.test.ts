import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ROUTE, PRESETS, advice, clampNumber, contacts, defaultState, free, fromQuery, hold, judge, motion, passes, plan,
  search, shortfall, spare, toQuery, walls, type Hold, type Route, type Size,
} from '../src/lib/kagu';

const route = (patch: (r: Route) => void = () => {}): Route => {
  const r = structuredClone(DEFAULT_ROUTE);
  patch(r);
  return r;
};
const only = (id: 'door' | 'corner' | 'room', r = route()) => {
  for (const k of ['door', 'corner', 'room'] as const) r[k].on = k === id;
  return r;
};

/** The longest w-wide rectangle that can turn an L corner of widths a and b. */
function longest(a: number, b: number, w: number): number {
  let min = Infinity;
  for (let t = 0.001; t < Math.PI / 2; t += 0.001) min = Math.min(min, (a * Math.cos(t) + b * Math.sin(t) - w) / (Math.sin(t) * Math.cos(t)));
  return min;
}

describe('the L corner', () => {
  it.each([
    [85, 85, 20],
    [85, 85, 45],
    [85, 120, 30],
    [110, 80, 40],
    [130, 130, 60],
  ])('agrees with the formula for corridors %i and %i, width %i', (a, b, w) => {
    const r = route((x) => Object.assign(x.corner, { before: a, after: b }));
    const max = longest(a, b, w);
    expect(search('corner', r, max - 3, w).pass).toBe(true);
    expect(search('corner', r, max + 3, w).pass).toBe(false);
  });

  it('knows what goes through without turning', () => {
    const r = route((x) => Object.assign(x.corner, { before: 90, after: 200 }));
    expect(passes('corner', r, hold({ w: 180, d: 88, h: 50 }, 'up'))).toBe(true);
    expect(passes('corner', r, hold({ w: 180, d: 95, h: 50 }, 'up'))).toBe(false);
  });
});

describe('doors', () => {
  const r = route();
  const box = (w: number): Hold => hold({ w, d: w, h: 100 }, 'up');
  it('counts less than 3cm of play as ぎりぎり', () => {
    expect(judge('door', r, box(75))).toBe('ok');
    expect(judge('door', r, box(76))).toBe('tight');
    expect(judge('door', r, box(79))).toBe('no');
    expect(spare('door', r, box(70))).toBe(8);
  });
  it('lets a long thin piece turn into the room, and stops a fat one', () => {
    expect(passes('room', r, hold({ w: 140, d: 25, h: 100 }, 'up'))).toBe(true);
    expect(passes('room', r, hold({ w: 200, d: 60, h: 100 }, 'up'))).toBe(false);
  });
});

describe('the animation path', () => {
  const cases: [string, Size][] = [
    ['corner', { w: 140, d: 25, h: 100 }],
    ['room', { w: 90, d: 30, h: 100 }],
    ['corner', { w: 200, d: 60, h: 100 }],
    ['room', { w: 180, d: 70, h: 100 }],
  ];
  it.each(cases)('never crosses a wall (%s %o)', (id, size) => {
    const h = hold(size, 'up');
    const step = id as 'corner' | 'room';
    const { frames, marks } = motion(step, route(), h);
    expect(frames.length).toBeGreaterThan(5);
    for (const p of frames) expect(free(p, h.long - 0.05, h.short - 0.05, walls(step, route()))).toBe(true);
    expect(marks.length > 0).toBe(!passes(step, route(), h));
  });
  it('marks the jambs when the piece is wider than the door', () => {
    expect(motion('door', route(), hold({ w: 90, d: 90, h: 90 }, 'up')).marks).toHaveLength(2);
    expect(motion('door', route(), hold({ w: 60, d: 60, h: 90 }, 'up')).marks).toHaveLength(0);
    expect(contacts([0, 0, 0], 10, 10, walls('door', route()))).toEqual([]);
  });
  it('stops at the start when it is too tall or wider than the corridor', () => {
    for (const size of [{ w: 100, d: 100, h: 100 }, { w: 40, d: 40, h: 300 }]) {
      expect(motion('corner', route(), hold(size, 'up')).frames).toHaveLength(21);
      expect(motion('room', route(), hold(size, 'up')).frames).toHaveLength(21);
    }
  });
});

describe('the whole way', () => {
  it('stands a long piece up only where it has to', () => {
    const p = plan({ w: 180, d: 75, h: 70 }, route(), false);
    expect(p.verdict).not.toBe('no');
    expect(p.steps.map((s) => s.hold.orient)).toContain('end');
  });
  it('keeps the refrigerator upright', () => {
    const p = plan(PRESETS.find((x) => x.id === 'fridge')!.size, route(), true);
    expect(p.steps.every((s) => s.hold.orient === 'up')).toBe(true);
  });
  it('says how many cm are missing', () => {
    const size = { w: 200, d: 90, h: 80 };
    expect(plan(size, only('door'), false).verdict).toBe('no');
    expect(shortfall(size, only('door'), false)).toEqual({ d: 12, h: 2 });
    const a = advice(size, only('door'), false);
    expect(a.short).toEqual({ edge: 'h', cm: 2 });
    expect(a.tips.join()).toContain('78cm以下');
    expect(a.at.door).toEqual({ edge: 'h', cm: 2 });
  });
  it('suggests laying it down, or says nothing single helps', () => {
    expect(advice({ w: 70, d: 70, h: 200 }, only('door'), true).tips.join()).toContain('ねかせて');
    expect(advice({ w: 300, d: 300, h: 300 }, only('door'), false).tips.join()).toContain('お店に相談');
  });
});

describe('the link', () => {
  it('round-trips', () => {
    const s = defaultState();
    s.kind = 'sofa';
    s.size = { w: 201.5, d: 90, h: 80 };
    s.route.corner.on = false;
    s.route.room.width = 80;
    const back = fromQuery(toQuery(s));
    expect(back.size).toEqual(s.size);
    expect(back.route.corner.on).toBe(false);
    expect(back.route.room.width).toBe(80);
    expect(back.kind).toBe('sofa');
  });
  it('ignores what it cannot read', () => {
    expect(fromQuery('s=axbxc&a=1&k=nothing')).toEqual(defaultState());
    expect(fromQuery('k=fridge&a=0&c=0').upright).toBe(true);
    expect(clampNumber('８０cm', { min: 1, max: 350 })).toBe(80);
    expect(clampNumber('', { min: 1, max: 350 })).toBeNull();
    expect(clampNumber('9999', { min: 1, max: 350 })).toBe(350);
  });
});
