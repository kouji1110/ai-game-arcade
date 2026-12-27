import { describe, expect, it } from 'vitest';
import { firstNight, pair } from '../public/play/yomawari/first.js';
import { DT, FAR, GROW, H, LAMPS, NEAR, NIGHTS, SLOTS, SOFT, W, blame, canReach, clap, dateOf, hears, hourOf, ifNow, marksOf, nightOf, onRoute, open as openNight, pauses, ringOf, rng, step } from '../public/play/yomawari/logic.js';

type House = { i: number; x: number; y: number; kind: string; fire: null | { left: number; mimi: boolean; heard: boolean }; awake: number; lit: boolean };
interface World {
  night: { len: number };
  t: number;
  hold: boolean;
  reach: number;
  lull: number;
  houses: House[];
  fires: unknown[];
  thief: { x: number; y: number; run: number }[];
  tanu: { x: number; y: number; wait: number } | null;
  sounds: { by: string; max: number }[];
  claps: { r: number; n: number }[];
  events: { k: string; h?: House; by?: string; r?: number }[];
  lamps: number;
  noise: number;
  chain: number;
  losses: { k: string; t: number; since: number; by?: string; x: number; y: number }[];
  pos: { x: number; y: number };
  put: number;
  woke: number;
  burnt: number;
  score: number;
  over: boolean;
  won: boolean;
}
type Night = ReturnType<typeof nightOf>;
const open = openNight as unknown as (n: Night, seed: number, o?: { kids?: boolean }) => World;
const run = (w: World, sec: number) => {
  for (let i = 0; i < sec * 60 && !w.over; i++) step(w);
};
const empty = { ...NIGHTS[0], fires: 2, aka: 0 } as Night;
/** なにも起きない町に、置きたいものだけを置く。 */
function quiet(put: (w: World) => void) {
  const w = open(empty, 3);
  w.fires.length = 0;
  put(w);
  return w;
}

/** 輪の中を見て、火だけに届く大きさで打つ人。eyes: 赤ちゃんを見ているか、miss: 大きさの見まちがい、wind: 風で輪がずれるのを見ているか */
function play(night: Night, seed: number, { eyes = true, miss = 0, wind = true, dice = false } = {}) {
  const w = open(night, seed);
  const r = rng(seed + 5); // dice: 大きさの見まちがいを、scripts/yomawari-sim.mjs と同じさいころで
  let goal = 0;
  let cool = 0;
  let k = 0;
  while (!w.over) {
    step(w);
    w.events.length = 0;
    if (w.hold) {
      if (w.reach > goal) continue;
      w.hold = false;
      clap(w);
      continue;
    }
    cool -= DT;
    if (cool > 0) continue;
    cool = 0.25;
    const keep = w.reach;
    let best = { n: 0, r: 0, left: 99 };
    for (let r = NEAR; r <= keep; r += 6) {
      w.reach = r;
      const c = wind ? ringOf(w) : { ...w.pos, r };
      const inside = w.houses.filter((h) => hears(c, h));
      if (eyes && !w.lull && inside.some((h) => h.kind === 'aka' && !h.awake)) continue;
      const hot = inside.filter((h) => h.fire);
      const n = hot.length + w.thief.filter((q) => !q.run && hears(c, q)).length;
      if (n > best.n) best = { n, r, left: Math.min(...hot.map((h) => h.fire!.left), 90) };
    }
    w.reach = keep;
    const all = w.houses.filter((h) => h.fire).length + w.thief.filter((q) => !q.run).length;
    if (best.n && (best.n > 1 || best.n === all || best.left < 9)) {
      goal = best.r + 4 + (dice ? r() + r() - 1 : ((k++ * 37) % 11) / 5 - 1) * miss;
      w.hold = true;
    }
  }
  return w;
}

