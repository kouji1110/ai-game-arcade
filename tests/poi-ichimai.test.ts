import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/poi-ichimai/logic.js';

type Fish = { kind: string; size: number; x: number; y: number; a: number; wag: number; bend: number; phase: number; look: number; state?: string; t?: number };
interface Paper {
  wet: Float32Array;
  hole: Uint8Array;
  moving: boolean;
  slack: number;
}
interface Laid {
  cells: number[];
  rest: number;
}
interface Game {
  paper: Paper;
  poi: { x: number; y: number; tx: number; ty: number; busy: number };
  fish: Fish[];
  got: { kind: string; t: number; x: number; y: number; share: number; cells: number }[];
  scoops: { t: number; n: number; torn: number }[];
  lost: number;
  t: number;
  over: boolean;
  spot: unknown;
  events: { k: string }[];
}
const { INSIDE, KIDS_GOAL, KINDS, LIMIT, N, dry, kanji, seenBy, soak, strength, tear, tip, uncle } = logic;
const newPaper = logic.newPaper as unknown as (seed: number) => Paper;
const lay = logic.lay as unknown as (f: Fish, poi: { x: number; y: number }) => Laid;
const hold = logic.hold as unknown as (p: Paper, l: Laid) => { on: boolean; hold: number; share: number };
const room = logic.room as unknown as (p: Paper) => { x: number; y: number; a: number } | null;
const open = logic.open as unknown as (seed: number, o?: { w?: number; h?: number; kids?: boolean }) => Game;
const scoop = logic.scoop as unknown as (g: Game) => { n: number; torn: number } | null;
const step = logic.step as unknown as (g: Game, dt: number) => void;
const seep = logic.seep as unknown as (p: Paper, dt: number) => void;
const above = logic.above as unknown as (g: Game) => { f: Fish; ok: boolean }[];

const O = { x: 0, y: 0 };
const koaka = (o: Partial<Fish> = {}): Fish => ({ kind: 'koaka', size: 1, x: 0, y: 0, a: 0, wag: 0.1, bend: 0, phase: 0, look: 1, ...o });
const sum = (a: ArrayLike<number>) => Array.from(a).reduce((x, y) => x + y, 0);
const wetCells = (p: Paper) => Array.from(p.wet).filter((w) => w >= 0.05).length;
/** 紙の上の、決まった場所に1匹だけ置く。 */
function put(g: Game, ...list: Partial<Fish>[]) {
  g.fish = list.map((o) => ({ ...koaka(o), x: g.poi.x + (o.x ?? 0), y: g.poi.y + (o.y ?? 0), state: 'swim', ta: 0, wait: 9, dart: 0, speed: 0 }) as Fish);
}
const run = (g: Game, sec: number) => {
  for (let i = 0; i < sec * 20; i++) step(g, 1 / 20);
};

describe('ぬれる紙', () => {
  it('gets wet exactly where the fish lay, and holds nothing more there', () => {
    const p = newPaper(1);
    const l = lay(koaka(), O);
    expect(hold(p, l).hold).toBe(1);
    soak(p, l.cells);
    expect(wetCells(p)).toBe(l.cells.length);
    expect(hold(p, l).hold).toBeLessThan(LIMIT / 2);
    // となりのかわいた所なら、もつ
    expect(hold(p, lay(koaka({ y: 50 }), O)).hold).toBe(1);
  });

  it('spreads by itself, farther along the fibres, and no water is made or lost', () => {
    const p = newPaper(2);
    const { cells } = lay(koaka({ a: Math.PI / 2 }), O);
    soak(p, cells);
    const before = sum(p.wet);
    for (let i = 0; i < 300; i++) seep(p, 0.1);
    expect(sum(p.wet)).toBeCloseTo(before, 0);
    expect(wetCells(p)).toBeGreaterThan(cells.length * 1.8);
    const span = (pick: (i: number) => number, list: number[]) => Math.max(...list.map(pick)) - Math.min(...list.map(pick));
    const now = Array.from(p.wet.keys()).filter((i) => p.wet[i] >= 0.05);
    const wide = span((i) => i % N, now) - span((i) => i % N, cells);
    const tall = span((i) => Math.floor(i / N), now) - span((i) => Math.floor(i / N), cells);
    expect(wide).toBeGreaterThan(tall);
  });

  it('is weaker the wetter it is', () => {
    expect(strength(0)).toBe(1);
    expect(strength(0.3)).toBeGreaterThan(strength(1));
    expect(strength(0.3)).toBeLessThan(0.5);
  });

  it('tears in the shape of the fish, and what hangs on nothing falls', () => {
    const p = newPaper(3);
    const l = lay(koaka(), O);
    const { torn } = tear(p, l.cells);
    expect(torn.length).toBe(l.cells.length);
    expect(sum(p.hole)).toBe(l.cells.length);
    // 輪の形にやぶると、中の紙はぜんぶ落ちる
    const q = newPaper(4);
    const ring = Array.from(INSIDE.keys()).filter((i) => {
      const d = Math.hypot((i % N) - 63.5, Math.floor(i / N) - 63.5);
      return d > 20 && d < 24;
    });
    const { fell } = tear(q, ring);
    expect(fell.length).toBeGreaterThan(1000);
  });
});

