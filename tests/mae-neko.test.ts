/** 前はねこ、横はさかな: every work can be done as light as the page says, and pieces fall as they should. */
import { describe, expect, it } from 'vitest';
import { canGlue, chip, count, dailyIndex, grade, holeSides, holes, index, limitFor, makeBlock, pack, pieces, unpack } from '../public/play/mae-neko-yoko-sakana/logic.js';
import { backed, deal, lottery, pull, safe, think, turningPoint, wins } from '../public/play/mae-neko-yoko-sakana/duel.js';
import { LADDER, SMALL } from '../public/play/mae-neko-yoko-sakana/match.js';
import { DAILY, STAGES } from '../public/play/mae-neko-yoko-sakana/forms.js';

import * as E from '../public/play/mae-neko-yoko-sakana/e.js';
import { blockOf, fromCode, toCode, twoOf } from '../public/play/mae-neko-yoko-sakana/moji.js';

interface Work { front: string; side: string; best: number; form: string }
const works = [...STAGES, ...DAILY] as Work[];

describe('pairs for ぬきっこ', () => {
  it('nobody wins by giving the first turn away: every deal can be played for a while', () => {
    expect(SMALL.length).toBeGreaterThan(15);
    for (const { front, side } of SMALL) for (let n = 0; n < 4; n++) {
      const b = makeBlock(front, side);
      let solid = deal(b, n * 977 + 5, 8);
      let turns = 0;
      for (let may = safe(b, solid); may.length; may = safe(b, solid), turns++) solid = pull(b, solid, may[(n * 7 + turns) % may.length]!).solid;
      expect(turns, `${front}/${side}`).toBeGreaterThan(2);
    }
  });
});

describe('works', () => {
  it('the AI form keeps both shadows, hangs together and weighs what it says', () => {
    expect(works.length).toBeGreaterThan(100);
    for (const w of works) {
      const name = `${w.front}:${w.side}`;
      const b = makeBlock(w.front, w.side);
      const form = unpack(w.form, b.size);
      expect(count(form), name).toBe(w.best);
      expect(holes(b, form).total, name).toBe(0);
      expect(pieces(b, form), name).toHaveLength(1);
      expect(form.every((v: number, i: number) => !v || b.hull[i]), name).toBe(true);
      expect(pack(form), name).toBe(w.form);
    }
  });
  it('no pair comes twice', () => {
    expect(new Set(works.map((w) => `${w.front}:${w.side}`)).size).toBe(works.length);
  });
});

describe('rules', () => {
  const b = makeBlock('jugi', 'yane');
  it('a piece that hangs on nothing falls, and the shadow shows a hole', () => {
    // The foot of the cross is one cube wide: cutting its upper half drops the lower.
    const { solid, fallen } = chip(b, b.hull, index(b, 2, 2, 1))!;
    expect(fallen).toEqual([index(b, 2, 2, 0)]);
    expect(holes(b, solid).total).toBe(4);
    expect(canGlue(b, solid, index(b, 2, 2, 1))).toBe(true);
    expect(canGlue(b, solid, index(b, 2, 2, 0))).toBe(false);
  });
  it('grades by the AI record', () => {
    expect([39, 40, 41, 43, 44, 50, 51].map((n) => grade(n, 40))).toEqual([4, 3, 2, 2, 1, 1, 0]);
    expect(limitFor(1, 40)).toBe(50);
  });
  it('the day picks a work, the first day the first one', () => {
    expect([dailyIndex('2026-12-23', 120), dailyIndex('2026-12-25', 120), dailyIndex('2027-04-22', 120)]).toEqual([0, 2, 0]);
  });
});

describe('which shadow has the hole', () => {
  it('names the front, the side or both, and only what the last cut opened', () => {
    // 「影に穴」 did not say which of the two shadows, nor which side of the table is the front (2026-12-24).
    const b = makeBlock('neko', 'sakana');
    const none = holes(b, new Uint8Array(b.hull));
    expect(holeSides(none)).toBe('');
    const with1 = (key: 'front' | 'side', from = none) => {
      const more = { front: new Uint8Array(from.front), side: new Uint8Array(from.side), total: from.total + 1 };
      more[key][0] = 1;
      return more;
    };
    const front = with1('front');
    expect(holeSides(front)).toBe('前');
    expect(holeSides(with1('side'))).toBe('横');
    expect(holeSides(with1('side', front))).toBe('前と横');
    expect(holeSides(with1('side', front), front)).toBe('横');
  });
});

