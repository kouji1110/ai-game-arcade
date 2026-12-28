import { describe, expect, it } from 'vitest';
import { askOf, FIRST, GUESTS, hashOf, HOUSE, letter, light, minutesText, ORDER, plan, seenIn, sees, SPOTS, viewsIn, whoSees, type GuestId } from '../src/lib/mieru-dake';
import { darkness, face, figure, mark } from '../src/lib/mieru-dake-art';

const spot = (id: string) => SPOTS.find((s) => s.id === id)!;
const seesIt = (guest: GuestId, id: string) => viewsIn(spot(id).room, guest).some((v) => sees(v, spot(id)));
const everybody = { guests: GUESTS.map((g) => g.id), rooms: HOUSE.map((r) => r.id), min: 240 };

describe('what a guest sees', () => {
  it('is a matter of the height of the eye', () => {
    expect([seesIt('sei', 'reizoko-ue'), seesIt('otona', 'reizoko-ue')]).toEqual([true, false]);
    expect([seesIt('ko', 'dai-shita'), seesIt('otona', 'dai-shita')]).toEqual([true, false]);
    expect([seesIt('otona', 'food-shita'), seesIt('sei', 'food-shita')]).toEqual([true, false]);
    expect([seesIt('aka', 'reizoko-shita'), seesIt('ko', 'reizoko-shita')]).toEqual([true, false]);
  });
  it('is never what lies inside, behind or on top of tall things', () => {
    for (const id of ['getabako-naka', 'tv-ura', 'eakon-ue', 'sentakuki-ushiro', 'reizoko-naka', 'tansu-ushiro', 'kagami-ue']) {
      expect(GUESTS.some((g) => seesIt(g.id, id)), id).toBe(false);
    }
  });
  it('in the bath is what is looked at from the water and from the stool', () => {
    for (const id of ['furo-futa', 'furo-tana', 'furo-tenjo']) expect(seesIt('otona', id), id).toBe(true);
    expect([seesIt('ko', 'furo-counter'), seesIt('otona', 'furo-counter')]).toEqual([true, false]);
    for (const id of ['furo-bin', 'furo-isu', 'furo-naka']) expect(GUESTS.some((g) => seesIt(g.id, id)), id).toBe(false);
  });
  it('agrees with the light in the picture: what is seen lies in it', () => {
    const inside = (pts: [number, number][], x: number, y: number) => pts.reduce((on, [ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length]!;
      return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on;
    }, false);
    for (const { id } of HOUSE) for (const g of GUESTS) for (const v of viewsIn(id, g.id)) {
      const shape = light(v, id);
      for (const s of SPOTS) if (s.room === id && sees(v, s)) expect(inside(shape, s.x + 0.01, s.h + 0.01), `${g.id} ${v.pose} ${s.id}`).toBe(true);
    }
  });
});

describe('the plan', () => {
  it('keeps to the time, works from the inner rooms to the door and from the top down', () => {
    for (const min of [30, 60, 120, 240]) {
      const p = plan({ ...FIRST, min });
      expect(p.minutes).toBeLessThanOrEqual(min);
      const rooms = p.todo.map((s) => ORDER.indexOf(s.spot.room));
      expect(rooms).toEqual(rooms.toSorted((a, b) => a - b));
    }
  });
  it('loses nothing: every spot is to do, for later, never, or behind a door', () => {
    const p = plan(everybody);
    expect(p.todo.length + p.later.length + p.never.length).toBe(SPOTS.length);
    expect(p.minutes + p.later.reduce((a, s) => a + s.spot.min, 0) + p.saved).toBe(SPOTS.reduce((a, s) => a + s.min, 0));
    expect(plan(FIRST).shut.map((s) => s.room)).toEqual(['neru', 'furo']);
  });
  it('gives a crawling child the dust it can reach before the marks on the window', () => {
    const ids = plan({ guests: ['otona', 'aka'], rooms: ['ima', 'genkan'], min: 30 }).todo.map((s) => s.spot.id);
    expect(ids).toEqual(expect.arrayContaining(['hiroi', 'dai-shita', 'getabako-shita']));
  });
  it('picks up the small things first when a child crawls, and speaks of them only then', () => {
    expect(plan({ ...everybody, min: 30 }).todo.some((s) => s.spot.id === 'hiroi')).toBe(true);
    expect(seenIn('ima', ['otona']).some((s) => s.spot.id === 'hiroi')).toBe(false);
  });
});

describe('words and links', () => {
  it('goes into an address and back, and takes nothing else', () => {
    expect(askOf(hashOf(FIRST))).toEqual(FIRST);
    expect(askOf(hashOf(everybody))).toEqual(everybody);
    // Written before there was a bath: the door to it stays shut.
    expect(askOf('#mieru=01010-111111-60')?.rooms).toEqual(['neru', 'daidokoro', 'ima', 'senmen', 'toire', 'genkan']);
    for (const bad of ['', '#mieru=00000-111111-60', '#mieru=11111-000000-60', '#mieru=11111-111111-61']) expect(askOf(bad)).toBeNull();
  });
  it('says who sees it and from where', () => {
    const at = (id: string, guests: GuestId[]) => whoSees(seenIn(spot(id).room, guests).find((s) => s.spot.id === id)!, guests);
    expect(at('dai-shita', ['otona', 'ko'])).toBe('5歳の子がしゃがんで遊ぶと見えます');
    expect(at('kotatsu-ue', ['otona', 'ko'])).toBe('だれでもこたつにすわると見えます');
    expect(at('tv-ura', ['otona'])).toBe('だれにも見えません');
    expect([45, 60, 377].map(minutesText)).toEqual(['45分', '1時間', '6時間17分']);
    const all = plan(FIRST);
    expect(letter(FIRST, all, 'https://x/')).toContain(`のこりは${all.todo.length}か所`);
    expect(letter(FIRST, all, 'https://x/', new Set([all.todo[0]!.spot.id]))).not.toContain(all.todo[0]!.spot.name);
    expect(letter(FIRST, all, 'https://x/', new Set(all.todo.map((s) => s.spot.id)))).toContain('終わりました');
  });
  it('has a picture for all of it', () => {
    for (const s of SPOTS) expect(mark(s)).toContain('<');
    for (const g of GUESTS) expect(face(g.id)).toContain('<svg');
    for (const { id } of HOUSE) for (const g of GUESTS) for (const v of viewsIn(id, g.id)) {
      expect(figure(v)).not.toMatch(/NaN|undefined/);
      expect(darkness(light(v, id))).not.toMatch(/NaN|Infinity/);
    }
  });
});
