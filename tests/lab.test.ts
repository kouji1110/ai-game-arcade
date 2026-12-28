import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WALLS, contrast, onWall } from '../src/lib/lab/walls';
import { LAB_COLUMNS, lastSheet } from '../src/lib/lab/tiles';
import { COUNTS, LINES as UPRIGHTS, RUNGS, chances, endOf as downOf, fairFrom, ladder, startFor, trail } from '../src/lib/lab/amidakuji';
import { Ant, LAWS } from '../src/lib/lab/ant';
import { BOTH, NOBODY, RULES, exact as cardShares, mendsIn, pairs as cardPairs, run as cardYears, stateOf } from '../src/lib/lab/nengajo';
import { room, chance as sameDay, dateOf } from '../src/lib/lab/birthday';
import { collect, expected as fullSet, pair, waitFor } from '../src/lib/lab/gacha';
import { TOYS } from '../src/lib/lab/gacha-toys';
import { chanceNone, own, parties, ringSwap, shuffle } from '../src/lib/lab/koukan';
import { board, rides } from '../src/lib/lab/seki';
import { DICE, answerTo, arrows, odds, toss, totals } from '../src/lib/lab/saikoro';
import { bestPass, chance as getLargest, rankOf, run as boxes100, take, widths } from '../src/lib/lab/mikan';
import { EDGE, FAST, SLOW, settle, together } from '../src/lib/lab/hakushu';
import { EACH, PEOPLE as PURSES, after as passedOn, begin as purses, give, placeOf, topShare } from '../src/lib/lab/watasu';
import { draw as tickets, expected as bells, meanRecords, records, TICKETS } from '../src/lib/lab/kiroku';
import { countDraws, drawShare, fewerWins, inTwoGroups, untilOne, winning } from '../src/lib/lab/janken';
import { PUPILS, chance as hitsOf, exact as regress, sort as groups, turns as ringTurns } from '../src/lib/lab/shikaru';
import { hang, weight as dryWeight } from '../src/lib/lab/daikon';
import { BALLS, FIRST, GAP as TURNS, PEOPLE as THROWERS, ahead as leads, expected as hoped } from '../src/lib/lab/yukidama';
import { DROPS, GAP, LONG, MEASURE, SHAPES as WIRES, bend, crossings, crumpled, drops, expected as onAverage, fall, lengthFrom, lengthOf, places, ring, straight, sum, unbent } from '../src/lib/lab/harigane';
import { CARDS as WALKED, endOf, other, pack as walkedPack, stepOf, together as bothStop, trick as trickWorks, two, walk as cardWalk } from '../src/lib/lab/kazoe-aruki';
import { first, firsts, growing, share as benford } from '../src/lib/lab/ichimoji';
import { siteThousand } from '../src/lib/lab/site-sizes';
import { needed, share, start, walk, wetWalks } from '../src/lib/lab/kasa';
import { CARDS, PAIRS, PULL, follow, kept, named, namedByLuck, newPack, pulls, riffle, shuffled, tally, type Way } from '../src/lib/lab/kiru';
import { RUNS, coinsOf, nameOf, odds as penney, play, reply, runOf } from '../src/lib/lab/osaki';
import { HAND as BY_HAND, bowl, expected as meanRings, pickTwo, rings as ringsOf, tie, tieAll } from '../src/lib/lab/soba';
import { PEOPLE, TRIES, chance as allFind, circles, fill, rings, search } from '../src/lib/lab/boxes';
import { buses, expected, nextBus } from '../src/lib/lab/bus';
import { PEOPLE as TOWN, chance as reallyIll, count, town } from '../src/lib/lab/kensa';
import { call, chanceUp, floorAt, goesUp, moment, ups } from '../src/lib/lab/erebeta';
import { around, grow, isLess, report } from '../src/lib/lab/friends';
import { LAW, SEEDS, World, differ, lawName, spread } from '../src/lib/lab/life';
import { crowd as worshippers, ownShare, tally as slipCount, tied, OWN_MEAN } from '../src/lib/lab/omikuji';
import { DAYS, between, changeLaw, daysLaw, elderDays, lopsided, meanChanges, turnsOf, year, youngerAhead } from '../src/lib/lab/gyakuten';
import { KAME, guessed, kameRight, kameSays, kameScore, markOf, parseGuesses, score, shareLine, watched } from '../src/lib/lab/guess';
import { komaOf } from '../src/lib/lab/koma';
import { EXPERIMENTS, askedOn, experimentOf } from '../src/lib/lab/list';
import { guessAt, hasQuick, mean, middle as median, quick, told, type Quick } from '../src/lib/lab/quick';
import { ADDS, BALLS as ROUND_ONE, EARTH, GUESTS as UNDER, TALL, beside, gap as lifted, largest, long as rope, peak, short as addOf } from '../src/lib/lab/himo';
import { GROW, SPEEDS, START, arrival, lengthAt, shareAt, size as mochiSize, span, timeAt } from '../src/lib/lab/nobiru-mochi';
import { Reader, coin, longestRun, middle, turns } from '../src/lib/lab/mind';
import { type Host, chance, round, wins } from '../src/lib/lab/monty';
import { chanceB, crowd, gain } from '../src/lib/lab/parrondo';
import { fresh, random } from '../src/lib/lab/rng';
import { CARS, average, calm, minutes, nextDay } from '../src/lib/lab/road';
import { PRESETS, duels, most, points, runoff } from '../src/lib/lab/vote';

describe('実験室の一覧', () => {
  it('has a page for every experiment, and an answer that is one of the choices', () => {
    for (const e of EXPERIMENTS) {
      expect(existsSync(join(import.meta.dirname, `../src/pages/lab/${e.slug}.astro`)), e.slug).toBe(true);
      expect(experimentOf(e.slug)).toBe(e);
      if (e.ask) expect(e.ask.choices[e.ask.answer]).toBeTruthy();
    }
    expect(new Set(EXPERIMENTS.map((e) => e.slug)).size).toBe(EXPERIMENTS.length);
    expect(fresh()()).toBeLessThan(1);
  });
});

describe('問いの壁の色', () => {
  it('どの問いにも自分の色があり、字が読めて、となりと似ない', () => {
    expect(Object.keys(WALLS).sort()).toEqual(EXPERIMENTS.map((e) => e.slug).sort());
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    EXPERIMENTS.forEach((e, i) => {
      const wall = WALLS[e.slug]!;
      expect(contrast(wall, onWall(wall)), e.slug).toBeGreaterThan(4.5);
      const next = rgb(WALLS[EXPERIMENTS[(i + 1) % EXPERIMENTS.length]!.slug]!);
      expect(Math.hypot(...rgb(wall).map((v, n) => v - next[n]!)), e.slug).toBeGreaterThan(60);
    });
  });
});

describe('モンティ・ホール', () => {
  const rate = (host: Host, doors: number, change: boolean) => {
    const rnd = random(7);
    let [won, asked] = [0, 0];
    for (let i = 0; i < 60000; i++) {
      const r = round(rnd, doors, host);
      if (r.left === r.pick) return NaN;
      if (r.off) continue;
      asked++;
      if (wins(r, change)) won++;
    }
    return won / asked;
  };
  it('pays to change when the host knows, not when the host slips, and never when the host is mean', () => {
    expect(rate('knows', 3, true)).toBeCloseTo(2 / 3, 1);
    expect(rate('knows', 3, false)).toBeCloseTo(1 / 3, 1);
    expect(rate('slips', 3, true)).toBeCloseTo(0.5, 1);
    expect(rate('mean', 3, true)).toBe(0);
    expect(rate('knows', 100, true)).toBeCloseTo(0.99, 2);
    expect([chance(3, 'knows'), chance(3, 'slips'), chance(3, 'mean')]).toEqual([2 / 3, 0.5, 0]);
  });
});

describe('負ける遊び', () => {
  it('loses alone and wins mixed', () => {
    const end = (way: 'A' | 'B' | 'mix') => {
      const c = crowd(random(3), way, 6000);
      let last = 0;
      for (let i = 0; i < 500; i++) last = c.step();
      return last;
    };
    expect(end('A')).toBeLessThan(-2);
    expect(end('B')).toBeLessThan(-2);
    expect(end('mix')).toBeGreaterThan(4);
    expect(chanceB(3)).toBeLessThan(chanceB(4));
  });
  it('depends on the order: turn about still loses, two and two wins, and ABABB is the best of six', () => {
    expect(gain('AB', 500)).toBeLessThan(-2);
    expect(gain('AABB', 500)).toBeGreaterThan(6);
    expect(gain('mix', 500)).toBeGreaterThan(6);
    const all = Array.from({ length: 6 }, (_, n) => Array.from({ length: 2 ** (n + 1) }, (_, b) => [...b.toString(2).padStart(n + 1, '0')].map((d) => (d === '1' ? 'B' : 'A')).join(''))).flat();
    expect(all.reduce((a, b) => (gain(b, 500) > gain(a, 500) + 1e-9 ? b : a))).toBe('ABABB');
    const c = crowd(random(8), 'ABABB', 6000);
    let last = 0;
    for (let i = 0; i < 500; i++) last = c.step();
    expect(Math.abs(last - gain('ABABB', 500))).toBeLessThan(1.5);
  });
});