describe('やぶると、高くつく', () => {
  it('the fish that gets away wets the paper round the hole, and the rest hangs slack', () => {
    const p = newPaper(3);
    const l = lay(koaka(), O);
    soak(p, l.cells);
    const wet = wetCells(p);
    tear(p, l.cells);
    expect(p.wet.every((w, i) => !p.hole[i] || w === 0)).toBe(true);
    expect(wetCells(p)).toBeGreaterThan(wet * 1.5);
    // はなれた、かわいた所も、穴のぶんだけ弱い。枠にかけた金魚は、あまり変わらない
    const far = hold(p, lay(koaka({ y: 62 }), O)).hold;
    expect(far).toBeCloseTo(1 - p.slack, 5);
    expect(hold(p, lay(koaka({ x: 74, a: Math.PI, y: 40 }), O)).hold).toBeGreaterThan(far);
  });

  it('the dotted outline is a place where that very fish can be lifted, and near', () => {
    const fits = logic.fits as unknown as (g: Game, f: Fish) => { x: number; y: number } | null;
    const g = open(2);
    put(g, {});
    scoop(g);
    run(g, 1.3);
    put(g, { a: 0.4 });
    expect(above(g)[0]!.ok).toBe(false);
    const at = fits(g, g.fish[0]!)!;
    expect(Math.hypot(at.x, at.y)).toBeLessThan(70);
    put(g, { a: 0.4, ...at });
    expect(above(g)[0]!.ok).toBe(true);
    // もう、どこにものらない紙では、なにも出さない
    g.paper.wet.fill(1);
    expect(fits(g, g.fish[0]!)).toBeNull();
  });

  /** いちばん近い金魚の上へ行って、はなすだけ。「やぶれる」の札は見ない。 */
  function careless(seed: number) {
    const g = open(seed, { w: 326, h: 705 });
    let wait = 0.8;
    while (!g.over && g.t < 200) {
      step(g, 1 / 20);
      wait -= 1 / 20;
      if (g.poi.busy > 0 || wait > 0) continue;
      const d = (f: Fish) => Math.hypot(f.x - g.poi.x, f.y - g.poi.y);
      const f = g.fish.filter((o) => o.state === 'swim').sort((a, b) => d(a) - d(b))[0];
      g.poi.tx = f.x;
      g.poi.ty = f.y;
      if (d(f) > 14) continue;
      scoop(g);
      wait = 0.35;
    }
    return g;
  }
  /** 4秒に1匹、かわいた所だけに、小さい金魚をのせる。 */
  function choosy(seed: number) {
    const g = open(seed, { w: 326, h: 705 });
    while (!g.over) {
      const at = room(g.paper);
      if (at) {
        put(g, { ...at, size: 0.96, wag: 0 });
        scoop(g);
      }
      run(g, 4);
    }
    return g;
  }
  it('letting go over whatever swims nearest gets less than half of what choosing dry spots gets', () => {
    const middle = (list: Game[]) => list.map((g) => g.got.length).sort((a, b) => a - b)[Math.floor(list.length / 2)];
    const rough = [1, 2, 3, 4, 5, 6, 7].map(careless);
    const nice = [1, 2, 3, 4, 5].map(choosy);
    expect(rough.every((g) => g.over && g.lost >= 3)).toBe(true);
    expect(nice.reduce((a, g) => a + g.lost, 0)).toBeLessThanOrEqual(1);
    expect(middle(rough)).toBeLessThanOrEqual(5);
    expect(middle(nice)).toBeGreaterThanOrEqual(middle(rough) * 2);
  }, 60000);
});

