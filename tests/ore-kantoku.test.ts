import { describe, expect, it } from 'vitest';
import { TIMES, VOICE, many, open, run, shout, tick } from '../public/play/ore-kantoku/logic.js';
import { ALL, GAMES, SQUAD, USUAL, good, mirror, setup } from '../public/play/ore-kantoku/teams.js';
import { THEIRS } from '../public/play/ore-kantoku/theirs.js';

type Board = Record<string, [number, number]>;
const theirs = THEIRS as Record<string, string>;
const all = GAMES as unknown as { id: string; board: Board; them: unknown[]; score: [number, number]; aim: string; mirror?: string; men?: number; out?: string; memo: string }[];
const foes = (g: (typeof all)[number]) => (g.mirror ? mirror(USUAL) : g.them);
const up = (b: Board, d: number): Board => Object.fromEntries(Object.entries(b).map(([k, [x, y]]) => [k, [x, k === '湯' ? y : y - d]]));

describe('俺ならこうする サッカー監督編', () => {
  it.each(all)('$id: the board is a team, and the printed 500 are what the match gives now', (g) => {
    expect(Object.keys(g.board)).toHaveLength(g.men ?? 11);
    expect(g.board['湯']).toBeDefined();
    expect(g.board[g.out ?? '']).toBeUndefined();
    for (const id of Object.keys(g.board)) expect(ALL.some((p) => p.id === id)).toBe(true);
    expect(g.memo.length).toBeGreaterThan(20);
    if (g.mirror) return;
    expect(theirs[g.id]).toHaveLength(TIMES);
    // Changed the match or the teams? node scripts/ore-kantoku-sim.mjs --write
    expect(many(setup(g, g.board), 0, 30).marks.join('')).toBe(theirs[g.id]!.slice(0, 30));
  });
  it('plays the same match for the same board and dice, and keeps everybody on the pitch', () => {
    const o = { ...setup(all[0], USUAL), seed: 11 };
    const a = run(o);
    expect(run(o).log).toEqual(a.log);
    for (const p of [...a.me, ...a.them]) expect(p.x >= 0 && p.x <= 68 && p.y >= 0 && p.y <= 100 && p.e >= 0 && p.e <= 1).toBe(true);
  });
  it('sends the nearest one where the finger points, five times', () => {
    const m = open({ ...setup(all[0], USUAL), seed: 3 });
    for (let i = 0; i < 20; i++) tick(m);
    const p = shout(m, 60, 20)!;
    const far = Math.hypot(p.x - 60, p.y - 20);
    for (let i = 0; i < 12; i++) tick(m);
    expect(Math.hypot(p.x - 60, p.y - 20)).toBeLessThan(far);
    for (let i = 1; i < VOICE; i++) shout(m, 10, 40);
    expect(shout(m, 10, 40)).toBeNull();
  });
  it('gives no prize for sending everybody forward or back while losing', () => {
    const g = all[0]!;
    const n = 80;
    const [usual, high, low] = [USUAL, up(USUAL as unknown as Board, 22), up(USUAL as unknown as Board, -10)].map((b) => many(setup(g, b as Board), 0, n));
    expect(low.gf).toBeLessThan(usual.gf);
    expect(high.ga).toBeGreaterThan(usual.ga);
    expect(good(g, low)).toBeLessThan(good(g, usual));
  });
  it('turns the first board round for the last match', () => {
    const [m] = mirror({ 湯: [30, 97] });
    expect([m!.x, m!.y, (m as { gk?: boolean }).gk]).toEqual([38, 3, true]);
    expect(foes(all.at(-1)!)).toHaveLength(SQUAD.length);
  });
});