describe('同じ誕生日', () => {
  it('passes one half at 23 people, by the sum and by trying', () => {
    expect(sameDay(22)).toBeLessThan(0.5);
    expect(sameDay(23)).toBeGreaterThan(0.5);
    const rnd = random(5);
    const sizes = Array.from({ length: 8000 }, () => room(rnd).length).sort((a, b) => a - b);
    expect(Math.abs(sizes[4000]! - 23)).toBeLessThanOrEqual(1);
    expect(dateOf(0)).toEqual({ m: 1, d: 1 });
    expect(dateOf(364)).toEqual({ m: 12, d: 31 });
  });
});

describe('バス', () => {
  it.each([[0, 5], [0.5, 6.25], [1, 10]])('keeps you waiting longer the messier it is (%s)', (mess, want) => {
    const rnd = random(11);
    const times = buses(rnd, mess, 200000);
    expect(times[times.length - 1]! / (times.length - 1)).toBeCloseTo(10, 0);
    let sum = 0;
    for (let i = 0; i < 40000; i++) {
      const t = rnd() * 199000;
      const k = nextBus(times, t);
      expect(times[k]!).toBeGreaterThanOrEqual(t);
      sum += times[k]! - t;
    }
    expect(expected(mess)).toBe(want);
    expect(Math.abs(sum / 40000 - want)).toBeLessThan(0.35);
  });
});

describe('多数決', () => {
  const of = (id: string) => PRESETS.find((p) => p.id === id)!.ballots;
  it('gives three winners from the same nine ballots', () => {
    expect([most(of('three')).win, runoff(of('three')).win, points(of('three')).win]).toEqual([[0], [1], [2]]);
    expect(duels(of('three')).win).toEqual([2]);
  });
  it('has nobody who beats everybody when the wishes go round', () => {
    expect(duels(of('ring')).win).toEqual([]);
    expect(runoff(of('ring')).win).toEqual([]);
    for (const way of [most, points, duels, runoff]) expect(way(of('calm')).win).toEqual([2]);
    expect(runoff(Array.from({ length: 9 }, () => [1, 0, 2] as const)).win).toEqual([1]);
  });
});

describe('友だち', () => {
  it('leaves most people with fewer friends than their friends', () => {
    let less = 0;
    for (let s = 1; s <= 20; s++) {
      const r = report(grow(random(s), 80, 1));
      less += r.less / 20;
      expect(r.theirs).toBeGreaterThan(r.mine);
    }
    expect(less).toBeGreaterThan(0.68);
    expect(less).toBeLessThan(0.88);
    const town = grow(random(1), 30, 0);
    expect(isLess(town, 5)).toBe(around(town, 5) > town.of[5]!.length);
    expect(new Set(town.links.map(String)).size).toBe(town.links.length);
  });
});

describe('近道', () => {
  it('makes everybody slower, and closing it brings the time back', () => {
    const rnd = random(2);
    let f = calm();
    expect(average(f)).toBe(65);
    for (let d = 0; d < 60; d++) f = nextDay(f, true, rnd);
    expect(average(f)).toBeGreaterThan(78);
    expect(Math.min(...Object.values(minutes(f)))).toBeGreaterThan(76);
    for (let d = 0; d < 60; d++) f = nextDay(f, false, rnd);
    expect(average(f)).toBeLessThan(65.5);
    expect(f.up + f.down + f.cut).toBe(CARS);
  });
});

describe('ライフゲーム', () => {
  const of = (id: string) => SEEDS.find((s) => s.id === id)!.rows;
  it('walks a glider one step down and right every four turns', () => {
    const w = new World(40, 40);
    w.put(of('glider'), 10, 10);
    const before = w.copy();
    for (let i = 0; i < 4; i++) w.step();
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) expect(w.get(x + 1, y + 1)).toBe(before.get(x, y));
  });
  it('sends out one glider every thirty turns, and beats in three', () => {
    const w = new World(140, 140);
    w.put(of('gun'), 40, 30);
    for (let i = 0; i < 30; i++) w.step();
    const one = w.count();
    for (let i = 0; i < 90; i++) w.step();
    expect(w.count()).toBe(one + 15);
    const p = new World(30, 30);
    p.put(of('pulsar'), 15, 15);
    const start = p.copy();
    p.step();
    expect(differ(p, start)).toBeGreaterThan(0);
    p.step();
    p.step();
    expect(differ(p, start)).toBe(0);
  });
  it('grows one different cell into a different world', () => {
    const a = new World(120, 80);
    a.scatter(random(4));
    const b = a.copy();
    b.set(60, 40, b.get(60, 40) ? 0 : 1);
    expect(differ(a, b)).toBe(1);
    let top = 0;
    for (let i = 0; i < 300; i++) {
      a.step();
      b.step();
      top = Math.max(top, differ(a, b));
    }
    expect(top).toBeGreaterThan(30);
    expect(lawName(LAW)).toBe('B3/S23');
  });
  it('lets a walker out of the world whole, and tells which cell makes a difference', () => {
    const w = new World(60, 60);
    w.put(of('glider'), 30, 30);
    for (let i = 0; i < 200; i++) {
      w.step();
      w.trim(20);
    }
    expect(w.count()).toBe(0);
    const quiet = new World(60, 60);
    quiet.put(['OO', 'OO'], 30, 30);
    expect(spread(quiet, 10, 10, 100)).toBe(0);
    const wild = new World(120, 80);
    wild.scatter(random(4));
    expect(Math.max(...[[60, 40], [50, 30], [70, 45]].map(([x, y]) => spread(wild, x!, y!, 200)))).toBeGreaterThan(60);
  });
});

describe('100人と100の箱', () => {
  it('lets everybody win three times in ten by following the names', () => {
    const rnd = random(12);
    let won = 0;
    for (let i = 0; i < 3000; i++) if (rings(fill(rnd))[0]!.length <= TRIES) won++;
    expect(allFind()).toBeCloseTo(0.3118, 4);
    expect(Math.abs(won / 3000 - allFind())).toBeLessThan(0.03);
  });
  it('finds a name exactly when its ring is short enough, and half the time by chance', () => {
    const rnd = random(5);
    let blind = 0;
    for (let k = 0; k < 20; k++) {
      const names = fill(rnd);
      const all = rings(names);
      expect(all.flat().toSorted((a, b) => a - b)).toEqual(Array.from({ length: PEOPLE }, (_, i) => i));
      for (let who = 0; who < PEOPLE; who++) {
        const path = search(names, who, 'follow', rnd);
        const ring = all.find((r) => r.includes(who))!;
        expect(path.length).toBe(Math.min(TRIES, ring.length));
        expect(names[path.at(-1)!] === who).toBe(ring.length <= TRIES);
        const other = search(names, who, 'blind', rnd);
        expect(new Set(other).size).toBe(other.length);
        if (names[other.at(-1)!] === who) blind++;
      }
    }
    expect(Math.abs(blind / 2000 - 0.5)).toBeLessThan(0.05);
  });
  it('stands the boxes in rings without one on top of another', () => {
    const rnd = random(31);
    const whole = [Array.from({ length: PEOPLE }, (_, i) => i)];
    for (const [w, h] of [[326, 326], [1180, 295]] as const) for (const list of [whole, ...Array.from({ length: 12 }, () => rings(fill(rnd)))]) {
      const { size, at } = circles(list, w, h);
      expect(size).toBeGreaterThan(w > 400 ? 5 : 6);
      for (let a = 0; a < PEOPLE; a++) {
        expect(at[a]![0] >= size / 2 && at[a]![0] <= w - size / 2 && at[a]![1] >= size / 2 && at[a]![1] <= h - size / 2).toBe(true);
        for (let b = a + 1; b < PEOPLE; b++) expect(Math.hypot(at[a]![0] - at[b]![0], at[a]![1] - at[b]![1])).toBeGreaterThan(size * 1.05);
      }
    }
  });
});