describe('のせる場所', () => {
  it('uses less paper when the tail hangs over the frame', () => {
    const p = newPaper(1);
    const middle = lay(koaka(), O);
    const rim = lay(koaka({ x: 74, a: Math.PI }), O); // 頭は内側、尾は枠の外
    expect(hold(p, rim).on).toBe(true);
    expect(rim.cells.length).toBeLessThan(middle.cells.length * 0.75);
    // 体の半分より多くが外なら、すべり落ちる
    expect(hold(p, lay(koaka({ x: 104, a: Math.PI }), O)).on).toBe(false);
  });

  it('every kind of fish fits on a new sheet, the big ones on far more of it', () => {
    const size = Object.fromEntries(Object.keys(KINDS).map((k) => [k, lay(koaka({ kind: k }), O).cells.length]));
    for (const k of Object.keys(KINDS)) expect(hold(newPaper(1), lay(koaka({ kind: k }), O)).on, k).toBe(true);
    expect(size.demekin).toBeGreaterThan(size.koaka * 2);
    expect(size.ryukin).toBeGreaterThan(size.koaka * 2);
  });

  it('finds the last place, and says so when there is none', () => {
    const p = newPaper(1);
    expect(room(p)).not.toBeNull();
    p.wet.fill(1);
    expect(room(p)).toBeNull();
    for (let i = 0; i < N * N; i++) if (i % N > 70) p.wet[i] = 0;
    expect(room(p)!.x).toBeGreaterThan(0);
  });
});

describe('1枚の遊び', () => {
  it('scoops everybody over the paper at once', () => {
    const g = open(1);
    put(g, { x: -40, a: 1.57 }, { x: 30, a: 1.57 });
    expect(above(g).map((q) => q.ok)).toEqual([true, true]);
    expect(scoop(g)).toMatchObject({ n: 2, torn: 0 });
    // すくっているあいだは、もう1回すくえない
    expect(scoop(g)).toBeNull();
    run(g, 1.3);
    expect(g.got).toHaveLength(2);
    expect(g.poi.busy).toBe(0);
  });

  it('tears under the one on a wet place, and the sheet can still be used', () => {
    const g = open(2);
    put(g, {});
    scoop(g);
    run(g, 1.3);
    put(g, { a: 0.3 });
    expect(above(g)[0].ok).toBe(false);
    expect(scoop(g)).toMatchObject({ n: 0, torn: 1 });
    run(g, 1.3);
    expect(g.lost).toBe(1);
    expect(sum(g.paper.hole)).toBeGreaterThan(300);
    expect(g.over).toBe(false);
    // 穴の上の金魚は、素通りする
    put(g, { a: 0.15 });
    expect(above(g)).toHaveLength(0);
  });

  it('keeps the word of the label: who slips onto a wet place while the finger lets go is lifted where it was seen', () => {
    /** The one on the sheet was safe `gap` seconds ago and has swum `more` past the first place where it is not. */
    const slip = (gap: number, more: number) => {
      const g = open(3);
      put(g, { x: -20, a: 1.57 });
      scoop(g);
      run(g, 1.3);
      let x = 70;
      const ok = () => (put(g, { x, a: 1.57 }), above(g)[0]!.ok);
      while (ok()) x--;
      const bad = x;
      x++;
      expect(ok()).toBe(true);
      (logic.note as unknown as (g: Game, on: unknown) => void)(g, above(g));
      g.fish[0]!.x = g.poi.x + bad - more;
      g.t += gap;
      expect(above(g)[0]!.ok).toBe(false);
      return scoop(g)!.torn;
    };
    expect(slip(0.15, 4)).toBe(0);
    expect(slip(0.5, 4)).toBe(1); // that was long ago
    expect(slip(0.15, 32)).toBe(1); // that is another place
  });

  it('ends when no dry place is left', () => {
    const g = open(3);
    put(g, {});
    scoop(g);
    run(g, 1.3);
    expect(g.over).toBe(false);
    g.paper.wet.fill(1);
    run(g, 1);
    expect(g.over).toBe(true);
    expect(dry(g.paper)).toBe(0);
  });

  it('can be ended by hand, while somebody could still squeeze one more in', () => {
    const g = open(4);
    put(g, {});
    scoop(g);
    run(g, 1.3);
    (logic.stop as unknown as (g: Game) => void)(g);
    expect(g.over).toBe(true);
    expect(g.got).toHaveLength(1);
  });

  it('keeps small fish in the tub, whatever comes in', () => {
    const g = open(5);
    for (let i = 0; i < 30; i++) {
      g.fish.pop();
      g.got.push({ kind: 'koaka', t: 0, x: 0, y: 0, share: 1, cells: 1 });
      run(g, 0.2);
      expect(g.fish.filter((f) => KINDS[f.kind as keyof typeof KINDS].len < 82).length).toBeGreaterThan(0);
    }
  });

  it('never tears for a small child, takes the nearest fish, and ends by itself after ten', () => {
    const g = open(6, { kids: true });
    for (let i = 0; i < 40 && !g.over; i++) {
      scoop(g);
      run(g, 1.2);
    }
    expect(g.got).toHaveLength(KIDS_GOAL);
    expect(g.lost).toBe(0);
    expect(g.over).toBe(true);
    // ほうっておいても、終わらない
    const idle = open(7, { kids: true });
    run(idle, 60);
    expect(idle.over).toBe(false);
  });
});