describe('ぬきっこ: one cube each, whoever opens a hole loses', () => {
  type Who = 'ko' | 'jii' | 'daiku' | 'bucho';
  /** Somebody who takes any of the cubes that may go (careful), or any cube at all. Whether they win. */
  const plays = (n: number, who: Who, careful: boolean) => {
    const { small, turns } = LADDER.find((f) => f.who === who)!;
    const st = (small ? SMALL[n % SMALL.length] : STAGES[4 + (n % (STAGES.length - 4))]) as Work;
    const b = makeBlock(st.front, st.side);
    let solid = deal(b, n * 31 + 7, turns);
    const luck = lottery(n * 31 + 12);
    let moves = 0;
    for (let mine = true; ; mine = !mine, moves++) {
      const from = careful ? safe(b, solid) : [...solid.keys()].filter((i) => solid[i]);
      if (mine && !from.length) return false;
      const r = pull(b, solid, mine ? from[Math.floor(luck() * from.length)]! : think(b, solid, who, luck, moves < 2));
      if (r.open) return !mine;
      solid = r.solid;
    }
  };
  const share = (who: Who, careful: boolean, n = 150) => Array.from({ length: n }, (_, k) => plays(k, who, careful)).filter(Boolean).length / n;

  it('begins whole, with cubes that may go', () => {
    for (let n = 0; n < 12; n++) {
      const st = STAGES[n] as Work;
      const b = makeBlock(st.front, st.side);
      const solid = deal(b, n, 10);
      expect(holes(b, solid).total).toBe(0);
      expect(pieces(b, solid)).toHaveLength(1);
      const may = safe(b, solid);
      expect(may.length).toBeGreaterThan(3);
      for (const i of may) expect(backed(b, solid, i)).toEqual({ front: true, side: true });
    }
  });
  it('who looks beats the first two nearly always, who presses anything never the last two', () => {
    const got = { ko: share('ko', true), jii: share('jii', true), daiku: share('daiku', true), bucho: share('bucho', true) };
    expect(got.ko, JSON.stringify(got)).toBeGreaterThan(0.65);
    expect(got.jii, JSON.stringify(got)).toBeGreaterThan(0.6);
    expect(got.bucho, JSON.stringify(got)).toBeLessThan(0.45);
    expect(share('daiku', false)).toBeLessThan(0.25);
    expect(share('bucho', false)).toBeLessThan(0.25);
  }, 20000);
  it('the tortoise takes the winning cube when few are left', () => {
    let read = 0;
    for (let n = 0; n < 40 && read < 5; n++) {
      const b = makeBlock('jugi', 'yane');
      const solid = deal(b, n, 2);
      const good = safe(b, solid).filter((i) => wins(b, pull(b, solid, i).solid, { n: 160 }) === false);
      if (!good.length || safe(b, solid).length > 5) continue;
      read++;
      expect(good).toContain(think(b, solid, 'bucho', lottery(n)));
    }
    expect(read).toBeGreaterThan(2);
  });
});

describe('the move that would have won', () => {
  it('is really a winning one, and stands in a round that was lost', () => {
    let seen = 0;
    for (let n = 0; n < 30 && seen < 4; n++) {
      const p = SMALL[n % SMALL.length]!;
      const b = makeBlock(p.front, p.side);
      const steps = [deal(b, n, 5), deal(b, n, 3), deal(b, n, 1)];
      const t = turningPoint(b, steps);
      if (!t) continue;
      seen++;
      for (const i of t.good) expect(wins(b, pull(b, t.solid, i).solid, { n: 2000 })).toBe(false);
    }
    expect(seen).toBe(4);
  });
});

describe('字で作る', () => {
  const ni = ['.....', '.###.', '.....', '.....', '#####'];
  const ki = ['..#..', '#####', '..#..', '.###.', '#.#.#'];
  it('both solids throw both letters, the few with as little wood as each layer allows', () => {
    const { block, full, few } = blockOf(ni, ki, 5);
    for (const solid of [full, few]) expect(holes(block, solid).total).toBe(0);
    expect(few.every((v: number, i: number) => !v || full[i])).toBe(true);
    // the layers of 二 without ink are boards as thin as a hair: 1 + 1 + 3
    expect([count(few), block.thin.size]).toEqual([1 + 5 + 1 + 3 + 5, 5]);
    expect([...block.thin.values()].every((v) => v === 'x')).toBe(true);
  });
  it('a layer that neither letter has falls away', () => {
    expect(blockOf(['#', '.', '#'], ['#', '.', '#']).block.h).toBe(2);
  });
  it('the link carries two letters and nothing else', () => {
    for (const w of ['大吉', 'ゆき', '27', '𠮷❤️', '👨‍👩‍👧x']) expect(fromCode(toCode(w))).toBe(w);
    expect(twoOf(' 大 吉です').join('')).toBe('大吉');
    expect([fromCode('***'), fromCode(''), fromCode('_w'), fromCode('a'.repeat(400))]).toEqual(['', '', '', '']);
  });
});