describe('アリ', () => {
  const walk = (a: Ant, most: number) => {
    while (a.road === null && a.steps < most && a.step());
    return a.road;
  };
  it('begins its road about ten thousand steps in, on clean paper', () => {
    const road = walk(new Ant(), 20000)!;
    expect(road).toBeGreaterThan(9900);
    expect(road).toBeLessThan(10100);
  });
  it('finds a road on littered paper too', () => {
    for (let s = 1; s <= 8; s++) {
      const [a, rnd] = [new Ant(), random(s)];
      for (let i = 0; i < 260; i++) a.set(512 + Math.floor((rnd() - 0.5) * 44), 512 + Math.floor((rnd() - 0.5) * 30));
      expect(walk(a, 150000), String(s)).not.toBeNull();
    }
  });
  it('knows every colour its laws can make', () => {
    for (const { id } of LAWS) {
      const a = new Ant(id, 256);
      for (let i = 0; i < 20000; i++) a.step();
      expect(Math.max(...a.cells)).toBeLessThan(id.length);
      expect(id).toMatch(/^[RL]+$/);
    }
  });
});

describe('大吉が出るまで引く神社', () => {
  it('leaves the line at one 大吉 in five though everybody stops at one, and two in five person by person', () => {
    const all = worshippers(random(7), 100000);
    const sum = slipCount(all);
    expect(sum.share).toBeGreaterThan(0.197);
    expect(sum.share).toBeLessThan(0.203);
    expect(sum.slips / sum.people).toBeCloseTo(5, 1);
    expect(OWN_MEAN).toBeCloseTo(0.4024, 4);
    expect(ownShare(all)).toBeCloseTo(OWN_MEAN, 2);
    expect(tied([3, 1])).toEqual([false, false, true, true]);
  });
});

describe('問いの絵', () => {
  it('tells every question in two or three pictures with a short line each, and asks one thing', () => {
    for (const { slug, ask } of EXPERIMENTS) {
      expect(ask!.steps.length, slug).toBeGreaterThanOrEqual(2);
      expect(ask!.steps.length, slug).toBeLessThanOrEqual(4);
      expect(komaOf(slug), slug).toHaveLength(ask!.steps.length);
      for (const s of ask!.steps) expect(s.length, s).toBeLessThanOrEqual(48);
      expect(ask!.q.length, ask!.q).toBeLessThanOrEqual(28);
      expect(ask!.because?.length ?? 0, ask!.because).toBeLessThanOrEqual(70);
      expect(komaOf(slug).join(''), slug).not.toMatch(/NaN|undefined/);
    }
  });
});

describe('うまい妹と、雪玉110球', () => {
  it('lets the worse thrower hit twice as many, and never with the same share of near balls', () => {
    const [her, him] = THROWERS;
    expect(Math.round(hoped(her, FIRST[0]))).toBe(39);
    expect(Math.round(hoped(him, FIRST[1]))).toBe(82);
    for (let near = 0; near <= BALLS; near += 10) expect(hoped(her, near)).toBeGreaterThan(hoped(him, near));
    for (let hers = 0; hers <= BALLS; hers += 1)
      for (let his = 0; his <= BALLS; his += 1) expect(leads(hers, his)).toBe(his - hers >= TURNS ? 'ani' : 'imo');
  });
});

describe('まっすぐな針金と、曲げた針金', () => {
  it('crosses as often on average, straight, round or crumpled', () => {
    const rnd = random(5);
    for (const wire of [straight(), ring(), crumpled(rnd), ...WIRES.map((s) => s.make())]) {
      expect(lengthOf(wire)).toBeCloseTo(LONG, 6);
      expect(sum(drops(rnd, wire, 100000)) / 100000).toBeCloseTo(onAverage(), 1);
    }
  });
  it('lets a ring as wide as the boards cross exactly twice, every time', () => {
    const rnd = random(2);
    const wire = ring(Math.PI * GAP, 3000);
    expect(new Set(drops(rnd, wire, 5000))).toEqual(new Set([2]));
  });
  it('keeps the length however it is bent or opened out, and marks every place it counts', () => {
    const rnd = random(9);
    let wire = straight();
    for (let i = 0; i < 12; i++) {
      wire = bend(rnd, wire);
      expect(lengthOf(wire)).toBeCloseTo(LONG, 6);
    }
    for (const t of [0, 0.5, 1]) expect(lengthOf(unbent(wire, t))).toBeCloseTo(LONG, 6);
    const flat = unbent(wire, 1);
    expect(Math.max(...flat.map((p) => p[0])) - Math.min(...flat.map((p) => p[0]))).toBeCloseTo(LONG, 6);
    for (let i = 0; i < 50; i++) {
      const f = fall(rnd);
      expect(places(wire, f)).toHaveLength(crossings(wire, f));
    }
  });
  it('tells a length it was never told, nearly always within 3 in 100', () => {
    const rnd = random(11);
    let near = 0;
    for (let i = 0; i < 300; i++) {
      const long = 30 + rnd() * 60;
      const wire = crumpled(rnd, long);
      if (Math.abs(lengthFrom(sum(drops(rnd, wire, MEASURE)), MEASURE) / long - 1) < 0.03) near++;
    }
    expect(near).toBeGreaterThan(285);
    expect(DROPS).toBe(1000);
  });
});

describe('ちがうカードから歩きはじめた2人', () => {
  it('steps the number on the card, five for a picture card, and never past the end', () => {
    expect([0, 9, 10, 11, 12, 13].map(stepOf)).toEqual([1, 10, 5, 5, 5, 1]);
    const rnd = random(3);
    for (let i = 0; i < 200; i++) {
      const p = walkedPack(rnd);
      expect(new Set(p).size).toBe(WALKED);
      const at = cardWalk(p, i % 10);
      for (let k = 1; k < at.length; k++) expect(at[k]! - at[k - 1]!).toBe(stepOf(p[at[k - 1]!]!));
      expect(at.at(-1)! + stepOf(p[at.at(-1)!]!)).toBeGreaterThanOrEqual(WALKED);
    }
  });
  it('keeps two together once they have stood on one card', () => {
    const rnd = random(4);
    for (let i = 0; i < 500; i++) {
      const p = walkedPack(rnd);
      const [a, b] = two(rnd);
      expect(a).not.toBe(b);
      expect(other(rnd, a)).not.toBe(a);
      const x = cardWalk(p, a);
      if (x.some((k) => cardWalk(p, b).includes(k))) expect(endOf(p, b)).toBe(x.at(-1));
    }
  });
  it('ends on the same card about 82 times in 100, and the trick from the first card about 85', () => {
    expect(bothStop(random(8), 100000) / 100000).toBeCloseTo(0.824, 2);
    expect(trickWorks(random(9), 100000)).toBeCloseTo(0.854, 2);
  });
});

describe('あみだくじ、どこを選ぶ？', () => {
  it('gets the exact chances: every ladder of five rungs counted one by one', () => {
    for (const target of [0, 3]) {
      const hit = Array<number>(UPRIGHTS).fill(0);
      for (let n = 0; n < 7 ** 5; n++) hit[startFor(Array.from({ length: 5 }, (_, k) => Math.floor(n / 7 ** k) % 7), target)]!++;
      chances(5, target).forEach((p, i) => expect(p).toBeCloseTo(hit[i]! / 7 ** 5, 12));
    }
  });
  it('is 44 in 100 from above the prize with ten rungs, and under 1 in 10000 from the far side', () => {
    const p = chances(RUNGS);
    expect(p.map((v) => Math.round(v * 1000) / 10)).toEqual([43.7, 31.4, 16.4, 6.3, 1.8, 0.4, 0.1, 0]);
    expect(p[7]).toBeLessThan(0.0001);
    for (const n of [...COUNTS, 300]) expect(chances(n).reduce((a, b) => a + b)).toBeCloseTo(1, 12);
  });
  it('agrees with a hundred thousand ladders drawn by lot', () => {
    const rnd = random(11);
    const hit = Array<number>(UPRIGHTS).fill(0);
    for (let i = 0; i < 100000; i++) hit[startFor(ladder(rnd), 0)]!++;
    chances(RUNGS).forEach((p, i) => expect(hit[i]! / 100000).toBeCloseTo(p, 2));
  });
  it('walks down and back up the same way, and everybody ends somewhere else', () => {
    const rnd = random(3);
    for (let i = 0; i < 200; i++) {
      const gaps = ladder(rnd, 20);
      const ends = Array.from({ length: UPRIGHTS }, (_, s) => downOf(gaps, s));
      expect(new Set(ends).size).toBe(UPRIGHTS);
      ends.forEach((e, s) => (expect(startFor(gaps, e)).toBe(s), expect(trail(gaps, s).at(-1)).toBe(e)));
    }
  });
  it('gives what the page says about fair ladders and a family one', () => {
    expect(fairFrom(0.01)).toBe(177);
    expect(chances(100)[0]).toBeCloseTo(0.152, 3);
    expect(chances(100)[7]).toBeCloseTo(0.098, 3);
    // Eight people adding a rung each, anywhere.
    expect(chances(RUNGS + 8)[0]).toBeCloseTo(0.337, 3);
    expect(chances(RUNGS, 3)[3]).toBeCloseTo(0.238, 3);
  });
});