describe('終わりのことば', () => {
  const got = (n: number, o = {}) => Array.from({ length: n }, (_, i) => ({ kind: 'koaka', t: i * 5 + 5, x: 60, y: 60, share: 1, cells: 400, ...o }));
  const game = (o: object) => ({ got: [], scoops: [], lost: 0, ...o }) as never;
  const one = (n: number) => got(n).map((q) => ({ t: q.t, n: 1, torn: 0 }));

  it('the man of the stall says one thing he really saw', () => {
    expect(seenBy(game({}))).toBeNull();
    expect(seenBy(game({ got: got(8, { share: 0.6 }), scoops: one(8) }))).toBe('8匹もわくに尾をかけていったね');
    expect(seenBy(game({ got: got(8), scoops: one(8), lost: 9 }))).toContain('穴が9つ');
    expect(seenBy(game({ got: got(8), scoops: one(8) }))).toContain('穴が1つもない');
    expect(seenBy(game({ got: got(6), scoops: [{ t: 1, n: 3, torn: 0 }, { t: 2, n: 3, torn: 0 }], lost: 1 }))).toContain('いっぺんに3匹');
    // これといったことがなければ、だまっている（かわりに、数のことを言う）
    expect(seenBy(game({ got: got(3), scoops: one(3), lost: 1 }))).toBeNull();
    for (const f of [tip(game({})), tip(game({ got: got(8), scoops: one(8) }))]) expect(f.length).toBeLessThan(40);
  });

  it('writes numbers the way the sign of a stall does', () => {
    expect([0, 1, 9, 10, 11, 20, 23].map(kanji)).toEqual(['零', '一', '九', '十', '十一', '二十', '二十三']);
    expect(new Set([0, 1, 5, 8, 11, 14, 17].map(uncle)).size).toBe(7);
  });
});

describe('やぶれたわけ', () => {
  it('names what the fish really lay on', () => {
    const reason = logic.reason as unknown as (p: Paper, cells: number[]) => string;
    const { cells } = lay(koaka(), O);
    const p = newPaper(1);
    soak(p, cells);
    expect(reason(p, cells)).toBe('ato');
    for (const i of cells) p.wet[i] = 0.3;
    expect(reason(p, cells)).toBe('mizu');
    for (const i of cells) p.hole[i] = 1;
    expect(reason(p, cells)).toBe('ana');
  });
});

