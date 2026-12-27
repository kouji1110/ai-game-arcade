import { describe, expect, it } from 'vitest';
import * as L from '../public/play/hiza-neko/logic.js';
import { STAGES } from '../public/play/hiza-neko/stages.js';

/* A hand that plays: every stage can be done, and only by what the stage is about. */
type Spot = [number, number];
type Game = any;
const start = (id: string, light = 1): Game => L.open(STAGES.find((s: any) => s.id === id), light);
const at = (g: Game, id: string): Spot => [L.find(g, id).x, L.find(g, id).y];
const wait = (g: Game, s: number) => {
  for (let i = 0; i < s * 60 && !g.over; i++) L.step(g);
};
/** Presses at the first point and draws through the others, v units a second. */
function drag(g: Game, way: Spot[], v: number) {
  L.press(g, { x: way[0]![0], y: way[0]![1] });
  wait(g, 0.05);
  for (let i = 1; i < way.length; i++) {
    const [ax, ay] = way[i - 1]!;
    const [bx, by] = way[i]!;
    const n = Math.max(1, Math.round((Math.hypot(bx - ax, by - ay) / v) * 60));
    for (let k = 1; k <= n && !g.over; k++) {
      L.move(g, { x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n });
      L.step(g);
    }
  }
  wait(g, 0.15);
  L.lift(g);
  if (!g.over) L.step(g);
}
const tap = (g: Game, id: string) => drag(g, [at(g, id), at(g, id)], 100);
function pet(g: Game, s: number) {
  const c = L.catOf(g);
  L.press(g, { x: c.x - 15, y: c.y });
  for (let i = 0; i < s * 60 && !g.over; i++) {
    L.move(g, { x: c.x + Math.sin(i / 6) * 18, y: c.y });
    L.step(g);
  }
  L.lift(g);
}
/** Pulls the cord, again and again, from as far as the arm comes. */
function haul(g: Game, v: number) {
  for (let i = 0; i < 9 && !g.over; i++) {
    const near = g.cords[0].pts.filter((p: any) => Math.hypot(p.x - 180, p.y - 482) < 186);
    const far = near.sort((a: any, b: any) => Math.hypot(b.x - 180, b.y - 482) - Math.hypot(a.x - 180, a.y - 482))[0];
    drag(g, [[far.x, far.y], [180, 480]], v);
  }
}