describe('年賀状を1回だけ出し忘れると？', () => {
  const once = (who: 0 | 1) => (at: number, w: 0 | 1) => at === 2 && w === who;
  const sent = (years: ReturnType<typeof cardYears>) => years.map((y) => `${+y.sent[0]}${+y.sent[1]}`);
  it('takes turns for ever after one forgotten card, and stops when the other chain is broken too', () => {
    expect(sent(cardYears(7, once(0)))).toEqual(['11', '11', '01', '10', '01', '10', '01']);
    expect(sent(cardYears(30, once(1))).slice(3).every((s, i, a) => s !== '11' && s !== '00' && s !== a[i - 1])).toBe(true);
    // A second slip in the chain that is left: silence.
    expect(sent(cardYears(7, (at, w) => (at === 2 && w === 0) || (at === 3 && w === 0)))).toEqual(['11', '11', '01', '00', '00', '00', '00']);
    // Both in the same year.
    expect(sent(cardYears(5, (at) => at === 1, BOTH))).toEqual(['11', '00', '00', '00', '00']);
    expect(stateOf(cardYears(3, once(0)).at(-1)!.next)).toBe('turns');
  });
  it('mends by a reply in January, a year later when only the other one answers', () => {
    expect([mendsIn(0, NOBODY), mendsIn(1, NOBODY)]).toEqual([null, null]);
    expect([mendsIn(0, BOTH), mendsIn(1, BOTH)]).toEqual([1, 1]);
    expect([mendsIn(0, [true, false]), mendsIn(1, [true, false])]).toEqual([1, 2]);
    expect([mendsIn(0, [false, true]), mendsIn(1, [false, true])]).toEqual([2, 1]);
  });
  it('works out the shares exactly, and a thousand pairs come near', () => {
    for (const p of [0.01, 0.03, 0.1]) {
      const chain = (1 - p) ** 30;
      expect(cardShares(p).both).toBeCloseTo(chain * chain, 10);
      expect(cardShares(p).turns).toBeCloseTo(2 * chain * (1 - chain), 10);
      expect(cardShares(p, BOTH).none).toBeCloseTo(1 - (1 - p * p) ** 30, 10);
      const got = cardPairs(random(9), p, 4000);
      RULES.forEach((r, k) => {
        const want = cardShares(p, r.jan);
        for (const s of ['both', 'turns', 'none'] as const) expect(Math.abs(got[k]![s] - want[s])).toBeLessThan(0.025);
      });
    }
  });
});

describe('地球をひと回りするひも', () => {
  it('stands sixteen centimetres off anything, once a metre is put in', () => {
    expect(lifted(1)).toBeCloseTo(0.159, 3);
    for (const b of ROUND_ONE) expect((b.across * Math.PI + 1) / (2 * Math.PI) - b.across / 2).toBeCloseTo(lifted(1), 6);
    expect(largest(lifted(1))!.id).toBe('neko');
    expect(largest(lifted(0.1))!.id).toBe('ari');
    expect(largest(0)).toBeUndefined();
    expect(UNDER.every((g) => g.needs < lifted(1))).toBe(true);
  });
  it('goes 121 metres up when all of it is pulled to one point, and uses just that much rope', () => {
    const { high, touch } = peak(1);
    expect(Math.round(high)).toBe(121);
    expect(Math.round(touch / 1000)).toBe(39);
    expect(ADDS.map((a) => peak(a).high.toFixed(1))).toEqual(['1.2', '5.6', '26.2', '121.4', '563.6']);
    // On a ball of one metre there is no rounding to fear: two straight ends against the arc under them.
    const small = peak(1, 1);
    expect(2 * (Math.sqrt((1 + small.high) ** 2 - 1) - Math.acos(1 / (1 + small.high)))).toBeCloseTo(1, 9);
    expect(EARTH).toBeCloseTo(6_366_198, 0);
  });
  it('shows beside it what is known to be so high, and writes lengths short', () => {
    expect(ADDS.map((a) => beside(peak(a).high).at(-1)!.id)).toEqual(['neko', 'hito', 'ie', 'biru', 'tawa']);
    for (const a of ADDS) expect(beside(peak(a).high).at(-1)!.high).toBeLessThan(peak(a).high);
    expect(TALL.map((x) => x.high)).toEqual(TALL.map((x) => x.high).toSorted((a, b) => a - b));
    expect(ADDS.map(addOf)).toEqual(['1mm', '1cm', '10cm', '1m', '10m']);
    expect(ROUND_ONE.map((b) => rope(b.across * Math.PI))).toEqual(['22cm', '69cm', '314m', '4万km', '45万km']);
    expect(rope(5000)).toBe('5km');
  });
});

describe('のびるもちの上を歩くカメ', () => {
  it('arrives when the known formula says, at every speed of the knob', () => {
    expect(Math.round(arrival(GROW))).toBe(295);
    expect(span(arrival())).toBe('4分55秒');
    expect(mochiSize(lengthAt(arrival()))).toBe('14.8m');
    for (let v = SPEEDS.min; v <= SPEEDS.max; v++) {
      expect(arrival(v)).toBeCloseTo((START / v) * (Math.exp(v) - 1), 6);
      expect(shareAt(arrival(v), v)).toBeCloseTo(1, 9);
      expect(shareAt(timeAt(0.5, v), v)).toBeCloseTo(0.5, 9);
    }
    expect([span(arrival(1)), span(arrival(8)), mochiSize(27), mochiSize(29_800)]).toEqual(['17秒', '1時間2分', '27cm', '298m']);
  });
  it('agrees with walking it in small steps, and never loses a share of the way', () => {
    const dt = 0.001;
    let [at, last] = [0, 0];
    for (let t = 0; at < lengthAt(t); t += dt) {
      at = ((at + dt) * lengthAt(t + dt)) / lengthAt(t);
      const share = at / lengthAt(t + dt);
      expect(share >= last).toBe(true);
      last = share;
      if (t > 400) break;
    }
    expect(last).toBeGreaterThanOrEqual(1);
  });
});

describe('毎日じゃんけんの逆転', () => {
  it('counts a change only when the lead passes to the other', () => {
    expect(turnsOf([0, 1, 0, 1, 0, -1, 0, -1, 0, 1])).toEqual([5, 9]);
    expect(elderDays([0, 1, 0, -1, -2])).toBe(2);
  });
  it('works out the chances: the sum, day by day, and homes played out', () => {
    // Day by day: where the score stands, who led last, how often it has changed.
    let now = new Map([['0,0,0', 1]]);
    for (let day = 0; day < DAYS; day++) {
      const next = new Map<string, number>();
      for (const [key, p] of now) {
        const [at, lead, n] = key.split(',').map(Number) as [number, number, number];
        for (const v of [at + 1, at - 1]) {
          const who = Math.sign(v) || lead;
          const to = `${v},${who},${n + (lead && who !== lead ? 1 : 0)}`;
          next.set(to, (next.get(to) ?? 0) + p / 2);
        }
      }
      now = next;
    }
    const law = changeLaw();
    const stepped = law.map(() => 0);
    for (const [key, p] of now) stepped[Number(key.split(',')[2])]! += p;
    law.forEach((p, r) => expect(stepped[r]).toBeCloseTo(p, 10));
    expect(meanChanges()).toBeCloseTo(7.127, 3);
    expect(law.indexOf(Math.max(...law))).toBe(0);
    const days = daysLaw();
    expect(lopsided(days)).toBeCloseTo(0.414, 3);
    expect(between(days, 0.45, 0.55)).toBeCloseTo(0.063, 3);
    const rnd = random(3);
    const homes = Array.from({ length: 20000 }, () => year(rnd));
    expect(homes.reduce((a, y) => a + turnsOf(y).length, 0) / homes.length).toBeCloseTo(meanChanges(), 0);
    expect(homes.filter((y) => Math.max(elderDays(y), DAYS - elderDays(y)) > 0.9 * DAYS).length / homes.length).toBeCloseTo(lopsided(days), 1);
    expect([0.5, 0.55].map((p) => youngerAhead(p))).toEqual([expect.closeTo(0.5, 9), expect.closeTo(0.0276, 4)]);
  }, 30000);
});

