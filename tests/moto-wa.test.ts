import { describe, expect, it } from 'vitest';
import * as draw from '../public/play/moto-wa/draw.js';
import * as logic from '../public/play/moto-wa/logic.js';

type Event = { set: Record<string, { p?: string }>; clue: string | Record<string, string>; hold: string; back: string; play: string; snd: string };
type Room = { id: string; name: string; bg: string; you?: boolean; first: Record<string, { p?: string }>; names: Record<string, string>; still: Record<string, string>; events: Event[] };
const L = logic as unknown as {
  ROOMS: Room[];
  nextRoom: (log: Record<string, unknown>) => number;
  stateAt: (r: Room, n: number) => Record<string, { x: number; y: number; r: number; p: string }>;
  tryBack: (r: Room, k: string, n: number) => { how: string; at: number; why?: string };
  clueOf: (r: Room, k: string, n: number) => string;
  rankOf: (r: Room, k: string) => number;
  clean: (raw: unknown) => Record<string, { miss: number; hit: boolean }>;
};
const D = draw as unknown as { PEOPLE: Record<string, (p: string) => string>; THINGS: Record<string, (p: string) => string>; ROOMS: Record<string, () => string> };
const paint: Record<string, (p: string) => string> = { ...D.PEOPLE, ...D.THINGS };

describe('もとはといえば', () => {
  it.each(L.ROOMS.map((r) => [r.name, r] as const))('%s: goes back in one order only, and every step can be seen and pressed', (_, r) => {
    expect(D.ROOMS[r.bg]).toBeTypeOf('function');
    for (let n = r.events.length; n > 0; n--) {
      const s = L.stateAt(r, n);
      const can = Object.keys(r.first).filter((k) => L.tryBack(r, k, n).how === 'ok' && paint[k]!(s[k]!.p));
      expect(can.length, `${n}`).toBeGreaterThan(0);
      for (const k of can) expect(Object.keys(r.events[n - 1]!.set)).toContain(k);
      for (const k of Object.keys(s)) {
        const picture = paint[k]!(s[k]!.p);
        expect(picture).not.toMatch(/undefined|NaN/);
        if (!picture) continue;
        expect(L.clueOf(r, k, n), `clue ${k} ${n}`).toMatch(/\S/);
        expect(s[k]!.x).toBeGreaterThan(0);
        expect(s[k]!.x).toBeLessThan(400);
        // Whoever asks too early is told why.
        const b = L.tryBack(r, k, n);
        if (b.how === 'wait') expect(b.why, `${k} ${n}`).toMatch(/\S/);
      }
    }
    for (const k of Object.keys(r.still)) expect(L.rankOf(r, k) === 0 || r.events.every((e) => k in e.set === false) === false).toBe(true);
    if (!r.you) for (const e of r.events) expect(e.back).toMatch(/\S/);
  });
  it('never tells what it came from in the words around the room', () => {
    expect(L.rankOf(L.ROOMS[0]!, 'chichi')).toBe(1);
    expect(L.rankOf(L.ROOMS[0]!, 'neko')).toBe(2);
    expect(L.rankOf(L.ROOMS[0]!, 'mikan')).toBe(0);
  });
  it.each([['toshikoshi', 7], ['senmen', 8]] as const)('has one order and one only in %s, however one presses', (id, least) => {
    const r = L.ROOMS.find((x) => x.id === id)!;
    expect(r.events.length).toBeGreaterThanOrEqual(least);
    // Every way of pressing from the last picture back to the first: the events undone, as written down.
    const orders = new Set<string>();
    const walk = (n: number, done: number[]) => {
      if (!n) return void orders.add(done.join(','));
      const s = L.stateAt(r, n);
      for (const k of Object.keys(r.first)) {
        const t = L.tryBack(r, k, n);
        if (t.how === 'ok' && paint[k]!(s[k]!.p)) walk(t.at, [...done, t.at]);
      }
    };
    walk(r.events.length, []);
    expect([...orders]).toEqual([r.events.map((_, i) => i).reverse().join(',')]);
  });
  it('leads somebody who had finished the five old rooms to the new one', () => {
    const old = Object.fromEntries(['mugicha', 'noren', 'cake', 'osouji', 'video'].map((id) => [id, { miss: 0, hit: false }]));
    expect(L.ROOMS[L.nextRoom(old)]!.id).toBe('toshikoshi');
    expect(L.ROOMS[L.nextRoom({ ...old, toshikoshi: { miss: 0, hit: false } })]!.id).toBe('senmen');
    expect(L.ROOMS[5]!.id).toBe('senmen');
    expect(L.ROOMS.at(-1)!.id).toBe('video');
    expect(L.nextRoom({})).toBe(0);
  });
  it('keeps only what can be true in a record', () => {
    expect(L.clean({ mugicha: { miss: 2, hit: true }, nobody: { miss: 0 }, noren: { miss: -1 } })).toEqual({ mugicha: { miss: 2, hit: true } });
    expect(L.clean('x')).toEqual({});
  });
});
