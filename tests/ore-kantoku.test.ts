import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COPIES, ODD, TIP, foeLine } from '../public/play/ore-kantoku/aite.js';
import { TIMES, VOICE, ebb, many, open, run, shout, tick } from '../public/play/ore-kantoku/logic.js';
import { ALL, GAMES, SQUAD, USUAL, good, lineup, mirror, setup } from '../public/play/ore-kantoku/teams.js';
import { HASH, fromHash, toHash } from '../public/play/ore-kantoku/tomo.js';
import { KEEP, addDuel, day, duelId, readDuels, recordHtml, totals, upOf } from '../public/play/ore-kantoku/kiroku.js';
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
  it('has a short and true line for every opponent', () => {
    type Foe = { id: string; run: number; stay: number; shoot: number; energy: number; lazy?: boolean; still?: boolean };
    const fast = Math.max(...ALL.map((p) => p.run));
    for (const g of all) {
      const list = (g.mirror ? mirror(Object.fromEntries(ALL.map((p) => [p.id, [30, 50]])) as Board) : g.them) as Foe[];
      for (const p of list) {
        const [name, line] = foeLine(g, p.id) as [string, string];
        const at = `${g.id} ${p.id} ${line}`;
        expect(line, at).toBeTruthy();
        // #msg の2行に収まる長さ
        expect(line.length, at).toBeLessThanOrEqual(16);
        expect(name.length + 1 + line.length, at).toBeLessThanOrEqual(30);
        expect(line + name, at).not.toContain('札');
        if (/速い|速さ/.test(line)) expect(p.run, at).toBeGreaterThanOrEqual(8);
        if (line.includes('町のだれより速い')) expect(p.run, at).toBeGreaterThan(fast);
        if (/足のおそ|足はおそ/.test(line)) expect(p.run, at).toBeLessThanOrEqual(6);
        if (line.includes('足はふつう')) expect(Math.abs(p.run - 7.1), at).toBeLessThanOrEqual(0.3);
        if (line.includes('ばてない')) expect(p.stay, at).toBeGreaterThanOrEqual(3);
        if (line.includes('ばてている')) expect(p.energy, at).toBeLessThan(0.5);
        if (/シュート.*(強|こわ)|打(てば|つと)強め|ねらう。強め/.test(line)) expect(p.shoot, at).toBeGreaterThanOrEqual(0.7);
        if (/守ら(ない|ず)/.test(line)) expect(p.lazy, at).toBe(true);
        if (p.lazy) expect(line, at).toMatch(/守ら/);
        if (line.includes('持ち場')) expect(p.still, at).toBe(true);
        if (line.includes('取りに来る')) expect((g as { style?: { press?: number } }).style?.press, at).toBeGreaterThan(26);
      }
      for (const id of ODD[g.id as keyof typeof ODD] ?? []) {
        const p = list.find((q) => q.id === id)!;
        expect(p.lazy || p.run >= 8 || p.shoot >= 0.8, `${g.id} ${id}`).toBe(true);
      }
    }
    expect(Object.keys(COPIES).sort()).toEqual(ALL.map((p) => p.id).sort());
    expect(TIP).not.toContain('札');
  });
});

describe('友だちと勝負', () => {
  const some: Board = { 湯: [30, 95], 郵: [3, 68], 米: [26, 78], 畳: [51, 89], 図: [6, 49], 八: [55, 63], 酒: [3, 6], 花: [35, 13], 長: [27, 58], 歯: [42, 56], 犬: [31, 84] };
  it('carries both elevens in a link and refuses anything that is not a team', () => {
    expect(fromHash(toHash(some))).toEqual({ from: some, to: null });
    expect(fromHash(toHash(some, USUAL as unknown as Board))).toEqual({ from: some, to: USUAL });
    // The page loads the game at once only for a longer hash than 20.
    expect(toHash(some).length).toBeGreaterThan(20);
    expect(toHash(some)).toMatch(/^#[\w=-]+$/);
    const code = toHash(some).slice(HASH.length);
    for (const bad of ['', code.slice(3), code.slice(0, 3).repeat(11), `${code}A`, code.replace(/^./, '!'), code.slice(3) + 'BAA']) expect(fromHash(HASH + bad), bad).toBeNull();
  });
  it('favours neither side, and gives the same numbers in every browser', () => {
    const r = many({ me: lineup(USUAL), them: mirror(USUAL), score: [0, 0], style: {} }, 5000, 240);
    expect(Math.abs(r.win - r.lose)).toBeLessThan(45);
    for (const v of [0, 0.3, 1, 2.75, 7.5, 31.9]) expect(ebb(v)).toBeCloseTo(Math.exp(-v), 6);
    // Math.exp, pow and the like may differ in the last digit from one browser to the next
    const code = readFileSync('public/play/ore-kantoku/logic.js', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/^const EXP.*$/m, '');
    expect(code).not.toMatch(/\*\*|Math\.(exp|pow|sin|cos|hypot|log)/);
  });
});

describe('友だちと勝負の記録', () => {
  const duel = (id: string, win = 100, lose = 100) => ({ id, t: Date.UTC(2026, 11, 27), win, lose });
  it('knows one duel from either side, whatever the order the men were placed in', () => {
    const a = { 湯: [30, 95], 郵: [3, 68] };
    const b = { 湯: [31, 95], 米: [26, 78] };
    expect(duelId(a, b)).toBe(duelId(b, { 郵: [3, 68], 湯: [30, 95] }));
    expect(duelId(a, b)).not.toBe(duelId(a, a));
  });
  it('keeps the newest first, the same duel once, and no more than eight', () => {
    let list = addDuel([], duel('a', 300, 100));
    list = addDuel(list, duel('b'));
    expect(addDuel(list, duel('a', 0, 500))).toEqual(list);
    expect(list.map((d: any) => d.id)).toEqual(['b', 'a']);
    for (let i = 0; i < KEEP; i++) list = addDuel(list, duel(`n${i}`));
    expect(list).toHaveLength(8);
    expect(list[0]!.id).toBe('n7');
  });
  it('counts wins and losses by the same margin as the result', () => {
    expect([upOf(duel('a', 130, 100)), upOf(duel('a', 129, 100)), upOf(duel('a', 100, 130))]).toEqual([1, 0, -1]);
    const three = [duel('a', 300, 100), duel('b', 300, 100), duel('c', 300, 100), duel('d', 0, 400)];
    expect(totals(three)).toBe('3勝1敗');
    expect(totals([...three, duel('e')])).toBe('3勝1敗1分');
    expect(day(Date.UTC(2026, 11, 26, 15))).toBe('12/27');
  });
  it('takes broken storage for none, and shows nothing then', () => {
    for (const bad of [null, '', '{', '{}', '[1]', '[null]', JSON.stringify([duel('a', 501, 0)]), JSON.stringify([{ ...duel('a'), t: '1' }])]) expect(readDuels(bad as string), String(bad)).toEqual([]);
    expect(readDuels(JSON.stringify([duel('a')]))).toHaveLength(1);
    expect(recordHtml([])).toBe('');
  });
});
