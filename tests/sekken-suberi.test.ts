import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BAN } from '../public/play/sekken-suberi/ban-data.js';
import * as ban from '../public/play/sekken-suberi/bandai.js';
import { BATHS } from '../public/play/sekken-suberi/baths.js';
import { BEST } from '../public/play/sekken-suberi/best.js';
import { DAILY } from '../public/play/sekken-suberi/daily.js';
import { dailyNo, make } from '../public/play/sekken-suberi/make.js';
import * as sim from '../public/play/sekken-suberi/sim.js';
import { KINDS, L, SOAPS, W, canShoot, goalOf, open as openBath, over, run as runBath, shoot, step, total } from '../public/play/sekken-suberi/sim.js';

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
const open = openBath as unknown as (bath: object, turn?: number) => World;
const run = runBath as unknown as (bath: object, shot: Shot, limit?: number, turn?: number) => World;
const standing = (w: { people: { st: string }[] }) => w.people.filter((p) => ['walk', 'stand', 'sit'].includes(p.st)).length;

describe('石けんを1つ、はじく', () => {
  it('gives the same result for the same shot, however often it is run', () => {
    const shot: Shot = { t: 200, dx: 12, dy: 98 };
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
        const w = run(bath, { t: 60 + i * 41, dx: ((i * 37) % 160) - 80, dy: 45 + ((i * 13) % 50) }, undefined, i % 3);
        expect(w.busy, bath.name).toBe(false);
        expect(w.t, bath.name).toBeLessThan(120 * 20);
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

  it('every bath can be done with one single soap, and none by a feeble one', () => {
    BATHS.forEach((b, i) => {
      const s = BEST[i];
      // best.js は計算とそろっている（変えたら scripts/sekken-best.mjs）
      expect(run(b, s).fallen, b.name).toBe(s.n);
      expect(s.n, b.name).toBe(b.people.length);
      expect(run(b, { t: 50, dx: 14, dy: 1 }).fallen, b.name).toBeLessThan(goalOf(b));
    });
  });

  it('gives one soap one chance: after it stops, nobody can add another', () => {
    const w = run(BATHS[0], { t: 60, dx: 0, dy: 90 });
    expect(over(w)).toBe(true);
    expect(canShoot(w)).toBe(false);
    expect(shoot(w, 0, 90)).toBe(false);
  });

  it('can say where the chain broke: between somebody lying and the nearest one still standing', () => {
    const breakOf = sim.breakOf as unknown as (w: World) => { gap: number; x: number; y: number; tx: number; ty: number } | null;
    expect(breakOf(run(BATHS[0], BEST[0]))).toBeNull();
    const w = run(BATHS[0], { t: 60, dx: 0, dy: 90 });
    const cut = breakOf(w)!;
    expect(cut.gap).toBeGreaterThan(-1);
    expect(w.people.some((p) => p.st !== 'down' && p.st !== 'bath' && p.x === cut.tx && p.y === cut.ty)).toBe(true);
  });

  it('has a goal that three soaps shot straight ahead without looking seldom reach', () => {
    let reached = 0;
    let rounds = 0;
    BATHS.slice(1).forEach((b) => {
      expect(goalOf(b)).toBeGreaterThan(b.people.length * 0.6);
      expect(goalOf(b)).toBeLessThan(b.people.length);
      for (let i = 0; i < 12; i++) {
        const best = Math.max(...[0, 1, 2].map((k) => run(b, { t: 60 + i * 17 + k * 7, dx: ((i * 5 + k * 3) % 7) - 3, dy: 90 + ((i + k) % 10) }, undefined, k).fallen));
        rounds++;
        if (best >= goalOf(b)) reached++;
      }
    });
    expect(reached / rounds).toBeLessThan(0.4);
  }, 30000);

  it('and in the two biggest baths a straight soap leaves a good part of the people standing', () => {
    for (const b of BATHS.slice(-2)) {
      const all = Array.from({ length: 30 }, (_, i) => run(b, { t: 60 + i * 13, dx: (i % 7) - 3, dy: 88 + (i % 12) }, undefined, i % 3).fallen).sort((x, y) => x - y);
      expect(all[15], b.name).toBeLessThanOrEqual(b.people.length * 0.6);
    }
  }, 30000);
});

describe('今日の銭湯', () => {
  it('is the same place for the same number, and one soap is enough on every day', () => {
    expect(DAILY.length).toBeGreaterThanOrEqual(60);
    expect(make(7)).toEqual(make(7));
    expect(new Set(DAILY.map((d) => d.seed)).size).toBe(DAILY.length);
    for (const d of DAILY) {
      const bath = make(d.seed);
      expect(bath.people.length).toBeGreaterThanOrEqual(9);
      const w = run(bath, d);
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

  it('gives three soaps, and asks for four people out of five with one of them', () => {
    expect(SOAPS).toBe(3);
    expect(goalOf({ people: Array(12) } as never)).toBe(10);
  });

  it('shows, while aiming, the way the first one will really slide, and changes nothing by looking', () => {
    const foresee = sim.foresee as unknown as (w: World, dx: number, dy: number) => [number, number][] | null;
    let shown = 0;
    for (const bath of BATHS as object[])
      for (const dx of [-60, -25, 0, 18, 44]) {
        const w = open(bath);
        for (let i = 0; i < 90; i++) step(w as never);
        const was = JSON.stringify(w.people);
        const path = foresee(w, dx, 85);
        expect(JSON.stringify(w.people)).toBe(was);
        if (!path) continue;
        shown++;
        shoot(w as never, dx, 85);
        let who;
        for (let i = 0; i < 420 && !who; i++) {
          step(w as never);
          who = w.people.find((p) => p.st === 'slide');
        }
        expect([who!.x, who!.y]).toEqual(path[0]);
        for (let i = 1; i < path.length; i++) step(w as never);
        expect([who!.x, who!.y]).toEqual(path.at(-1));
      }
    expect(shown).toBeGreaterThan(40);
  });
});

describe('番台になる', () => {
  type Level = { name: string; people: Person[]; move: number[]; from: number[][]; answer: number[][]; keep: number };
  const levels = BAN as unknown as Level[];
  const play = ban.drop as unknown as (l: Level, at: number[][]) => World;
  const won = ban.isWon as unknown as (l: Level, w: World) => boolean;
  const stand = ban.canStand as unknown as (l: Level, at: number[][], k: number, x: number, y: number) => boolean;

  it('every bath is not done as it stands, and is done by the answer the hints show', () => {
    for (const l of levels) {
      expect(won(l, play(l, l.from)), l.name).toBe(false);
      expect(won(l, play(l, l.answer)), l.name).toBe(true);
      // 指でも矢印でも、5きざみにしか立てない
      for (const q of [...l.answer, ...l.from]) expect(q.map((v) => v % 5), l.name).toEqual([0, 0]);
      l.answer.forEach((q, k) => expect(stand(l, l.answer, k, q[0], q[1]), l.name).toBe(true));
      l.from.forEach((q, k) => expect(stand(l, l.from, k, q[0], q[1]), l.name).toBe(true));
    }
  });

  it('is not done by moving people about at random', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const rate = levels.map((l) => {
      let hits = 0;
      let n = 0;
      for (let t = 0; t < 400 && n < 60; t++) {
        const at = l.from.map((q) => [...q]);
        at.forEach((_, k) => {
          const [x, y] = [Math.round(rnd() * 60) * 5, 85 + Math.round(rnd() * 60) * 5];
          if (stand(l, at, k, x, y)) at[k] = [x, y];
        });
        n++;
        if (won(l, play(l, at))) hits++;
      }
      return hits / n;
    });
    expect(Math.max(...rate.slice(2)), rate.map((r) => r.toFixed(2)).join(' ')).toBeLessThan(0.25);
  });

  it('keeps the one with the blue ring on their feet', () => {
    const kept = levels.filter((l) => l.keep >= 0);
    expect(kept.length).toBeGreaterThan(1);
    for (const l of kept) expect(play(l, l.answer).people[l.keep].st, l.name).toBe('stand');
  });

  it('nobody can be put onto another, into the tub or onto the soap', () => {
    const l = levels[0];
    const other = l.people.findIndex((_, i) => !l.move.includes(i));
    expect(stand(l, l.from, 0, l.people[other].at![0], l.people[other].at![1])).toBe(false);
    expect(stand(l, l.from, 0, 150, 40)).toBe(false);
    expect(stand(l, l.from, 0, 150, 420)).toBe(false);
  });

  it('tells the first slides as they will really be, and never the last one', () => {
    for (const l of levels) {
      const see = (soaps: number) => (ban.foretell as unknown as (l: Level, at: number[][], n: number) => { slides: number[][][] })(l, l.answer, (ban.seenAhead as unknown as (l: Level, n: number) => number)(l, soaps)).slides;
      const all = l.people.length - (l.keep >= 0 ? 1 : 0);
      expect(see(0).length, l.name).toBe(3);
      expect(see(99).length, l.name).toBe(all - 1);
    }
  });

  it('has twelve baths, the two hand-picked ones at the end', () => {
    expect(levels).toHaveLength(12);
    expect(levels.slice(10).map((l) => l.name)).toEqual(['今年のやり残し', '関取は壁']);
  });

  const up = (p: { st: string }) => ['walk', 'stand', 'sit'].includes(p.st);
  /** 立ち所を、20きざみで全部ためして、解けた所。 */
  const wins = (l: Level) => {
    const out: number[][] = [];
    for (let x = 10; x <= 290; x += 20)
      for (let y = 85; y <= 395; y += 20) if (stand(l, l.from, 0, x, y) && won(l, play(l, [[x, y]]))) out.push([x, y]);
    return out;
  };

  it('in the eleventh only one is left as it stands, and going to stand by them never works', () => {
    const l = levels[10];
    const left = play(l, l.from).people.flatMap((p, i) => (up(p) ? [i] : []));
    expect(left).toHaveLength(1);
    expect(l.move).not.toContain(left[0]);
    const [px, py] = l.people[left[0]].at!;
    for (const [x, y] of [...wins(l), ...l.answer]) expect(Math.hypot(x - px, y - py)).toBeGreaterThan(110);
  }, 30000);

  it('in the twelfth the one moved is the sumo who must stay up, and somebody has to bounce off them', () => {
    const l = levels[11];
    expect(l.people[l.keep].kind).toBe('sumo');
    expect(l.move).toEqual([l.keep]);
    const bounced = (at: number[][]) => {
      const w = openBath(ban.bathOf(l, at) as never) as unknown as World;
      shoot(w as never, ...((l as unknown as { shot: [number, number] }).shot));
      let n = 0;
      while (w.t < 7200 && !over(w as never)) {
        step(w as never);
        n += w.events.filter((e) => e.k === 'biku').length;
      }
      return n > 0;
    };
    expect(bounced(l.from)).toBe(false);
    const all = [...wins(l), ...l.answer];
    expect(all.length).toBeGreaterThan(1);
    for (const q of all) expect(bounced([q]), String(q)).toBe(true);
  }, 30000);
});