describe('その場でためす', () => {
  /** What a run has to show for the answer in the list to be right, whatever the luck. */
  const holds: Record<string, (q: Quick) => boolean> = {};
  const share = (q: Quick, bin = 0) => (q.kind === 'split' ? q.falls.filter((f) => f === bin).length / q.falls.length : NaN);
  const near = (lo: number, hi: number) => (q: Quick) => share(q) > lo && share(q) < hi;
  const on = (lo: number, hi: number) => (q: Quick) => q.kind === 'spread' && (q.end === 'mean' ? mean(q.falls) : median(q.falls)) > lo && (q.end === 'mean' ? mean(q.falls) : median(q.falls)) < hi;
  Object.assign(holds, {
    'monty-hall': near(0.58, 0.75), hako: near(0.25, 0.38), seki: near(0.43, 0.57), mikan: near(0.3, 0.44), osaki: near(0.27, 0.4), erebeta: near(0.84, 0.94), shikaru: near(0.8, 0.93), janken: near(0.91, 0.98), kensa: near(0.02, 0.25), tomodachi: near(0.7, 0.95), omikuji: near(0.17, 0.23),
    gyakuten: on(6, 8.3), tanjobi: on(20, 26), bus: on(8.5, 11.5), gacha: on(26, 33), soba: on(2.9, 3.7), kiru: on(14, 18), kiroku: on(4.7, 5.7), watasu: on(45, 57),
    koukan: (q: Quick) => q.kind === 'rows' && Math.abs(mean(q.rows[0]!.hits) - mean(q.rows[1]!.hits)) < 0.05,
    saikoro: (q: Quick) => q.kind === 'rows' && q.rows.every((r) => mean(r.hits) < 0.5),
    kasa: (q: Quick) => q.kind === 'rows' && mean(q.rows[1]!.hits) > 0.01 && mean(q.rows[2]!.hits) < 0.0115,
    'make-make': (q: Quick) => q.kind === 'lines' && q.lines.every((l) => (l.at.at(-1)! > 0) === !!l.main),
    michi: (q: Quick) => q.kind === 'lines' && q.lines[0]!.at[0] === 65 && Math.round(q.lines[0]!.at.at(-1)!) === 80,
    hakushu: (q: Quick) => q.kind === 'lines' && q.lines[0]!.at[5]! < 30 && q.lines[0]!.at[6]! > 60,
    senkyo: (q: Quick) => q.kind === 'votes' && new Set(q.ways.map((w) => w.win)).size === 3,
    ichimoji: (q: Quick) => q.kind === 'digits',
    daikon: (q: Quick) => q.kind === 'lines' && q.lines[0]!.at[0] === 100 && q.lines[0]!.at.at(-1) === 50,
    yukidama: (q: Quick) => { if (q.kind !== 'rows') return false; const [a, b, c, d, e, f] = q.rows.map((r) => mean(r.hits)); return a! > b! && c! > d! && f! > e! * 2; },
    harigane: (q: Quick) => { if (q.kind !== 'lines') return false; const [a, b] = q.lines.map((l) => l.at.at(-1)!); return a! > 1800 && a! < 2020 && Math.abs(a! - b!) < a! * 0.08; },
    'kazoe-aruki': near(0.76, 0.89),
    'nobiru-mochi': (q: Quick) => q.kind === 'mochi' && shareAt(arrival(q.grow), q.grow) === 1,
    himo: (q: Quick) => q.kind === 'rope' && largest(lifted(q.more))!.id === 'neko',
    nengajo: (q: Quick) => q.kind === 'years' && q.rows.slice(1).every((y, i, a) => y.sent[0] !== y.sent[1] && (!i || y.sent[0] !== a[i - 1]!.sent[0])),
    amidakuji: (q: Quick) => q.kind === 'digits' && q.cols === 8 && ((s: number[]) => s[0]! > 380 && s[0]! < 500 && s[0]! > s[1]! && s[1]! > s[2]! && s[7]! < 5)(Array.from({ length: 8 }, (_, i) => q.falls.filter((f) => f === i + 1).length)),
    ari: (q: Quick) => { if (q.kind !== 'ant') return false; for (let i = 0; i < q.steps; i++) q.ant.step(); return q.ant.road !== null; },
    life: (q: Quick) => { if (q.kind !== 'worlds') return false; for (let i = 0; i < q.turns; i++) (q.a.step(), q.b.step()); return differ(q.a, q.b) > 40; },
  });
  it('runs by itself for every question but one', () => {
    expect(EXPERIMENTS.filter((e) => !hasQuick(e.slug)).map((e) => e.slug)).toEqual(['detarame']);
  });
  // One test a question: all of them together came too near the time allowed for one.
  it.each(EXPERIMENTS.filter((e) => hasQuick(e.slug)).map((e) => e.slug))('%s comes out as the answer says', (slug) => {
    for (const seed of [1, 2, 3, 4]) {
      const run = () => quick(slug, random(seed), [1, 1, 2, 9]);
      const right = holds[slug]!(run());
      expect(right, right ? slug : `${slug} ${seed}: ${told(run())}`).toBe(true);
    }
  });
  it('reads the number out of a choice', () => {
    expect(guessAt('30回くらい')).toBe(30);
    expect(guessAt('どちらも同じ')).toBeNull();
  });
});

describe('勘で答える10問', () => {
  const [a, b, c] = EXPERIMENTS;
  const wrong = (n: number) => (n === 0 ? 1 : 0);

  it('lets a guess change until the result has been seen, and never after', () => {
    let all = guessed({}, a!.slug, 1);
    all = guessed(all, a!.slug, a!.ask!.answer);
    expect(markOf(a!, all)).toBe('open');
    all = guessed(watched(all, a!.slug), a!.slug, wrong(a!.ask!.answer));
    expect(markOf(a!, all)).toBe('right');
    all = watched(guessed(all, b!.slug, wrong(b!.ask!.answer)), b!.slug);
    all = watched(all, c!.slug);
    expect(score(EXPERIMENTS, all)).toMatchObject({ right: 1, wrong: 1, open: EXPERIMENTS.length - 3 });
    expect(markOf(c!, all)).toBe('seen');
    expect(shareLine(EXPERIMENTS, all)).toBe(`勘で答える${EXPERIMENTS.length}問　○×${'・'.repeat(EXPERIMENTS.length - 2)}\n2問こたえて、当たったのは1問でした。`);
    expect(shareLine(EXPERIMENTS, {})).toBeNull();
  });

  it('has a guess of the tortoise for every question, about as good as chance, and shows it only after one\'s own', () => {
    expect(Object.keys(KAME).sort()).toEqual(EXPERIMENTS.map((e) => e.slug).sort());
    for (const e of EXPERIMENTS) expect(e.ask!.choices[KAME[e.slug]!], e.slug).toBeTruthy();
    const right = EXPERIMENTS.filter(kameRight).length;
    expect(right).toBeGreaterThan(EXPERIMENTS.length * 0.15);
    expect(right).toBeLessThan(EXPERIMENTS.length * 0.5);
    const his = a!.ask!.choices[KAME[a!.slug]!]!;
    expect(kameSays(a!, {})).not.toContain(his);
    const picked = guessed({}, a!.slug, a!.ask!.answer);
    expect(kameSays(a!, picked)).toBe(`カメの部長は「${his}」にしました。`);
    expect(kameSays(a!, picked)).not.toContain('はずれ');
    expect(kameSays(a!, watched(picked, a!.slug))).toContain('はずれ');
    const all = EXPERIMENTS.reduce((m, e) => watched(guessed(m, e.slug, 0), e.slug), {});
    expect(kameScore(EXPERIMENTS, all)).toBe(right);
  });

  it('reads back what it kept, and only that', () => {
    const all = watched(guessed({}, a!.slug, 2), a!.slug);
    expect(parseGuesses(JSON.stringify(all))).toEqual(all);
    for (const raw of [null, 'nope', '[1]', '7', '{"a":{"pick":99},"B c":{"pick":1},"d":null}']) expect(parseGuesses(raw)).toEqual({});
  });

  it('does not always put the right choice in the same place', () => {
    const at = EXPERIMENTS.map((e) => e.ask!.answer);
    for (const n of [0, 1, 2]) expect(at.filter((x) => x === n).length, `choice ${n}`).toBeLessThanOrEqual(Math.ceil(EXPERIMENTS.length / 3));
    for (const e of EXPERIMENTS) expect(e.ask!.choices[e.ask!.answer], e.slug).toBeTruthy();
  });
});

