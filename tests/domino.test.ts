import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Domino { x: number; z: number; y: number; cell: string | null }
interface Season { year: number; from: number; end: number; next: number; falling: boolean; head: number; stood: number }
interface Line { N: number; ROOM: number; ROOMS: number; WIDE: number; FW: number; PICS: Record<string, string[]>; season(now: number): Season; timeOf(i: number, s: Season): number; kindOf(k: number): { id: string }; room(k: number, year: number): { kind: string; step: number; list: Domino[] }; SKINS: Record<string, number[]>; skinOf(k: number): string | null; board(k: number, year: number): string[]; lean(sec: number, step: number): number }
const box: { DOMINO?: Line } = {};
new Function('globalThis', readFileSync('public/art/domino/line.js', 'utf8'))(box);
const D = box.DOMINO!, at = (s: string) => Date.parse(`${s}+09:00`) / 1000;

describe('年が明けるまで倒れるドミノ', () => {
  it('begins on 28 December and drops its last domino at midnight of New Year', () => {
    const s = D.season(at('2026-12-31T23:59:59'));
    expect([s.year, s.falling, s.end]).toEqual([2027, true, at('2027-01-01T00:00:00')]);
    expect(D.N - s.head).toBe(3);
    expect(D.timeOf(D.N, s)).toBe(s.end);
    expect(D.season(at('2026-12-28T00:00:00')).head).toBe(0);
  });
  it('is stood up again from its end, and ready for the next 28 December', () => {
    expect(D.season(at('2027-01-01T00:00:00'))).toMatchObject({ falling: false, stood: 0, year: 2027 });
    const s = D.season(at('2027-12-27T23:59:59'));
    expect(s.falling).toBe(false);
    expect(D.N - s.stood).toBeLessThan(1);
    expect(D.season(at('2027-12-28T00:00:01'))).toMatchObject({ falling: true, year: 2028 });
  });
  it('is one line without a gap, that never touches itself, through every kind of room', () => {
    const seen = new Set<string>();
    for (let k = 0; k < D.ROOMS; k++) {
      const kind = D.kindOf(k).id;
      if (k) expect(kind, `room ${k}`).not.toBe(D.kindOf(k - 1).id);
      if (seen.has(kind)) continue;
      seen.add(kind);
      const { list } = D.room(k, 2027);
      expect(list).toHaveLength(D.ROOM);
      expect(Math.hypot(list[0]!.x, list[0]!.z)).toBeLessThan(0.7);
      if (kind !== 'kane') expect(Math.hypot(list[359]!.x - D.WIDE, list[359]!.z)).toBeLessThan(0.7);
      const near = (i: number, j: number) => Math.hypot(list[i]!.x - list[j]!.x, list[i]!.z - list[j]!.z);
      for (let i = 1; i < 360; i++) {
        expect(near(i, i - 1), `${kind} ${i}`).toBeLessThan(0.9); // a domino is 1 high: farther, and the next would not fall
        for (let j = 0; j < i - 8; j++) if (near(i, j) < 0.55) throw new Error(`${kind}: ${j} and ${i} touch`);
      }
    }
    expect(seen.size).toBe(14);
  });
  it('writes the time at which a clock room ends, a picture at the full hour, and the year at the end', () => {
    const wide = (rows: string[]) => rows.every((r) => r.length === D.FW) && rows.length === 11;
    expect(D.kindOf(124).id).toBe('tokei'); // ends at 4:10
    expect(wide(D.board(124, 2027))).toBe(true);
    expect(D.board(124, 2027)).toEqual(D.board(124 + 720, 2027));
    expect(Object.values(D.PICS)).toContain(D.board(119, 2027));
    for (const p of Object.values(D.PICS)) expect(wide(p)).toBe(true);
    expect(D.board(D.ROOMS - 1, 2027)).not.toEqual(D.board(D.ROOMS - 1, 2028));
  });
  it('dresses only chosen rooms from 29 December anew, without moving a domino', () => {
    // 番号を送った人・1枚を選んだ人のため。値は、暮れの部屋を足す前の列から取った
    const sig = (k: number) => {
      const text = D.room(k, 2027).list.map((d) => [d.x, d.z, (d as Domino & { a: number }).a, d.y].map((v) => Math.round(v * 100)).join()).join(';');
      let h = 2166136261;
      for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
      return [D.kindOf(k).id, h];
    };
    const before: [number, string, number][] = [
      [0, 'kisha', 4116583373], [1, 'torii', 4066618989], [100, 'daidokoro', 22688232], [233, 'mochi', 3671553398], [377, 'oke', 3965602458], [450, 'chabudai', 618138841],
      [955, 'mikan', 3671553398], [1022, 'daidokoro', 22688232], [1080, 'mochi', 1228990144], [1140, 'kisha', 4116583373], [2732, 'mochi', 1228990144], [2793, 'daidokoro', 4116583373],
    ];
    for (const [k, kind, h] of before) expect(sig(k), `room ${k}`).toEqual([kind, h]);
    const from = { soba: ['mochi', 'mikan'], kotatsu: ['kisha', 'daidokoro'] } as const;
    for (const [skin, kinds] of Object.entries(from)) {
      expect(D.SKINS[skin]!.length).toBe(12);
      for (const k of D.SKINS[skin]!) expect(kinds, `${skin} ${k}`).toContain(D.kindOf(k).id);
    }
    const all = Object.values(D.SKINS).flat();
    expect(Math.min(...all)).toBeGreaterThanOrEqual(720); // 29 December 0:00
    expect(Math.max(...all)).toBeLessThan(D.ROOMS - 30); // the last hour stays as it was
    for (let k = 0; k < 720; k++) expect(D.skinOf(k)).toBeNull();
  });
});