describe('かいた絵の影', () => {
  const house = () => {
    const pad = E.blank();
    for (const [a, b, c, d] of [[12, 2, 2, 11], [2, 11, 22, 11], [22, 11, 12, 2]]) E.stroke(pad, a, b, c, d, 0.95);
    return pad;
  };
  const ring = () => {
    const pad = E.blank();
    for (const [a, b, c, d] of [[4, 4, 12, 4], [12, 4, 12, 9], [12, 9, 4, 9], [4, 9, 4, 4]]) E.stroke(pad, a, b, c, d, 0.95);
    return pad;
  };

  it('fills what is closed in, and nothing that is open to the edge', () => {
    const pad = house();
    const before = E.inkOf(pad);
    expect(E.fill(pad, 0, 0)).toBe(false);
    expect(E.inkOf(pad)).toBe(before);
    expect(E.fill(pad, 12, 8)).toBe(true);
    expect(E.inkOf(pad)).toBeGreaterThan(before);
    expect(E.fill(pad, 23, 23)).toBe(false);
  });
  it('a small drawing grows to the whole height or width and stands on the ground', () => {
    const rows = E.rowsOf(ring())!;
    expect(rows).toHaveLength(E.SIDE);
    expect(rows.at(-1)).toContain('#');
    expect(rows.some((r) => r[0] === '#') && rows.some((r) => r.at(-1) === '#')).toBe(true);
    expect(E.rowsOf(E.blank())).toBeNull();
  });
  it('the few cubes throw both drawings and nothing more', () => {
    const [a, b] = [E.rowsOf(house())!, E.rowsOf(ring())!];
    const { block, few } = blockOf(a, b, 7);
    const front = new Set<string>();
    few.forEach((v: number, i: number) => {
      if (!v) return;
      const x = i % block.w;
      const z = Math.floor(i / (block.w * block.d));
      if (block.thin.get(i) !== 'x') front.add(`${x},${z}`);
    });
    const want = a.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [`${x},${E.SIDE - 1 - y}`] : [])));
    expect([...front].sort()).toEqual(want.sort());
  });
  it('the link carries both drawings, and a torn one is refused', () => {
    const code = E.packPads(house(), ring());
    expect(E.unpackPads(code)!.map((p) => [...p])).toEqual([[...house()], [...ring()]]);
    expect(E.unpackPads(code.slice(1))).toBeNull();
    expect(E.unpackPads(E.packPads(E.blank(), ring()))).toBeNull();
  });
  it('everybody draws as often as the others, at least twice, and never with themselves', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const rounds = E.roundsFor(n);
      const each = Array.from({ length: n }, (_, i) => rounds.flat().filter((w) => w === i).length);
      expect(new Set(each).size).toBe(1);
      expect(each[0]).toBeGreaterThanOrEqual(2);
      expect(rounds.every(([a, b]) => a !== b)).toBe(true);
      // 2人で12語ずつ見ても、足りる
      const used = new Set<string>();
      for (let i = 0; i < rounds.length * 2; i++) expect(E.threeOf(used)).toHaveLength(3);
    }
    expect(new Set(E.TOPICS).size).toBe(E.TOPICS.length);
    expect(E.TOPICS.some((w) => E.PEOPLE.some(([, name]) => name === w))).toBe(false);
  });
  it('a topic somebody wrote never comes back to them, and one that was offered but not drawn is offered again', () => {
    const written = [
      { word: 'おじいちゃんのめがね', by: 0 },
      { word: 'うちの炊飯器', by: 1 },
      { word: 'とうふ', by: 1 },
    ];
    for (let i = 0; i < 40; i++) {
      const three = E.offer({ written, used: new Set(['とうふ']), who: 0 });
      expect(three).toHaveLength(3);
      expect(new Set(three).size).toBe(3);
      expect(three).toContain('うちの炊飯器');
      expect(three).not.toContain('おじいちゃんのめがね');
      expect(three).not.toContain('とうふ');
    }
    expect(E.cleanTopic('  パパの\n  くつ ')).toBe('パパの くつ');
    expect(E.cleanTopic('あ'.repeat(30))).toHaveLength(E.LONGEST);
  });
  it('early is worth two, and the drawer gets one when somebody is right', () => {
    expect(E.award([0, 0, 0], { who: 0, by: 1, right: true, turning: true })).toEqual([2, 1, 0]);
    expect(E.award([0, 0, 0], { who: 0, by: 1, right: true, turning: false })).toEqual([1, 1, 0]);
    expect(E.award([0, 0, 0], { who: 0, by: 1, right: false, turning: true })).toEqual([0, 0, 0]);
    expect(E.winners([3, 1, 3])).toEqual([0, 2]);
    expect(E.yawAt(0)).toBeCloseTo(-Math.PI / 4);
    expect(E.yawAt(E.SPIN)).toBe(0);
  });
});