describe('でたらめに、押してください', () => {
  it('cannot foretell a coin', () => {
    const rnd = random(5);
    const all = Array.from({ length: 200 }, () => coin(rnd, 100));
    const mean = all.reduce((n, c) => n + c.hits, 0) / all.length;
    expect(mean).toBeGreaterThan(49);
    expect(mean).toBeLessThan(51);
    expect(middle(all.map((c) => c.run))).toBeGreaterThanOrEqual(6);
  });

  it('finds the habit of somebody who changes sides too often', () => {
    // People who try to be random change sides about 6 times out of 10, and hardly ever press the same side four times.
    const rnd = random(8);
    const rates = Array.from({ length: 60 }, () => {
      const r = new Reader();
      for (let i = 0; i < 100; i++) {
        const last = r.presses.at(-1) ?? 0;
        const run = longestRun(r.presses.slice(-3).filter((p, k, a) => a.slice(k).every((q) => q === last)));
        r.press((rnd() < (run >= 3 ? 0.9 : 0.62) ? 1 - last : last) as 0 | 1);
      }
      return r.hits;
    });
    expect(rates.reduce((a, b) => a + b, 0) / rates.length).toBeGreaterThan(56);
  });

  it('says its guess before the press and gives its reason truly', () => {
    const r = new Reader();
    for (let i = 0; i < 40; i++) r.press((i % 3 === 2 ? 1 : 0) as 0 | 1);
    const g = r.guess();
    expect(g.side).toBe(40 % 3 === 2 ? 1 : 0);
    const text = r.presses.join('');
    const key = g.after.join('');
    let [same, times] = [0, 0];
    for (let i = key.length; i < text.length; i++) if (text.slice(i - key.length, i) === key) (times++, (same += Number(text[i] === String(g.side))));
    expect([g.same, g.times]).toEqual([same, times]);
    expect(turns([0, 1, 1, 0])).toBe(2);
    expect(longestRun([0, 1, 1, 1, 0])).toBe(3);
  });
});

describe('ガチャ', () => {
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

  it('expects 7381/252 spins for ten kinds, a whole ten of them for the last one', () => {
    expect(fullSet(10)).toBeCloseTo(7381 / 252, 10);
    expect(waitFor(10, 9)).toBe(10);
    expect(fullSet(1)).toBe(1);
    expect(TOYS.length).toBe(10);
  });

  it('collects about that many when really spun', () => {
    const rnd = random(5);
    const all = Array.from({ length: 20000 }, () => collect(rnd, 10));
    expect(all.every((w) => w.length === 10 && w[0] === 1)).toBe(true);
    expect(mean(all.map((w) => w.reduce((a, b) => a + b, 0)))).toBeCloseTo(7381 / 252, 0);
    expect(mean(all.map((w) => w[9]!))).toBeCloseTo(10, 0);
  });

  it('needs fewer spins each when two hand each other their doubles', () => {
    // Until every kind has come twice: kinds × ∫ 1 − (1 − e^−t (1 + t))^kinds dt
    let exact = 0;
    for (let t = 0.005; t < 60; t += 0.01) exact += 10 * (1 - (1 - Math.exp(-t) * (1 + t)) ** 10) * 0.01;
    const rnd = random(8);
    const both = mean(Array.from({ length: 20000 }, () => pair(rnd, 10)));
    expect(both).toBeCloseTo(exact, 0);
    expect(both / 2).toBeLessThan(fullSet(10));
  });
});

describe('プレゼント交換', () => {
  const some = (n: number) => 1 - chanceNone(n);

  it('gives somebody their own back about as often with 100 as with 10', () => {
    expect(some(2)).toBeCloseTo(1 / 2, 10);
    expect(some(3)).toBeCloseTo(2 / 3, 10);
    expect(some(4)).toBeCloseTo(15 / 24, 10);
    expect(some(10)).toBeCloseTo(1 - 1 / Math.E, 6);
    expect(some(100)).toBeCloseTo(1 - 1 / Math.E, 12);
  });

  it('does so when really mixed: one person on average gets their own back', () => {
    const rnd = random(11);
    for (const n of [10, 100]) {
      const all = parties(rnd, n, 20000);
      expect(all.filter((k) => k > 0).length / all.length).toBeCloseTo(some(n), 1);
      expect(all.reduce((a, b) => a + b, 0) / all.length).toBeCloseTo(1, 1);
    }
    expect([...shuffle(rnd, 30)].sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i));
  });

  it('never does in a ring where everybody hands theirs to the right', () => {
    const rnd = random(12);
    for (const n of [2, 10, 100]) {
      for (let t = 0; t < 200; t++) {
        const { order, holds } = ringSwap(rnd, n);
        expect(own(holds)).toEqual([]);
        expect(holds[order[0]!]).toBe(order[1]);
        expect(new Set(holds).size).toBe(n);
      }
    }
  });
});

describe('席をまちがえた新幹線', () => {
  /** Every way a car can fill, each with its chance: the choices are fed to `board` one by one. */
  const every = (n: number) => {
    let [ok, all] = [0, 0];
    const walk = (picks: number[], weight: number) => {
      let i = 0;
      const ride = board(() => picks[i++] ?? 0, n);
      // The first one and everybody pushed choose among the seats that are left.
      const next = [0, ...ride.pushed][picks.length];
      if (next === undefined) {
        all += weight;
        if (ride.ok) ok += weight;
        return;
      }
      const free = n - next;
      for (let k = 0; k < free; k++) walk([...picks, (k + 0.5) / free], weight / free);
    };
    walk([], 1);
    return { ok, all };
  };

  it('lets the last one have their own seat exactly half the time, however many seats', () => {
    for (let n = 2; n <= 8; n++) {
      const { ok, all } = every(n);
      expect(all).toBeCloseTo(1, 10);
      expect(ok).toBeCloseTo(0.5, 10);
    }
    for (const n of [10, 50, 100]) expect(rides(random(n), n, 20000).at(-1)! / 20000).toBeCloseTo(0.5, 1);
  });

  it('seats everybody once, in their own seat whenever it is free', () => {
    const rnd = random(31);
    for (let t = 0; t < 500; t++) {
      const { sat, pushed, ok } = board(rnd, 100);
      expect(new Set(sat).size).toBe(100);
      sat.forEach((seat, who) => {
        if (who === 0) return;
        const found = sat.slice(0, who).includes(who);
        expect(pushed.includes(who)).toBe(found);
        if (!found) expect(seat).toBe(who);
      });
      // The seat left for the last one is their own or the one of the first.
      expect([0, 99]).toContain(sat[99]);
      expect(ok).toBe(sat[99] === 99);
    }
  });
});

describe('3つのサイコロ', () => {
  const ring = (k: number) => arrows(k).map((e) => [DICE[e.from]!.name, DICE[e.to]!.name, e.win, e.all]);

  it('goes round: each die beats the next in at least 58 of 100 cases', () => {
    expect(ring(1)).toEqual([['黒', '白', 21, 36], ['白', '黄色', 21, 36], ['黄色', '黒', 25, 36]]);
    for (const e of arrows(1)) expect(e.win / e.all).toBeGreaterThan(0.58);
    // Whatever is picked first, there is one that beats it.
    for (const mine of [0, 1, 2]) expect(odds(answerTo(mine), mine, 1).win).toBeGreaterThan(18);
  });

  it('goes round the other way with two of each', () => {
    expect(ring(2)).toEqual([['白', '黒', 765, 1296], ['黄色', '白', 765, 1296], ['黒', '黄色', 671, 1296]]);
    for (const k of [1, 2]) for (const e of arrows(k)) expect(odds(e.from, e.to, k).tie).toBe(0);
  });

  it('has nothing to tell them apart on average, and rolls as it counts', () => {
    for (const d of DICE) expect(totals(d.faces, 1).reduce((a, b) => a + b)).toBe(21);
    const rnd = random(5);
    for (const k of [1, 2]) {
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
        let won = 0;
        for (let i = 0; i < 40000; i++) {
          const t = toss(rnd, a, b, k);
          if (t.x > t.y) won++;
        }
        const n = odds(a, b, k);
        expect(won / 40000).toBeCloseTo(n.win / n.all, 1);
      }
    }
  });
});

describe('いちばん大きいみかん', () => {
  it('passes 37 of 100 at best, and then wins 37.1%', () => {
    expect(bestPass(100)).toBe(37);
    expect(getLargest(37)).toBeCloseTo(0.371, 3);
    expect(getLargest(0)).toBe(0.01);
    expect(getLargest(99)).toBeCloseTo(0.01, 5);
    // The small cases are known by hand.
    expect([bestPass(3), getLargest(1, 3), bestPass(4)]).toEqual([1, 0.5, 1]);
  });

  it('counts the same as every order of five, tried one by one', () => {
    const orders = (left: number[]): number[][] => (left.length ? left.flatMap((x) => orders(left.filter((y) => y !== x)).map((rest) => [x, ...rest])) : [[]]);
    const all = orders([1, 2, 3, 4, 5]);
    for (let pass = 0; pass < 5; pass++) {
      const won = all.filter((o) => o[take(o, pass).at] === 5).length;
      expect(won / all.length).toBeCloseTo(getLargest(pass, 5), 10);
    }
  });

  it('runs as it counts, and often ends with the last one', () => {
    const rnd = random(3);
    for (const pass of [0, 10, 37, 80]) {
      const n = boxes100(rnd, pass, 20000);
      expect(n.won + n.other + n.stuck).toBe(n.times);
      expect(n.won / n.times).toBeCloseTo(getLargest(pass), 1);
    }
    const n = boxes100(rnd, 37, 20000);
    expect(n.stuck / n.times).toBeCloseTo(0.37, 1);
    // What is left at the end is any of the others.
    expect(n.stuckRanks / n.stuck).toBeGreaterThan(45);
    expect(n.stuckRanks / n.stuck).toBeLessThan(58);
  });

  it('takes the first one larger than all that went by, or the last', () => {
    expect(take([3, 1, 2, 5, 9], 2)).toEqual({ at: 3, stuck: false });
    expect(take([9, 1, 2, 5, 3], 2)).toEqual({ at: 4, stuck: true });
    expect(rankOf([9, 1, 2, 5, 3], 4)).toBe(3);
  });

  it('draws twelve that can be told apart', () => {
    const rnd = random(11);
    for (let i = 0; i < 200; i++) {
      const w = widths(rnd).sort((a, b) => a - b);
      expect(w).toHaveLength(12);
      expect(w[0]).toBeGreaterThan(0.25);
      expect(w[11]).toBeLessThanOrEqual(1);
      for (let k = 1; k < 12; k++) expect(w[k]! - w[k - 1]!).toBeGreaterThan(0.015);
    }
  });
});