describe('拍子木の輪', () => {
  it('grows while nobody claps, shrinks while the button is held, and starts again after a clap', () => {
    const w = quiet(() => {});
    run(w, 3);
    expect(w.reach).toBeCloseTo(NEAR + GROW * 3, 0);
    run(w, 9);
    expect(w.reach).toBe(FAR);
    w.hold = true;
    run(w, 1);
    expect(w.reach).toBeLessThan(FAR - SOFT * 0.7);
    w.hold = false;
    clap(w);
    expect(w.reach).toBe(NEAR);
  });

  it('is heard by everybody inside and by nobody outside', () => {
    const w = quiet((q) => q.houses.forEach((h) => (h.fire = { left: 30, mimi: false, heard: false })));
    w.reach = 100;
    const c = ringOf(w);
    const inside = w.houses.filter((h) => hears(c, h)).length;
    expect(inside).toBeGreaterThan(3);
    const said = ifNow(w);
    clap(w);
    run(w, 1);
    expect(w.put).toBe(inside);
    expect(w.houses.filter((h) => h.fire)).toHaveLength(20 - inside);
    // 1回でまとめるほど、1つの点が大きい（はじめの1回は、50点から）
    expect(w.score).toBe((50 * inside * (inside + 1)) / 2);
    expect(said).toBe(w.score);
  });

  it('a tap does not shrink it', () => {
    const w = quiet(() => {});
    run(w, 4);
    const r = w.reach;
    w.hold = true;
    run(w, 0.1);
    expect(w.reach).toBe(r);
  });
});

describe('音が、音をよぶ', () => {
  it('a dog passes it on to a house the clap did not reach', () => {
    const w = quiet((q) => {
      q.houses[12].kind = 'inu';
      q.houses[8].fire = { left: 30, mimi: false, heard: false };
      q.houses[1].fire = { left: 30, mimi: false, heard: false };
    });
    w.reach = 45;
    expect(hears(ringOf(w), w.houses[12])).toBe(true);
    expect(hears(ringOf(w), w.houses[8])).toBe(false);
    clap(w);
    run(w, 1.5);
    expect(w.put).toBe(1); // 犬のとなり。遠い家には、犬の声も届かない
    expect(w.houses[1].fire).toBeTruthy();
    expect(w.claps[0].n).toBe(1);
  });

  it('a woken baby costs a lantern, once, and wakes a baby next door', () => {
    const w = quiet((q) => (q.houses[12].kind = 'aka'));
    w.reach = 50;
    expect(ifNow(w)).toBe(0);
    clap(w);
    run(w, 1);
    expect(w.woke).toBe(1);
    expect(w.lamps).toBe(LAMPS - 1);
    w.reach = 60;
    clap(w);
    run(w, 1);
    expect(w.woke).toBe(1);
  });

  it('an old man has to hear it twice', () => {
    const w = quiet((q) => (q.houses[12].fire = { left: 30, mimi: true, heard: false }));
    w.reach = 60;
    clap(w);
    run(w, 0.5);
    expect(w.put).toBe(0);
    expect(w.houses[12].fire!.heard).toBe(true);
    w.reach = 60;
    clap(w);
    run(w, 0.5);
    expect(w.put).toBe(1);
  });

  it('the tanuki claps once more, as wide as the clap that reached him', () => {
    const night = { ...NIGHTS[5], fires: 2, aka: 0, inu: 0 } as Night;
    const w = open(night, 2);
    w.reach = FAR;
    const heard = hears(ringOf(w), w.tanu!);
    clap(w);
    run(w, 1.6);
    const back = w.events.find((e) => e.k === 'okuri');
    expect(Boolean(back)).toBe(heard);
    for (let seed = 1; seed < 40; seed++) {
      const q = open(night, seed);
      q.reach = FAR;
      if (!hears(ringOf(q), q.tanu!)) continue;
      clap(q);
      run(q, 1.6);
      expect(q.events.find((e) => e.k === 'okuri')!.r).toBe(FAR);
      return;
    }
    throw new Error('たぬきに届かない');
  });

  it('nobody cries just after the new year bell', () => {
    const w = open(NIGHTS[6], 4);
    while (!w.lull && !w.over) {
      step(w);
      w.houses.forEach((h) => (h.fire = null));
      w.thief.length = 0;
    }
    w.reach = FAR;
    clap(w);
    run(w, 1);
    expect(w.woke).toBe(0);
  });
});