describe('ひざにねこがいるので', () => {
  it('みかん: the paper brings it, the bare hand does not reach', () => {
    const g = start('mikan');
    expect(L.press(g, { x: at(g, 'mikan')[0], y: at(g, 'mikan')[1] })).toBe('short');
    L.lift(g);
    drag(g, [[180, 345], [180, 470]], 160);
    drag(g, [at(g, 'mikan'), [180, 400]], 160);
    expect(g.over).toBe('done');
  });
  it('リモコン: with the back scratcher, round the can', () => {
    const quiet = start('remote');
    tap(quiet, 'mago');
    expect(quiet.tool).toBe('mago');
    drag(quiet, [at(quiet, 'remote'), [280, 300], [200, 384]], 150);
    const loud = start('remote');
    tap(loud, 'mago');
    drag(loud, [at(loud, 'remote'), [180, 384]], 250);
    expect([quiet.over, loud.over]).toEqual(['done', 'done']);
    expect(quiet.most).toBeLessThan(loud.most);
  });
  it('スマホ: comes on its cord round the pot', () => {
    const g = start('phone');
    tap(g, 'mago');
    drag(g, [at(g, 'suzu'), [60, 250]], 20);
    haul(g, 130);
    expect(g.over).toBe('done');
  });
  it('スマホ: a held cord names the pot it runs round, and the thing says when the hand reaches it', () => {
    const g = start('phone');
    expect([L.caught(g).length, L.atHand(g)]).toEqual([0, false]);
    tap(g, 'mago');
    drag(g, [at(g, 'suzu'), [60, 250]], 20);
    const seen = new Set<string>();
    for (let n = 0; n < 8 && !L.atHand(g); n++) {
      const pts = g.cords[0].pts;
      const p = pts.findLast((q: any) => (L.under(g, q) as any).cord !== undefined && Math.hypot(q.x - L.SEAT.x, q.y - L.SEAT.y) < 260)!;
      L.press(g, { ...p });
      L.move(g, { x: 270, y: 470 });
      for (let i = 0; i < 40 && !g.over; i++) {
        L.step(g);
        for (const f of L.caught(g)) seen.add(f.k);
        g.stir = 0;
      }
      L.lift(g);
      for (let i = 0; i < 20; i++) L.step(g);
    }
    expect(seen.has('pot')).toBe(true);
    expect(L.atHand(g)).toBe(true);
  });
  it('新聞: pulled away at once the vase stays, slowly it comes along and falls', () => {
    const quick = start('shinbun');
    drag(quick, [[180, 320], [180, 490]], 1500);
    const slow = start('shinbun');
    drag(slow, [[180, 320], [180, 480]], 60);
    expect([quick.over, slow.over]).toEqual(['done', 'broken']);
  });
  it('お茶: one book at a time, and no wave in the cup', () => {
    const g = start('tea');
    for (const b of ['hon', 'hon2', 'hon3']) drag(g, [at(g, b), [300, at(g, b)[1] + 60]], 60);
    pet(g, 2);
    drag(g, [[126, 350], [170, 470]], 60);
    drag(g, [at(g, 'tea'), [180, 400]], 60);
    expect(g.over).toBe('done');
    expect(L.find(g, 'tea').water).toBeGreaterThan(0.9);
  });
  it('本: the robot only comes when the box is out of its way, and has to be stopped', () => {
    const shut = start('robo');
    tap(shut, 'switch');
    wait(shut, 60);
    expect(shut.over).toBeNull();
    expect(at(shut, 'robo')[1]).toBeLessThan(200);
    const bump = start('robo');
    tap(bump, 'mago');
    drag(bump, [at(bump, 'hako'), [230, 260]], 100);
    tap(bump, 'switch');
    wait(bump, 40);
    expect(bump.events.some((e: any) => e.kind === 'bump')).toBe(true);
    const g = start('robo');
    tap(g, 'mago');
    drag(g, [at(g, 'hako'), [230, 260]], 100);
    tap(g, 'switch');
    while (!g.over && at(g, 'robo')[1] < 420 && g.t < 60) L.step(g);
    tap(g, 'switch');
    drag(g, [at(g, 'hon'), [200, 410]], 100);
    expect(g.over).toBe('done');
  });
  it('かん: one stick fetches the other', () => {
    const g = start('kan');
    tap(g, 'mago');
    expect(L.press(g, { x: 240, y: 150 })).toBe('short');
    L.lift(g);
    drag(g, [[84, 270], [110, 440]], 100);
    tap(g, 'houki');
    expect(g.tool).toBe('houki');
    drag(g, [at(g, 'suzu'), [330, 390]], 20);
    drag(g, [at(g, 'can'), [60, 330]], 20);
    for (let i = 0; i < 6 && !g.over; i++) {
      drag(g, [[240, 150 + i * 46], [210, 240 + i * 46]], 50);
      if (!g.over) pet(g, 1.5);
    }
    if (!g.over) drag(g, [at(g, 'kan'), [180, 400]], 60);
    expect(g.over).toBe('done');
  });
  it('トイレ: the cat goes on the blanket, slowly', () => {
    const go = (v: number) => {
      const g = start('neko');
      drag(g, [at(g, 'suzu'), [210, 380], [60, 400]], 20);
      drag(g, [at(g, 'can'), [120, 330]], 20);
      drag(g, [[238, 440], [326, 346]], v);
      wait(g, 0.2);
      return g;
    };
    expect(go(20).over).toBe('done');
    expect(go(70).over).toBe('awake');
  });
  it('a hurried hand wakes the cat, petting calms it, too much of it does not', () => {
    const g = start('mikan');
    g.stir = 0.6;
    pet(g, 2);
    expect(g.stir).toBeLessThan(0.2);
    pet(g, 7);
    expect(g.over).toBe('awake');
    const lean = start('mikan');
    L.press(lean, { x: 20, y: 380 });
    wait(lean, 9);
    expect(lean.over).toBe('awake');
  });
});

it('a flick that is over before the arm is there still pulls the paper away', () => {
  const g = start('shinbun');
  L.press(g, { x: 180, y: 320 });
  for (let i = 1; i <= 3; i++) {
    L.move(g, { x: 180, y: 320 + i * 56 });
    L.step(g);
  }
  L.lift(g);
  wait(g, 0.5);
  expect(g.over).toBe('done');
  expect(at(g, 'kabin')[1]).toBeLessThan(270);
});

describe('起きる前から', () => {
  it('goes back to before the last pull, the books still out of the way, and the same hand does the same', () => {
    const g = start('tea');
    for (const b of ['hon', 'hon2', 'hon3']) drag(g, [at(g, b), [300, at(g, b)[1] + 60]], 60);
    pet(g, 2);
    g.stir = 0.9;
    const shot = L.snapshot(g);
    const kept = JSON.stringify(shot);
    drag(g, [[126, 350], [170, 470]], 300);
    expect(g.over).toBe('awake');
    expect(JSON.stringify(shot)).toBe(kept);
    const two = [0, 1].map(() => L.rewind([L.snapshot(start('tea')), shot]).g);
    expect(two[0]!.things).toEqual(shot.things);
    expect([two[0]!.over, two[0]!.stir]).toEqual([null, L.SOUND]);
    for (const h of two) drag(h, [[126, 350], [170, 470]], 60);
    expect(two[0]!.over).toBeNull();
    expect(two[0]).toEqual(two[1]);
  });
  it('goes further back than a moment with the robot running', () => {
    const g = start('robo');
    const quiet = L.snapshot(g);
    tap(g, 'switch');
    const running = L.snapshot(g);
    expect(L.rewind([quiet, running]).left).toBe(0);
  });
});