describe('傘が何本あればぬれない', () => {
  it('moves an umbrella only when it rains and there is one', () => {
    const day = start(3);
    expect(day.at).toEqual([2, 1]);
    expect(walk(day, false)).toEqual({ rain: false, took: false, wet: false });
    expect(day.at).toEqual([2, 1]);
    expect(walk(day, true).took).toBe(true);
    expect(day.at).toEqual([3, 0]);
    const none = start(0);
    expect(walk(none, true).wet).toBe(true);
    expect([none.walked, none.wet]).toEqual([1, 1]);
  });
  it('gets wet as often as the formula says, and needs 21 umbrellas', () => {
    expect(share(1)).toBeCloseTo(0.1235, 3);
    expect(share(2)).toBeCloseTo(0.0778, 3);
    expect(share(5)).toBeCloseTo(0.0368, 3);
    expect(needed()).toBe(21);
    for (const n of [1, 2, 5]) expect(wetWalks(random(n), n, 200000) / 200000).toBeCloseTo(share(n), 2);
  });
});

describe('そばの端を結ぶと輪はいくつ', () => {
  it('closes a loop only when both ends are of one noodle', () => {
    const b = bowl(3);
    expect(tie(b, 1, 2)).toBe(false);
    expect(ringsOf(b)).toEqual([]);
    expect(tie(b, 3, 0)).toBe(true);
    expect(tie(b, 4, 5)).toBe(true);
    expect([b.loops, b.loose.length]).toEqual([2, 0]);
    expect(ringsOf(b).map((r) => r.length)).toEqual([2, 1]);
    expect(() => tie(b, 0, 1)).toThrow();
  });
  it('uses every noodle once, and counts the same loops', () => {
    const rnd = random(4);
    for (let i = 0; i < 200; i++) {
      const b = bowl(BY_HAND);
      while (b.loose.length) tie(b, ...pickTwo(rnd, b));
      const all = ringsOf(b);
      expect(all).toHaveLength(b.loops);
      expect(all.flat().sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    }
  });
  it('makes as few loops as the sum says', () => {
    expect(meanRings(1)).toBe(1);
    expect(meanRings(100)).toBeCloseTo(3.2843, 3);
    expect(meanRings(10000)).toBeCloseTo(5.59, 2);
    const rnd = random(9);
    let total = 0;
    for (let i = 0; i < 20000; i++) total += tieAll(rnd, 100);
    expect(total / 20000).toBeCloseTo(meanRings(100), 1);
  });
});

describe('お先にどうぞ', () => {
  /** How often `b` shows before `a`, by going through what can happen toss by toss. */
  const solve = (a: number, b: number) => {
    // States: nothing, one coin (2), two coins (4), then the last two after each further coin.
    let at = new Map<string, number>([['', 1]]);
    let won = 0;
    for (let n = 0; n < 400; n++) {
      const next = new Map<string, number>();
      for (const [seen, p] of at)
        for (const c of ['表', '裏']) {
          const s = (seen + c).slice(-3);
          if (s === nameOf(b)) won += p / 2;
          else if (s !== nameOf(a)) next.set(s, (next.get(s) ?? 0) + p / 2);
        }
      at = next;
    }
    return won;
  };

  it('answers with the middle turned over and the first two', () => {
    for (const run of RUNS) {
      const [a, b] = coinsOf(run);
      expect(coinsOf(reply(run))).toEqual([1 - b, a, b]);
      expect(runOf(coinsOf(run))).toBe(run);
    }
  });

  it('knows the odds of every pair exactly', () => {
    for (const a of RUNS) for (const b of RUNS) {
      if (a === b) continue;
      const [n, all] = penney(a, b);
      expect(n / all, `${nameOf(a)} ${nameOf(b)}`).toBeCloseTo(solve(a, b), 9);
    }
  });

  it('lets the one who answers have the better of it, by the best there is', () => {
    expect(RUNS.map((run) => penney(run, reply(run)).join('/'))).toEqual(['7/8', '3/4', '2/3', '2/3', '2/3', '2/3', '3/4', '7/8']);
    for (const run of RUNS) {
      const best = Math.max(...RUNS.filter((r) => r !== run).map((r) => solve(run, r)));
      expect(solve(run, reply(run))).toBeCloseTo(best, 9);
    }
  });

  it('plays it out to the first of the two', () => {
    const rnd = random(4);
    const [mine, his] = [3, reply(3)];
    let won = 0;
    for (let i = 0; i < 20000; i++) {
      const g = play(rnd, mine, his);
      expect(runOf(g.tosses.slice(-3))).toBe(g.winner ? his : mine);
      won += g.winner;
    }
    expect(won / 20000).toBeCloseTo(2 / 3, 1);
  });
});

describe('トランプを何回きるか', () => {
  const sorted = (pack: number[]) => [...pack].sort((a, b) => a - b);
  const after = (way: Way, times: number) => {
    const rnd = random(8);
    const t = tally(times);
    for (let i = 0; i < 4000; i++) follow(rnd, way, t);
    return { kept: t.kept.map((v) => v / t.packs), named: t.named.map((v) => v / t.packs) };
  };

  it('keeps all 52 cards, whichever way they are shuffled', () => {
    const rnd = random(3);
    for (const way of ['hindu', 'riffle'] as const) expect(sorted(shuffled(rnd, way, newPack()))).toEqual(newPack());
    expect([kept(newPack()), named(newPack())]).toEqual([PAIRS, CARDS]);
  });

  it('turns the packets round in ヒンズー and keeps each as it was', () => {
    const packets = pulls(random(5), newPack());
    expect(packets.slice().reverse().flat()).toEqual(newPack());
    for (const p of packets.slice(1)) expect(p.length >= PULL[0] && p.length <= PULL[1]).toBe(true);
    expect(kept(packets.flat())).toBe(CARDS - packets.length);
  });

  it('drops the two halves into each other in リフル', () => {
    const { cut, pack } = riffle(random(5), newPack());
    expect(pack.filter((c) => c < cut)).toEqual(newPack().slice(0, cut));
    expect(pack.filter((c) => c >= cut)).toEqual(newPack().slice(cut));
  });

  it('leaves about 16 pairs after ten ヒンズー and about one after seven リフル, as the page says', () => {
    const hindu = after('hindu', 10);
    const riffled = after('riffle', 7);
    expect(Math.round(hindu.kept[10]!)).toBe(16);
    expect(Math.round(riffled.kept[7]!)).toBe(1);
    expect(hindu.named[10]!).toBeGreaterThan(17);
    expect(riffled.named[7]!).toBeLessThan(namedByLuck() + 0.5);
  });
});

describe('エレベーターは反対ばかり来る', () => {
  it('goes 1 to 10 and back', () => {
    expect([0, 8, 9, 10, 17, 18].map(floorAt)).toEqual([1, 9, 10, 9, 2, 1]);
    expect([0, 8.5, 9, 17.5, 18].map(goesUp)).toEqual([true, true, false, false, true]);
  });
  it('takes the cage that gets there first', () => {
    expect(call([0], 9)).toEqual({ wait: 8, up: true, car: 0 });
    expect(call([9], 9)).toEqual({ wait: 1, up: false, car: 0 });
    expect(call([0, 9], 9)).toEqual({ wait: 1, up: false, car: 1 });
  });
  it('is answered going up as often as worked out, on every floor with one to three cages', () => {
    const rnd = random(11);
    for (const cars of [1, 2, 3]) for (let f = 2; f < 10; f++) expect(ups(rnd, f, cars, 40000) / 40000, `${f}階 ${cars}台`).toBeCloseTo(chanceUp(f, cars), 2);
    expect(chanceUp(9, 1)).toBeCloseTo(8 / 9, 10);
    expect(chanceUp(2, 1)).toBeCloseTo(1 / 9, 10);
    expect([1, 2, 3, 10].map((n) => Math.round(chanceUp(9, n) * 100))).toEqual([89, 80, 74, 54]);
    expect(moment(rnd, 3)).toHaveLength(3);
  });
});

describe('99%当たる検査', () => {
  it('is right about one in eleven of those it calls, and nine in ten of those it calls twice', () => {
    expect(reallyIll(1000, 0.99)).toBeCloseTo(0.0902, 3);
    expect(reallyIll(1000, 0.99, 2)).toBeCloseTo(0.9075, 3);
    const rnd = random(17);
    const sum = { ill: 0, positive: 0, hit: 0, twice: 0, twiceHit: 0 };
    for (let i = 0; i < 100; i++) {
      const n = count(town(rnd, 1000, 0.99));
      expect(n.ill).toBe(TOWN / 1000);
      for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += n[k];
    }
    expect(sum.positive / 100).toBeCloseTo(110, -1);
    expect(sum.hit / sum.positive).toBeCloseTo(0.09, 2);
    expect(sum.twiceHit / sum.twice).toBeCloseTo(0.91, 1);
  });
});

describe('1枚ずつ、だれかにわたす100人', () => {
  it('neither makes nor loses a coin, and nobody has less than none', () => {
    const rnd = random(5);
    const have = purses();
    for (let i = 0; i < 400; i++) {
      give(rnd, have, i % 2 === 0);
      expect(Math.min(...have)).toBeGreaterThanOrEqual(0);
    }
    expect(have.reduce((a, b) => a + b, 0)).toBe(PURSES * EACH);
  });
  it('ends with one person at about fifty, and with the one rule more at about half of that', () => {
    const top = (help: boolean) => mean(Array.from({ length: 40 }, (_, i) => Math.max(...passedOn(random(i + 1), 1000, help))));
    expect(top(false)).toBeGreaterThan(44);
    expect(top(false)).toBeLessThan(58);
    expect(top(true)).toBeLessThan(29);
  });
  it('tells places and shares', () => {
    expect(placeOf([5, 9, 5, 1], 0)).toBe(2);
    expect(topShare(purses())).toBe(10);
  });
});

describe('いままでで一番', () => {
  it('draws different tickets, and rings about 5.2 times in a hundred', () => {
    const rnd = random(3);
    const list = tickets(rnd);
    expect(new Set(list).size).toBe(100);
    expect(Math.min(...list) >= 1 && Math.max(...list) <= TICKETS).toBe(true);
    expect(records([3, 1, 4, 1, 5, 9, 2, 6])).toEqual([0, 2, 4, 5]);
    expect(bells(100)).toBeCloseTo(5.187, 2);
    expect(bells(10 ** 4)).toBeCloseTo(9.79, 1);
    const mean = Array.from({ length: 4000 }, () => records(tickets(rnd)).length).reduce((a, b) => a + b) / 4000;
    expect(mean).toBeCloseTo(bells(100), 0);
    expect(meanRecords(rnd, 0)).toBeCloseTo(5.2, 0);
    expect(meanRecords(rnd, 1)).toBeGreaterThan(8);
  });
});

describe('だれも合図しない拍手', () => {
  it('stays a noise up to 5 and is one clap from 6 on, for any crowd', () => {
    for (const seed of [3, 71]) for (let knob = 0; knob <= 10; knob++) {
      const { r } = settle(random(seed + knob), knob);
      if (knob <= 5) expect(r, `${knob}`).toBeLessThan(0.25);
      else expect(r, `${knob}`).toBeGreaterThan(0.8);
    }
    expect(EDGE).toBeCloseTo(4 * (FAST - SLOW), 5);
    expect(together(new Float64Array([1, 1, 1])).r).toBeCloseTo(1, 9);
  });
});

describe('数の1文字め', () => {
  it('reads the first digit, and the nine shares make a whole', () => {
    expect([48213, 1, 90, 1000].map(first)).toEqual([4, 1, 9, 1]);
    expect(firsts([12, 19, 2, 0])).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((a, d) => a + benford(d), 0)).toBeCloseTo(1, 9);
  });
  it('is what money that grows does, and what this site’s own files do, in any unit', () => {
    expect(firsts(growing(1000))[0]! / 1000).toBeCloseTo(benford(1), 1);
    // The same thousand the page counts.
    const sizes = siteThousand().map(([, n]) => n);
    for (const by of [1, 1.7, 3, 6.2]) {
      const bins = firsts(sizes.map((n) => n * by));
      // The question says 「30%くらい」, and that 9 is among the rarest.
      expect(bins[0]! / 1000, `×${by}`).toBeGreaterThan(0.22);
      expect(bins[0]! / 1000, `×${by}`).toBeLessThan(0.4);
      expect(bins[0]).toBe(Math.max(...bins));
      expect(bins[8]! / 1000).toBeLessThan(0.09);
    }
  });
});