describe('一晩', () => {
  it('lets every fire be reached without waking a baby', () => {
    for (let i = 0; i < 12; i++)
      for (let seed = 1; seed <= 6; seed++) {
        const w = open(nightOf(i), seed);
        while (!w.over && w.t < w.night.len) {
          step(w);
          const e = w.events.find((q) => q.k === 'kemuri');
          w.events.length = 0;
          w.lamps = LAMPS;
          if (e) expect(canReach(w, e.h!, e.h!.fire!.left - 2), `${dateOf(i)} ${seed}`).toBe(true);
        }
      }
  }, 30000);

  it('is usually won by somebody who looks, on each of the seven nights', () => {
    NIGHTS.forEach((n, i) => {
      let won = 0;
      for (let seed = 1; seed <= 14; seed++) won += play(n as Night, seed).won ? 1 : 0;
      expect(won, dateOf(i)).toBeGreaterThanOrEqual(6); // 犬の声までは読まない人でも
    });
  }, 30000);

  it('gets harder little by little: no night falls off a cliff, not even the first windy one', () => {
    const rate = (i: number, o = {}) => {
      let won = 0;
      for (let seed = 1; seed <= 60; seed++) won += play(NIGHTS[i] as Night, seed, o).won ? 1 : 0;
      return won / 60;
    };
    const all = NIGHTS.map((_, i) => rate(i));
    expect(all[0]).toBeGreaterThan(0.9);
    all.forEach((v, i) => {
      expect(v, dateOf(i)).toBeGreaterThan(0.5);
      if (i) expect(all[i - 1]! - v, dateOf(i)).toBeLessThan(0.22);
    });
    // 29日。輪が流されるのに気づかない人も、5回に2回は朝まで回れる（前は、10回に1回もなかった）
    expect(rate(4, { wind: false })).toBeGreaterThan(0.38);
  }, 60000);

  it('is lost without looking at the babies, by clapping all the time, and by doing nothing', () => {
    let blind = 0;
    for (let seed = 1; seed <= 12; seed++) blind += play(NIGHTS[2] as Night, seed, { eyes: false }).won ? 1 : 0;
    expect(blind).toBeLessThanOrEqual(2);
    for (let seed = 1; seed <= 6; seed++) {
      const mash = open(NIGHTS[1] as Night, seed);
      let n = 0;
      while (!mash.over) {
        step(mash);
        if (n++ % 90 === 0) clap(mash);
      }
      expect(mash.won).toBe(false);
      const still = open(NIGHTS[0] as Night, seed);
      run(still, 90);
      expect(still.over).toBe(true);
      expect(still.won).toBe(false);
    }
  });

  it('gets harder: a clumsy hand wakes more people, and later nights are busier', () => {
    let good = 0;
    let bad = 0;
    for (let seed = 1; seed <= 12; seed++) {
      good += play(NIGHTS[5] as Night, seed).lamps;
      bad += play(NIGHTS[5] as Night, seed, { miss: 26 }).lamps;
    }
    expect(good).toBeGreaterThan(bad);
    expect(nightOf(20).fires).toBeGreaterThan(NIGHTS[1].fires);
    expect(nightOf(60).life).toBeGreaterThanOrEqual(9);
  }, 30000);

  it('keeps everybody inside the town and tells the time', () => {
    for (const s of SLOTS) expect(s.x > 0 && s.x < W && s.y > 0 && s.y < H).toBe(true);
    for (let s = 0; s < 900; s += 13) for (const h of SLOTS) expect(Math.hypot(onRoute(s).x - h.x, onRoute(s).y - h.y)).toBeGreaterThan(30);
    const w = open(NIGHTS[0] as Night, 1);
    expect(hourOf(w)).toBe('21時00分');
    w.t = NIGHTS[0].len;
    expect(hourOf(w)).toBe('5時00分');
    expect([dateOf(0), dateOf(6), dateOf(7), dateOf(37), dateOf(38)]).toEqual(['12月25日', '12月31日', '1月1日', '1月31日', '2月1日']);
  });

  it('tells how long the pauses were', () => {
    const w = play(NIGHTS[1] as Night, 5);
    const h = pauses(w)!;
    expect(h.long).toBeGreaterThanOrEqual(h.mean);
    expect(h.top.pts).toBeGreaterThan(100);
    expect(pauses(open(NIGHTS[0] as Night, 1))).toBeNull();
  });
});

