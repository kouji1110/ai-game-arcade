import { describe, expect, it } from 'vitest';
import * as draw from '../public/play/moto-wa/draw.js';
import * as guest from '../public/play/moto-wa/guest.js';
import * as logic from '../public/play/moto-wa/logic.js';

type Event = { set: Record<string, { p?: string }>; clue: string | Record<string, string>; hold: string; back: string; play: string; snd: string };
type Room = { id: string; name: string; bg: string; you?: boolean; first: Record<string, { p?: string }>; names: Record<string, string>; still: Record<string, string>; events: Event[] };
const L = logic as unknown as {
  ROOMS: Room[];
  nextRoom: (log: Record<string, unknown>) => number;
  stateAt: (r: Room, n: number) => Record<string, { x: number; y: number; r: number; p: string }>;
  tryBack: (r: Room, k: string, n: number) => { how: string; at: number; why?: string };
  clueOf: (r: Room, k: string, n: number) => string;
  clean: (raw: unknown) => Record<string, { miss: number; ends: number[]; sulk: string[]; guess?: string }>;
  roomHash: (r: Room, guess?: string) => string;
  fromHash: (hash: string) => { i: number; guess: string } | null;
  against: (r: Room, mine: string, theirs: string) => string;
  hurts: (t: { how: string; near?: boolean }) => boolean;
  leaving: (r: Room, i: number, k: string) => Room;
  sorryRoom: (r: Room, n: number, k: string) => Room;
  stopsOf: (r: Room) => { at: number; touch: string[]; do: string; say: string; end: string; note: string; loud?: boolean; events: { set: Record<string, object>; play: string; snd: string }[] }[];
  handRoom: (r: Room, i: number) => Room;
  idleOf: (r: Room, k: string) => string;
  reach: (r: Room, k: string, n: number) => { how: string; i?: number };
  whenOf: (r: Room, k: string, n: number) => string;
};
const G = guest as unknown as {
  SPOTS: Record<string, { x: number; y: number }>;
  SAYS: Record<string, string>;
  guestIn: (id: string, log: Record<string, unknown>) => { home: string; k: string; name: string } | null;
  innocents: (r: Room, n: number, seen: (k: string) => boolean) => string[];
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
    if (!r.you) for (const e of r.events) expect(e.back).toMatch(/\S/);
  });
  it.each([['toshikoshi', 7], ['senmen', 8], ['rusuban', 8]] as const)('has one order and one only in %s, however one presses', (id, least) => {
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
    const old = Object.fromEntries(['mugicha', 'noren', 'cake', 'osouji', 'video'].map((id) => [id, { miss: 0 }]));
    expect(L.ROOMS[L.nextRoom(old)]!.id).toBe('toshikoshi');
    expect(L.ROOMS[L.nextRoom({ ...old, toshikoshi: { miss: 0 } })]!.id).toBe('senmen');
    expect(L.ROOMS[L.nextRoom({ ...old, toshikoshi: { miss: 0 }, senmen: { miss: 0 } })]!.id).toBe('rusuban');
    expect(L.ROOMS[5]!.id).toBe('senmen');
    expect(L.ROOMS.at(-1)!.id).toBe('video');
    expect(L.nextRoom({})).toBe(0);
  });
  it.each(L.ROOMS.map((r) => [r.name, r] as const))('%s: a hand put out changes the end, and one end at least is a quiet one', (_, r) => {
    const stops = L.stopsOf(r);
    expect(stops.map((s) => s.at)).toEqual([...new Set(stops.map((s) => s.at))].sort((a, b) => a - b));
    expect(stops.some((s) => !s.loud)).toBe(true);
    // The first thing one thinks of, stopping where it began, is not the answer (only the last room is kind to every hand).
    expect(!!stops[0]!.loud).toBe(!r.you);
    // What can be pressed and changes nothing at any time has a line of its own.
    for (const k of Object.keys(r.first)) if (L.reach(r, k, 0).how !== 'none') expect(L.idleOf(r, k), k).toBe('');
    stops.forEach((s, i) => {
      expect(s.at).toBeLessThan(r.events.length);
      // Somebody can press the thing at that moment, and is told when it is the wrong one.
      const now = L.stateAt(r, s.at);
      for (const k of s.touch) expect(L.reach(r, k, s.at), k).toEqual({ how: 'ok', i });
      expect(s.touch.some((k) => paint[k]!(now[k]!.p)), s.do).toBe(true);
      const a = L.handRoom(r, i);
      for (let n = 0; n <= a.events.length; n++) for (const [k, v] of Object.entries(L.stateAt(a, n))) expect(paint[k]!(v.p), `${s.do} ${k}`).not.toMatch(/undefined|NaN/);
      for (const e of s.events) for (const k of Object.keys(e.set)) expect(Object.keys(a.first), s.do).toContain(k);
    });
  });
  it('says after which event, or before which, the hand would have worked', () => {
    for (const r of L.ROOMS)
      L.stopsOf(r).forEach((s) => {
        for (const k of s.touch)
          for (let n = 0; n < r.events.length; n++) {
            const { how } = L.reach(r, k, n);
            if (how === 'early') expect(L.whenOf(r, k, n), `${r.name} ${k} ${n}`).toMatch(/^「[^」]+.*」のすぐあとなら、/);
            if (how === 'late') expect(L.whenOf(r, k, n), `${r.name} ${k} ${n}`).toMatch(/^「[^」]+.*」の前なら、/);
          }
      });
    const mugicha = L.ROOMS[0]!;
    expect(L.whenOf(mugicha, 'neko', 0)).toBe('「父が、くしゃみをした」のすぐあとなら、できることがある。');
    expect(L.whenOf(mugicha, 'neko', 3)).toBe('「ねこが棚までとびあがった」の前なら、できることがあった。');
  });
  it('sends whoever has solved everything to a room whose quiet end is not found', () => {
    const all = Object.fromEntries(L.ROOMS.map((r) => [r.id, { miss: 0, ends: L.stopsOf(r).map((_, i) => i) }]));
    expect(L.nextRoom(all)).toBe(L.ROOMS.length - 1);
    expect(L.ROOMS[L.nextRoom({ ...all, cake: { miss: 0, ends: [0] } })]!.id).toBe('cake');
  });
  it('keeps only what can be true in a record', () => {
    expect(L.clean({ mugicha: { miss: 2 }, nobody: { miss: 0 }, noren: { miss: -1 }, cake: { miss: 0, ends: [2, 2, 9, 'x'] } })).toEqual({ mugicha: { miss: 2, ends: [], sulk: [] }, cake: { miss: 0, ends: [2], sulk: [] } });
    expect(L.clean({ mugicha: { miss: 1, sulk: ['neko', 'neko', 'toString', 'x', 3] } }).mugicha!.sulk).toEqual(['neko']);
    expect(L.clean('x')).toEqual({});
  });
  it('hurts whoever is suspected out of turn or for nothing, never the one whose turn it is', () => {
    for (const r of L.ROOMS)
      for (let n = r.events.length; n > 0; n--)
        for (const k of Object.keys(r.first)) expect(L.hurts(L.tryBack(r, k, n)), `${r.id} ${n} ${k}`).toBe(!Object.keys(r.events[n - 1]!.set).includes(k));
  });
  it('lets whoever sulks walk out of a quiet end, and forgive without changing the story', () => {
    for (const r of L.ROOMS)
      for (const k of Object.keys(r.first)) {
        L.stopsOf(r).forEach((s, i) => {
          if (s.loud) return;
          const a = L.leaving(r, i, k);
          const end = L.stateAt(a, a.events.length);
          expect(end[k]!.x < -400 || end[k]!.x > 800).toBe(true);
          expect(end.tegami!.p).toBe('on');
        });
        for (let n = 0; n < r.events.length; n++) {
          const a = L.sorryRoom(r, n, k);
          expect(L.stateAt(a, a.events.length)).toMatchObject(L.stateAt(r, r.events.length));
        }
      }
  });
  it('has a place in every room, and a word, for whoever can walk out', () => {
    for (const r of L.ROOMS) {
      expect(G.SPOTS[r.id], r.id).toBeDefined();
      L.stopsOf(r).forEach((s, i) => {
        if (s.loud) return;
        const h = L.handRoom(r, i);
        const end = L.stateAt(h, h.events.length);
        for (const k of Object.keys(r.first)) if (paint[k]!(end[k]!.p)) expect(G.SAYS[k], `${r.id} ${k}`).toMatch(/\S/);
      });
    }
  });
  it('lets whoever walked out be found in any room but their own, until forgiven', () => {
    const log = L.clean({ mugicha: { miss: 1, sulk: ['neko'], away: 'neko' } });
    expect(G.guestIn('noren', log)).toEqual({ home: 'mugicha', k: 'neko', name: 'ねこ' });
    expect(G.guestIn('mugicha', log)).toBeNull();
    expect(G.guestIn('noren', L.clean({ mugicha: { miss: 1, sulk: [], away: 'neko' } }))).toBeNull();
  });
  it('never has the one who is found speak for the thing whose turn it is', () => {
    for (const r of L.ROOMS)
      for (let n = r.events.length; n > 0; n--) {
        const s = L.stateAt(r, n);
        const said = G.innocents(r, n, (k) => !!paint[k]!(s[k]!.p));
        for (const k of said) expect(L.hurts(L.tryBack(r, k, n)), `${r.id} ${n} ${k}`).toBe(true);
      }
  });
  it('sends a room with the first suspect, never the last room', () => {
    for (const [i, r] of L.ROOMS.entries())
      for (const k of Object.keys(r.first)) {
        const hash = L.roomHash(r, k);
        expect(hash === '').toBe(!!r.you);
        if (hash) expect(L.fromHash(hash)).toEqual({ i, guess: k });
      }
    const [mugicha, video] = [L.ROOMS[0]!, L.ROOMS.at(-1)!];
    expect(L.roomHash(mugicha, 'inu') + L.roomHash(mugicha)).toBe('');
    for (const bad of ['', '#saigo=mugicha-inu', '#saigo=dare-neko', `#saigo=${video.id}-${Object.keys(video.first)[0]}`, '#saigo=mugicha-constructor']) expect(L.fromHash(bad)).toBeNull();
    expect(L.against(mugicha, 'cup', 'neko')).toContain('ねこ');
    expect(L.against(mugicha, 'neko', 'neko')).toContain('同じ');
    // Who missed is not told the answer by a friend who found it.
    expect(L.against(mugicha, 'neko', 'cup')).not.toContain('コップ');
    expect(L.clean({ mugicha: { miss: 1, guess: 'neko' } }).mugicha!.guess).toBe('neko');
    expect(L.clean({ mugicha: { miss: 1, guess: 'inu' } }).mugicha!.guess).toBeUndefined();
  });
});