describe('干した大根は何kg？', () => {
  it('halves when the water goes from 99% to 98%, and what is not water stays', () => {
    const days = hang();
    expect([days[0], days.at(-1)]).toEqual([{ weight: 100, share: 0.99 }, { weight: 50, share: 0.98 }]);
    expect(days[10]!.share).toBeCloseTo(0.989, 3); // the page says so
    for (const d of days) expect(dryWeight(d.share)).toBeCloseTo(d.weight, 9);
    expect(dryWeight(0.95) / dryWeight(0.9)).toBeCloseTo(2, 9);
  });
});

describe('叱ると次はのびる？', () => {
  it('moves most of the worst up and most of the best down, with the same arm', () => {
    // 176 of 1024 score three or fewer; of their next turns 156473/180224 have more hits.
    expect([0, 1, 2, 3].reduce((a, k) => a + hitsOf(k), 0)).toBeCloseTo(176 / 1024, 12);
    expect(regress('scolded').up).toBeCloseTo(156473 / 180224, 12);
    expect(regress('praised').down).toBeCloseTo(regress('scolded').up, 12);
    expect(regress('scolded').down).toBeCloseTo(7225 / 180224, 12);
    const rnd = random(8);
    const { scolded, praised } = groups(ringTurns(rnd, PUPILS * 500), ringTurns(rnd, PUPILS * 500));
    expect(scolded.up / scolded.n).toBeCloseTo(regress('scolded').up, 2);
    expect(praised.down / praised.n).toBeCloseTo(regress('praised').down, 2);
  });
});

describe('10人でじゃんけん、1回で決まる？', () => {
  it('knows who wins', () => {
    expect(winning([0, 1, 1])).toBe(0);
    expect(winning([1, 2])).toBe(1);
    expect(winning([2, 0])).toBe(2);
    expect(winning([0, 1, 2])).toBeNull();
    expect(winning([2, 2, 2])).toBeNull();
  });
  it('draws as often as counted, and takes as long as worked out', () => {
    expect(drawShare(2)).toBeCloseTo(1 / 3, 12);
    expect(drawShare(3)).toBeCloseTo(1 / 3, 12);
    expect(drawShare(10)).toBeCloseTo(0.948, 3);
    expect(countDraws(random(4), 10, 100_000) / 100_000).toBeCloseTo(drawShare(10), 2);
    expect(untilOne(2)).toBeCloseTo(1.5, 12);
    expect(untilOne(3)).toBeCloseTo(2.25, 12);
    expect(untilOne(10)).toBeCloseTo(24.35, 2);
    expect(inTwoGroups(10)).toBeCloseTo(2 * untilOne(5) + 1.5, 12);
    expect(fewerWins(3)).toBeCloseTo(4 / 3, 12);
    expect(fewerWins(10)).toBeLessThan(inTwoGroups(10));
    // the page says splitting into groups does not help below six
    expect(inTwoGroups(5)).toBeGreaterThan(untilOne(5));
    expect(inTwoGroups(6)).toBeLessThan(untilOne(6));
  });
});

describe('the order of the questions', () => {
  it('asks about New Year cards first until 7 January, and last for the rest of the year', () => {
    expect(askedOn('2027-01-07')[0]!.slug).toBe('nengajo');
    expect(askedOn('2027-01-08').at(-1)!.slug).toBe('nengajo');
    expect(askedOn('2027-11-30').length).toBe(EXPERIMENTS.length);
    expect(askedOn('2027-12-01')[0]!.slug).toBe('nengajo');
  });
});

describe('the sheets under the question', () => {
  it('fill every row at every width, whatever the number of questions', () => {
    for (const columns of LAB_COLUMNS)
      for (let count = 1; count < 80; count++) {
        const { first, end } = lastSheet(count, columns);
        expect((count - 1 + first + end) % columns, `${count} in ${columns}`).toBe(0);
        expect(end).toBeGreaterThan(1);
      }
  });
});