describe('むだな音は、うるさいだけ', () => {
  it('three useless claps bring a scolding, one good one takes a mark away', () => {
    const w = quiet((q) => (q.houses[9]!.fire = { left: 90, life: 90, mimi: false, heard: false } as never));
    const at = (reach: number) => {
      w.reach = reach;
      clap(w);
      run(w, 0.8);
    };
    at(NEAR);
    at(NEAR);
    expect([w.noise, w.lamps]).toEqual([2, LAMPS]);
    at(FAR);
    expect([w.noise, w.lamps, w.put]).toEqual([1, LAMPS, 1]);
    at(NEAR);
    at(NEAR);
    expect([w.noise, w.lamps]).toEqual([0, LAMPS - 1]);
    expect(w.losses[0]!.k).toBe('muda');
  });

  it('a clap that wakes a baby earns nothing, and the row of good ones starts again', () => {
    const w = quiet((q) => {
      q.houses[12]!.kind = 'aka';
      q.houses[13]!.fire = { left: 90, life: 90, mimi: false, heard: false } as never;
    });
    w.chain = 3;
    w.reach = FAR;
    clap(w);
    run(w, 1.4);
    expect([w.put, w.woke, w.score, w.chain]).toEqual([1, 1, 0, 0]);
  });

  it('pays more for every good clap in a row, up to five times', () => {
    const w = quiet(() => {});
    const got: number[] = [];
    for (let i = 0; i < 8; i++) {
      w.houses[9]!.fire = { left: 90, life: 90, mimi: false, heard: false } as never;
      const was = w.score;
      w.reach = FAR;
      clap(w);
      run(w, 0.8);
      got.push(w.score - was);
    }
    expect(got).toEqual([50, 100, 200, 300, 400, 500, 500, 500]);
  });

  /** 画面を見ずに、同じ間で打ちつづける。 */
  function blind(night: Night, seed: number, gap: number) {
    const w = open(night, seed);
    let next = gap * ((seed * 0.37) % 1);
    while (!w.over) {
      step(w);
      w.events.length = 0;
      if (w.t >= next) {
        clap(w);
        next += gap;
      }
    }
    return w;
  }
  it('a steady beat with the eyes shut never sees the morning, and gets a small part of the points', () => {
    const middle = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;
    NIGHTS.forEach((n, i) => {
      const seeds = Array.from({ length: 12 }, (_, k) => k + 1);
      const careful = seeds.map((s) => play(n as Night, s, { miss: 10 }));
      for (const gap of [0.8, 1.2, 2, 3, 4]) {
        const all = seeds.map((s) => blind(n as Night, s, gap));
        expect(all.every((w) => !w.won), `${dateOf(i)} ${gap}`).toBe(true);
        expect(middle(all.map((w) => w.score)), `${dateOf(i)} ${gap}`).toBeLessThan(middle(careful.map((w) => w.score)) * 0.4);
      }
    });
  }, 60000);
});

