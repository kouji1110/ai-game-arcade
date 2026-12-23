import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BATHS } from '../public/play/sekken-suberi/baths.js';
import { BEST } from '../public/play/sekken-suberi/best.js';
import { DAILY } from '../public/play/sekken-suberi/daily.js';
import { dailyNo, make } from '../public/play/sekken-suberi/make.js';
import { KINDS, L, SOAPS, W, canShoot, open as openBath, over, run as runBath, shoot, step, total } from '../public/play/sekken-suberi/sim.js';

type Shot = { t: number; dx: number; dy: number };
type Person = { kind: keyof typeof KINDS; at?: [number, number]; route?: [number, number][]; look: number };
interface World {
  t: number;
  busy: boolean;
  fallen: number;
  shots: Shot[];
  soaps: { x: number; y: number }[];
  people: { id: number; kind: string; st: string; x: number; y: number; vx: number; vy: number }[];
  events: { k: string }[];
}
const open = openBath as unknown as (bath: object) => World;
const run = runBath as unknown as (bath: object, shots: Shot[]) => World;
const standing = (w: { people: { st: string }[] }) => w.people.filter((p) => ['walk', 'stand', 'sit'].includes(p.st)).length;

describe('石けんを1つ、はじく', () => {
  it('gives the same result for the same shot, however often it is run', () => {
    const shot: Shot[] = [{ t: 200, dx: 12, dy: 98 }];
    const a = run(BATHS[11], shot);
    const b = run(BATHS[11], shot);
    expect(b.t).toBe(a.t);
    expect(b.people.map((p) => [p.x, p.y, p.st])).toEqual(a.people.map((p) => [p.x, p.y, p.st]));
  });

  it('uses no sine or cosine, which differ between devices', () => {
    const src = readFileSync('public/play/sekken-suberi/sim.js', 'utf8') + readFileSync('public/play/sekken-suberi/make.js', 'utf8');
    expect(src).not.toMatch(/Math\.(sin|cos|tan|atan2?|pow|exp|log|random|hypot)/);
  });

  it('slides the way opposite to the pull, and refuses a pull too short', () => {
    const w = open(BATHS[0]);
    expect(shoot(w, 3, 4)).toBe(false);
    expect(shoot(w, 0, 100)).toBe(true);
    const y = w.soaps[0].y;
    step(w);
    expect(w.soaps[0].y).toBeLessThan(y);
    expect(canShoot(w)).toBe(false);
  });

  it('always comes to an end, keeps everybody on the floor and counts right', () => {
    for (const bath of BATHS)
      for (let i = 0; i < 12; i++) {
        const w = run(bath, [0, 1, 2].map((k) => ({ t: 60 + i * 41 + k * 300, dx: ((i * 37 + k * 53) % 160) - 80, dy: 45 + ((i * 13) % 50) })));
        expect(w.busy, bath.name).toBe(false);
        expect(w.t, bath.name).toBeLessThan(120 * 60);
        expect(over(w), bath.name).toBe(true);
        expect(w.fallen + standing(w), bath.name).toBe(total(w));
        for (const p of w.people) {
          expect(p.x > 0 && p.x < W && p.y > 0 && p.y < L, `${bath.name} ${p.id}`).toBe(true);
          expect(Number.isFinite(p.vx + p.vy)).toBe(true);
        }
      }
  }, 30000);

  it('a man of sumo does not move when a person runs into him, only for a soap or a wave', () => {
    const bath = { name: '', line: '', start: [150, 424], tubs: [], people: [{ kind: 'otona', at: [150, 340], look: 0 }, { kind: 'sumo', at: [150, 270], look: 10 }] };
    const w = open(bath);
    shoot(w, 0, 60);
    let seen = false;
    for (let i = 0; i < 90; i++) {
      step(w);
      if (w.events.some((e) => e.k === 'biku')) seen = true;
    }
    expect(seen).toBe(true);
    expect(w.people[0].st).not.toBe('stand');
    expect(w.people[1].st).toBe('stand');
  });
});

describe('12軒の銭湯', () => {
  it('stands people apart from each other, out of the tub and away from the soap', () => {
    for (const b of BATHS) {
      const still = (b.people as Person[]).filter((p) => p.at);
      for (const p of still) {
        expect(p.at![1] - 5, b.name).toBeGreaterThan(64);
        for (const q of still) {
          if (q === p) continue;
          const d = Math.hypot(p.at![0] - q.at![0], p.at![1] - q.at![1]);
          expect(d, `${b.name} ${p.at} ${q.at}`).toBeGreaterThan(KINDS[p.kind].r + KINDS[q.kind].r);
        }
      }
    }
    expect(new Set(BATHS.map((b) => b.name)).size).toBe(BATHS.length);
  });

  it('can be won and can be lost', () => {
    BATHS.forEach((b, i) => {
      const s = BEST[i];
      const w = run(b, [s]);
      // best.js は計算とそろっている（変えたら scripts/sekken-best.mjs）
      expect(w.fallen, b.name).toBe(s.n);
      expect(s.n, b.name).toBeGreaterThanOrEqual(b.people.length - 1);
      // 横へ弱くはじくだけでは、終わらない
      expect(run(b, [0, 1, 2].map((k) => ({ t: 50 + k * 900, dx: 14, dy: 1 }))).fallen, b.name).toBeLessThan(b.people.length);
    });
  });
});

describe('今日の銭湯', () => {
  it('is the same place for the same number, and one soap is enough on every day', () => {
    expect(DAILY.length).toBeGreaterThanOrEqual(60);
    expect(make(7)).toEqual(make(7));
    expect(new Set(DAILY.map((d) => d.seed)).size).toBe(DAILY.length);
    for (const d of DAILY) {
      const bath = make(d.seed);
      expect(bath.people.length).toBeGreaterThanOrEqual(9);
      const w = run(bath, [d]);
      expect(w.fallen, String(d.seed)).toBe(bath.people.length);
      expect(w.shots).toHaveLength(1);
    }
  });

  it('turns once a day and comes round again', () => {
    expect(dailyNo('2026-12-24', 60)).toBe(0);
    expect(dailyNo('2026-12-25', 60)).toBe(1);
    expect(dailyNo('2026-12-23', 60)).toBe(59);
    expect(dailyNo('2027-02-22', 60)).toBe(0);
  });

  it('gives three soaps', () => expect(SOAPS).toBe(3));
});