describe('紙の種類', () => {
  const paperOf = logic.newPaper as unknown as (seed: number, kind: string) => Paper & { soft: number };
  const openWith = logic.open as unknown as (seed: number, o: { kami: string }) => Game & { paper: Paper & { soft: number } };
  /** その紙の上の、x,y に小赤が来たら、もつか */
  const holds = (p: Paper, o: Partial<Fish>) => hold(p, lay(koaka({ wag: 0, ...o }), O)).hold >= LIMIT;

  it('water in the newspaper runs up and down, and leaves the place beside the fish dry', () => {
    const spread = (kind: string) => {
      const p = paperOf(3, kind);
      const { cells } = lay(koaka({ a: Math.PI / 2 }), O);
      soak(p, cells);
      for (let i = 0; i < 200; i++) seep(p, 0.1);
      const now = Array.from(p.wet.keys()).filter((i) => p.wet[i] >= 0.05);
      const span = (pick: (i: number) => number) => {
        const of = (list: number[]) => Math.max(...list.map(pick)) - Math.min(...list.map(pick));
        return of(now) - of(cells);
      };
      return { wide: span((i) => i % N), tall: span((i) => Math.floor(i / N)) };
    };
    const [paper, plain] = [spread('shinbun'), spread('washi')];
    expect(paper.tall).toBeGreaterThan(paper.wide * 2);
    expect(paper.wide).toBeLessThan(plain.wide);
  });

  it('the wafer never lets water spread, but goes soft from the middle, and holds longest at the frame', () => {
    const g = openWith(2, { kami: 'monaka' });
    run(g, 20);
    expect(g.paper.soft).toBe(0); // not before the first one
    put(g, { y: -40 });
    scoop(g);
    const wet = wetCells(g.paper);
    g.fish = [];
    run(g, 50);
    expect(wetCells(g.paper)).toBe(wet);
    expect(holds(g.paper, { y: 30 })).toBe(false);
    expect(holds(g.paper, { x: 72, a: Math.PI, y: 40 })).toBe(true);
    // いつかは、おしまいになる
    run(g, 90);
    expect(g.over).toBe(true);
  });

  it('moths have been at the old sheet: it does not hang slack for that, and water does not cross a hole', () => {
    const p = paperOf(5, 'mushi');
    const born = sum(p.hole);
    expect(born).toBeGreaterThan(500);
    expect(born).toBeLessThan(sum(INSIDE) * 0.2);
    expect(paperOf(5, 'mushi').hole).toEqual(p.hole);
    expect(paperOf(6, 'mushi').hole).not.toEqual(p.hole);
    expect(p.slack).toBe(0);
    p.wet.forEach((_, i) => (p.wet[i] = p.hole[i] ? 0 : 1));
    p.moving = true;
    for (let i = 0; i < 20; i++) seep(p, 0.1);
    expect(p.wet.every((w, i) => !p.hole[i] || w === 0)).toBe(true);
  });

  it('the tissue has a second sheet: a tear bares a dry one, wider than the fish, and only the next tear there makes a hole', () => {
    const p = paperOf(3, 'tissue') as Paper & { soft: number; bare: Uint8Array };
    const { cells } = lay(koaka(), O);
    soak(p, cells);
    expect(holds(p, {})).toBe(false);
    tear(p, cells);
    expect(sum(p.hole)).toBe(0);
    expect(sum(p.bare)).toBeGreaterThan(cells.length);
    expect(holds(p, {})).toBe(true);
    tear(p, cells);
    expect(sum(p.hole)).toBeGreaterThanOrEqual(cells.length * 0.9);
    expect(holds(p, {})).toBe(false);
  });

  it('the tissue is not over while the top sheet can still be torn, and says so once', () => {
    const g = openWith(4, { kami: 'tissue' });
    put(g, {});
    scoop(g);
    g.fish = [];
    run(g, 2);
    g.paper.wet.fill(1);
    run(g, 3);
    expect(g.over).toBe(false);
    expect(g.events.filter((e) => e.k === 'peel')).toHaveLength(1);
    (g.paper as unknown as { bare: Uint8Array }).bare.fill(1);
    run(g, 2);
    expect(g.over).toBe(true);
  });
});