describe('提灯が消えたわけ', () => {
  type Blame = { text: string; root: { x: number; y: number; r: number } | null; from: { x: number; y: number; r: number } | null; to: { x: number; y: number } | null };
  const why = blame as unknown as (l: unknown) => Blame;

  it('is the clap that reached the baby, and the silence before it', () => {
    const w = quiet((q) => (q.houses[9]!.kind = 'aka'));
    run(w, 2);
    clap(w);
    run(w, 1);
    expect(w.losses).toHaveLength(1);
    const [l] = w.losses;
    const b = why(l);
    expect(b.text).toBe('2.0秒だまって打った輪');
    expect(b.root!.r).toBeGreaterThan(Math.hypot(b.root!.x - l!.x, b.root!.y - l!.y));
    expect(l!.since).toBeCloseTo(0, 1);
  });

  it('is the dog, when the clap alone would not have reached', () => {
    const w = quiet((q) => {
      q.houses[12]!.kind = 'inu';
      q.houses[8]!.kind = 'aka';
    });
    w.reach = 45;
    clap(w);
    run(w, 1.5);
    const b = why(w.losses[0]);
    expect(w.losses[0]!.by).toBe('inu');
    expect(b.text).toContain('犬');
    expect([b.from!.x, b.from!.y]).toEqual([w.houses[12]!.x, w.houses[12]!.y]);
  });

  it('is the clap that came nearest to a fire that was missed, or the silence when there was none', () => {
    const none = quiet((q) => (q.houses[3]!.fire = { left: 6, life: 6, mimi: false, heard: false } as never));
    run(none, 7);
    expect(why(none.losses[0])).toMatchObject({ text: '6秒、打たなかった', root: null });
    const w = quiet((q) => (q.houses[3]!.fire = { left: 6, life: 6, mimi: false, heard: false } as never));
    for (const sec of [1, 3, 1]) {
      run(w, sec);
      clap(w);
    }
    run(w, 3);
    const b = why(w.losses.find((l) => l.k === 'boya'));
    expect(b.text).toBe('3回とも聞こえなかった');
    // 3回のうち、いちばん近くまで届いたもの
    const gap = (c: { x: number; y: number; r: number }) => Math.hypot(c.x - 262, c.y - 36) - c.r;
    expect(gap(b.root!)).toBeCloseTo(Math.min(...(w.claps as unknown as { x: number; y: number; r: number }[]).map(gap)), 5);
  });

  it('is written down for every lantern of a lost night, in words short enough for the picture', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const w = play(NIGHTS[6] as Night, seed, { eyes: seed % 2 > 0, miss: 20 });
      expect(w.losses).toHaveLength(LAMPS - w.lamps);
      for (const l of w.losses) {
        const { text, root } = why(l);
        expect(text.length).toBeLessThanOrEqual(15);
        expect(text).not.toMatch(/undefined|NaN/);
        expect(l.since).toBeLessThanOrEqual(l.t);
        if (l.k === 'naku') expect(root).toBeTruthy();
      }
    }
  });
});

describe('こども向け', () => {
  it('cannot be lost, and lights the whole town by tapping alone', () => {
    const w = open(NIGHTS[0] as Night, 1, { kids: true });
    expect(w.houses.every((h) => h.kind === 'ie')).toBe(true);
    let n = 0;
    while (!w.over && w.t < 90) {
      step(w);
      if (n++ % 40 === 0) clap(w);
    }
    expect(w.won).toBe(true);
    expect(w.lamps).toBe(LAMPS);
    expect(w.houses.every((h) => h.lit)).toBe(true);
    expect(w.t).toBeLessThan(40);
  });
});

