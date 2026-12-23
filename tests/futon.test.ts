import { describe, expect, it } from 'vitest';
import {
  BABY_GAP,
  FUTON,
  crossings,
  defaultState,
  depth,
  fits,
  furnitureRect,
  fromQuery,
  largest,
  roomOf,
  roomSize,
  solve,
  tips,
  toQuery,
  walk,
  type Counts,
  type Layout,
  type Room,
  type Slot,
} from '../src/lib/futon';

const room = (jo: 4.5 | 6 | 8 | 10, more: Partial<Room> = {}): Room => ({
  ...roomSize(jo, 'edo'),
  door: { side: 'bottom', spot: 2 },
  furniture: [],
  ...more,
});
const counts = (a: number, k = 0, b = 0): Counts => ({ a, k, b });

function check(r: Room, layout: Layout, overlap = 0) {
  const blocks = r.furniture.map((f) => furnitureRect(r, f));
  layout.slots.forEach((s, i) => {
    expect(Math.min(s.x, s.y)).toBeGreaterThanOrEqual(0);
    expect(s.x + s.w).toBeLessThanOrEqual(r.w + 0.01);
    expect(s.y + s.h).toBeLessThanOrEqual(r.h + 0.01);
    expect([s.w, s.h].sort((a, b) => a - b)).toEqual([FUTON[s.kind].w, FUTON[s.kind].l]);
    for (const block of blocks) expect(depth(s, block)).toBeLessThanOrEqual(0.01);
    for (const t of layout.slots.slice(i + 1)) {
      const baby = s.kind === 'b' || t.kind === 'b';
      expect(depth(s, t)).toBeLessThanOrEqual(baby ? -BABY_GAP + 0.01 : overlap + 0.01);
    }
  });
}

describe('布団の置き方', () => {
  it('6畳・江戸間は、おとな3人まで。4.5畳は2人', () => {
    expect(roomSize(6, 'edo')).toEqual({ w: 261, h: 352 });
    expect(fits(room(6), counts(3))).toBe(true);
    expect(fits(room(6), counts(4))).toBe(false);
    expect(largest(room(4.5), counts(4))).toEqual(counts(2));
  });

  it('はじめの部屋（おとな2・子ども2）は入り、どの置き方も部屋から出ず、重ならない', () => {
    const state = defaultState();
    const r = roomOf(state);
    const solved = solve({ room: r, counts: state.counts, overlap: false });
    expect(solved.counts).toEqual(state.counts);
    expect(solved.layouts.length).toBeGreaterThan(1);
    for (const layout of solved.layouts) check(r, layout);
  });

  it('赤ちゃんの布団ははなし、家具はよける', () => {
    const r = room(8, { furniture: [{ side: 'top', spot: 0, w: 120, d: 45 }] });
    const solved = solve({ room: r, counts: counts(2, 1, 1), overlap: false });
    expect(solved.counts).toEqual(counts(2, 1, 1));
    for (const layout of solved.layouts) check(r, layout);
  });

  it('入らないときは、入る人数と、足りない長さを言う', () => {
    const r = room(6);
    expect(solve({ room: r, counts: counts(4), overlap: false }).counts).toEqual(counts(3));
    expect(tips({ room: r, counts: counts(4), overlap: false }).join('')).toContain('部屋の横が、あと39cm広ければ入ります。');
    expect(fits({ ...r, w: r.w + 39 }, counts(4))).toBe(true);
    expect(tips({ room: r, counts: counts(3), overlap: false })).toEqual([]);
  });

  it('少し重ねるのは10cmまで', () => {
    const r: Room = { ...room(6), w: 290, h: 200 };
    expect(fits(r, counts(3))).toBe(false);
    const solved = solve({ room: r, counts: counts(3), overlap: true });
    expect(solved.counts).toEqual(counts(3));
    for (const layout of solved.layouts) check(r, layout, 10);
  });
});

describe('夜中にまたぐ人', () => {
  // 入口は下の左。下から順に、入口をふさぐ布団が2枚ならぶ細長い部屋。
  const hall: Room = { w: 100, h: 600, door: { side: 'bottom', spot: 1 }, furniture: [] };
  const slot = (y: number): Slot => ({ x: 0, y, w: 100, h: 200, kind: 'a', axis: 'y', meet: -1 });
  const slots = [slot(0), slot(200), slot(400)];

  it('奥の人ほど多くまたぐ', () => {
    expect(crossings(hall, slots)).toEqual([2, 1, 0]);
    expect(walk(hall, slots, 0)!.over).toEqual([1, 2]);
  });

  it('30cm以上のすき間があれば、またがずに歩ける', () => {
    const wide = { ...hall, w: 130 };
    expect(crossings(wide, slots)).toEqual([0, 0, 0]);
    expect(crossings({ ...hall, w: 120 }, slots)).toEqual([2, 1, 0]);
  });

  it('「へらす」と、まず並べた形より少なくなる。よく起きる人はいちばん少ない布団へ', () => {
    const state = defaultState();
    const r = roomOf(state);
    const usual = solve({ room: r, counts: state.counts, overlap: false }).layouts[0]!;
    const fewer = solve({ room: r, counts: state.counts, overlap: false, fewer: true });
    expect(usual.total).toBeGreaterThan(0);
    expect(fewer.layouts[0]!.total).toBe(fewer.least);
    expect(fewer.layouts[0]!.total).toBeLessThan(usual.total);
    const night = solve({ room: r, counts: state.counts, overlap: false, restless: 'a2' });
    const mine = night.people.findIndex((p) => p.id === 'a2');
    expect(night.layouts[0]!.cross[mine]).toBe(Math.min(...night.layouts[0]!.cross));
  });
});

describe('リンクと保存', () => {
  it('入れた内容がそのまま戻り、おかしな値は丸める', () => {
    const state = { ...defaultState(), jo: 0 as const, w: 300, h: 400, restless: 'a2', overlap: true, head: 2 as const };
    state.furniture = [{ side: 'left', spot: 1, w: 90, d: 40 }];
    expect(fromQuery(toQuery(state))).toEqual(state);
    expect(fromQuery('?p=99.x.2&size=1x9999&door=up.7').counts).toEqual(counts(8, 0, 2));
  });
});
