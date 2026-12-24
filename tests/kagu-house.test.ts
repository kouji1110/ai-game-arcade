import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTE, PRESETS, corners, motion, plan, type Route } from '../src/lib/kagu';
import { house, legs, type Rect } from '../src/lib/kagu-house';

const ways: [string, (r: Route) => void][] = [
  ['all three', () => {}],
  ['no corner', (r) => { r.corner.on = false; }],
  ['no front door', (r) => { r.door.on = false; }],
  ['no room door', (r) => { r.room.on = false; }],
  ['only the front door', (r) => { r.corner.on = r.room.on = false; }],
  ['only the room door', (r) => { r.corner.on = r.door.on = false; }],
  ['corridors of two widths', (r) => { r.corner.after = 120; r.room.corridor = 80; }],
  ['a wide house', (r) => { r.door.width = 160; r.corner.before = 180; r.corner.after = 170; r.room.corridor = 170; r.room.width = 160; }],
];

describe('the house of the furniture tool', () => {
  it.each(ways)('%s: the piece never leaves the floors, and the road has no jump', (_, patch) => {
    const route = structuredClone(DEFAULT_ROUTE);
    patch(route);
    for (const p of PRESETS) {
      const { steps } = plan(p.size, route, p.upright);
      const motions = steps.map((s) => motion(s.id, route, s.hold));
      const h = house(route, steps, motions);
      const road = legs(h, steps, motions);
      const floors: Rect[] = [...h.rooms.filter((r) => r.kind === 'hall' || r.kind === 'goal').map((r) => r.at), ...h.gaps.map((g) => g.at)];
      if (h.front !== null) floors.push([-9999, h.front, 9999, 9999]);
      road.forEach((leg, i) => {
        for (const f of leg.frames) {
          // Half a cm less than the piece: a corner may touch a wall.
          for (const [x, y] of corners(f, leg.step.hold.long - 1, leg.step.hold.short - 1)) {
            const on = floors.some(([x0, y0, x1, y1]) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1);
            expect(on, `${p.id} ${leg.step.id} (${Math.round(x)}, ${Math.round(y)})`).toBe(true);
            expect(x > h.box[0] - 1 && x < h.box[2] + 1 && y > h.box[1] - 1 && y < h.box[3] + 1, `${p.id} is seen`).toBe(true);
          }
        }
        if (i && road[i - 1]!.step.verdict !== 'no') expect(leg.frames[0]).toEqual(road[i - 1]!.frames.at(-1));
      });
      // The decoration never lies over the way.
      for (const r of h.rooms.filter((q) => q.kind !== 'hall' && q.kind !== 'goal'))
        for (const [x0, y0, x1, y1] of floors.slice(0, h.front === null ? undefined : -1))
          expect(r.at[0] >= x1 || r.at[2] <= x0 || r.at[1] >= y1 || r.at[3] <= y0, `${r.kind} ${r.at.map(Math.round)}`).toBe(true);
    }
  }, 40000);
});