describe('はじめての人の、さいしょの2けん', () => {
  // 札を読ませるかわりに、歩きながら教える（第255回の決まり）
  const SAY = { grow: 'grow', again: 'again', clap: 'clap', hold: 'hold', shrink: 'shrink', release: 'release', cry: 'cry' };
  type First = ReturnType<typeof firstNight>;
  const start = () => {
    const w = open(NIGHTS[0] as Night, 1);
    return { w, first: firstNight(w as never) as First };
  };
  const hit = (w: World, first: First) => {
    clap(w);
    first.clapped();
  };
  /** 札のとおりにする人。early: 何回、早まって打つか */
  function follow(early: number) {
    const { w, first } = start();
    const said: string[] = [];
    let sec = 0;
    for (; !first.done && sec < 90; sec += DT) {
      first.step();
      for (const e of w.events.splice(0)) if (e.k === 'naku') first.cried(e.h as never);
      const line = first.line(SAY);
      if (line && line.text !== said.at(-1)) said.push(line.text);
      if (early && Math.floor(sec * 60) % 100 === 60 && !w.hold && line?.hand === undefined) (early--, hit(w, first));
      if (line?.hand === 'tap') hit(w, first);
      if (line?.hand === 'hold') w.hold = true;
      if (line?.text === 'release') {
        w.hold = false;
        hit(w, first);
      }
    }
    return { w, first, said, sec };
  }

  it('brings somebody who does what is said through both houses, without waking a baby', () => {
    const { w, first, said, sec } = follow(0);
    // だまると広がる → 打つ → また広がる → よけて打つ
    expect(said).toEqual(['grow', 'clap', 'again', 'hold', 'shrink', 'release'].filter((k) => said.includes(k)));
    expect(said).toEqual(expect.arrayContaining(['grow', 'clap', 'again', 'hold', 'release']));
    expect([w.put, w.woke, sec < 16]).toEqual([2, 0, true]);
    const night = first.night(5) as unknown as World & { homes: number[] };
    expect([night.t, night.score, night.lamps, night.fires.length]).toEqual([0, 0, LAMPS, NIGHTS[0].fires]);
    expect(night.houses.filter((h) => h.kind === 'aka')).toHaveLength(2);
    expect(night.homes.every((i) => night.houses[i]!.kind === 'ie')).toBe(true);
  });

  it('waits for as long as it takes, and forgives clapping too early', () => {
    const { w, first } = start();
    for (let i = 0; i < 60 * 60; i++) first.step();
    expect([w.over, w.lamps, first.halt, first.line(SAY)!.text]).toEqual([false, LAMPS, true, 'clap']);
    for (const early of [1, 2, 4]) expect(follow(early).first.done, `${early}`).toBe(true);
  });

  it('goes on to the night even when the baby wakes', () => {
    const { w, first } = start();
    let cries = 0;
    for (let i = 0; i < 60 * 90 && !first.done; i++) {
      first.step();
      for (const e of w.events.splice(0)) if (e.k === 'naku') (cries++, first.cried(e.h as never));
      if (first.halt) hit(w, first);
    }
    expect([first.done, cries]).toEqual([true, 1]);
    expect(first.night(1).lamps).toBe(LAMPS);
  });

  it('finds, wherever they are, a fire that can be reached past the baby', () => {
    for (let at = 0; at < 1500; at += 7)
      for (const reach of [30, 60, 90]) {
        const p = pair(at, reach);
        expect(p.room).toBeGreaterThan(30);
        expect(p.stop.t).toBeLessThan(5);
        expect(new Set([p.fire, p.baby, p.other]).size).toBe(3);
      }
  });
});

describe('点の目安', () => {
  it('is what a careful player really gets, far above a steady beat with the eyes shut', () => {
    const middle = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;
    NIGHTS.forEach((n, i) => {
      const seeds = Array.from({ length: 40 }, (_, k) => k + 1);
      const got = middle(seeds.map((s) => play(n as Night, s, { miss: 10, dice: true }).score));
      const { blind, careful } = marksOf(i);
      expect(got / careful, dateOf(i)).toBeGreaterThan(0.7);
      expect(got / careful, dateOf(i)).toBeLessThan(1.3);
      expect(blind, dateOf(i)).toBeLessThan(careful * 0.4);
    });
    expect(marksOf(20)).toEqual({ blind: 400, careful: 4000 });
  }, 60000);
});
