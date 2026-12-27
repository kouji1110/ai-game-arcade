import { describe, expect, it } from 'vitest';
import { STAGES, broadcast, keyOf, kind, options, table } from '../public/play/ore-nara-mahjong/stages.js';
import { SECOND, call } from '../public/play/ore-nara-mahjong/second.js';
import { answer, proKey, ranking, temper, verdict, worthOf } from '../public/play/ore-nara-mahjong/sums.js';
import { choose, copy, deal, dice, discard, finish, moves, redeal, takeTsumo, top } from '../public/play/ore-nara-mahjong/table.js';
import { THOUSAND } from '../public/play/ore-nara-mahjong/thousand.js';
import { count, doraOf, read, score, shanten, spread } from '../public/play/ore-nara-mahjong/tiles.js';

const far = (hand: string) => shanten(count(read(hand)));
const points = (hand: string, win: string, how: object) => {
  const v = score(count(read(hand)), { win: read(win)[0], seat: 1, round: 0, dora: [], ura: [], ...how });
  return v && [v.han, v.fu, v.total];
};
const day = (id: string) => (THOUSAND as Record<string, { all: Record<string, number[]>; day: string[] }>)[id]!;

describe('俺ならこうする 麻雀プロ編', () => {
  it('counts how far a hand is from done', () => {
    expect(['234m456p678s22345s', '123m456p789s1122z', '1133m5577p2288s1z', '19m19p19s1234567z', '123456789m1234p', '147m258p369s1234z'].map(far)).toEqual([-1, 0, 0, 0, 0, 6]);
  });
  it('knows the points every player of mahjong knows', () => {
    expect(points('234m456p678s22345s', '5s', { riichi: true })).toEqual([3, 30, 3900]);
    expect(points('234m456p678s22345s', '5s', { tsumo: true })).toEqual([3, 20, 2700]);
    expect(points('1133m5577p2288s11z', '1z', { seat: 0 })).toEqual([2, 25, 2400]);
    expect(points('111m999p111z23455s', '5s', {})).toEqual([3, 60, 7700]);
    expect(points('223344m556677p88s', '2m', { riichi: true })).toEqual([6, 30, 12000]);
    // no yaku, no win
    expect(points('123m456p678s999s22z', '6s', {})).toBeNull();
    expect([8, 30, 33].map(doraOf)).toEqual([0, 27, 31]);
  });
  it('neither makes nor loses points or tiles in a whole hand', () => {
    for (let i = 0; i < 12; i++) {
      const s = finish(deal(dice(i), i % 4));
      const riichi = s.riichi.filter((r: number) => r >= 0).length;
      const sum = moves(s).reduce((a: number, b: number) => a + b, 0);
      expect(Math.round(sum)).toBe(s.end.how === 'draw' ? -1000 * riichi : 0);
      const used = [...s.hands.flatMap(spread), ...s.rivers.flat().map((d: { t: number }) => d.t), ...s.wall];
      expect(used).toHaveLength(136 - 14);
      expect(Math.max(...count(used))).toBeLessThanOrEqual(4);
    }
  });
  it.each(STAGES)('$id: is a table that could be, and what nobody sees is dealt so that it fits', (stage) => {
    const s = table(stage);
    expect(spread(s.hands[0])).toHaveLength(14);
    expect(s.hands[0][s.drawn]).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) {
      const w = redeal(s, dice(i));
      const all = [...w.hands.flatMap(spread), ...w.rivers.flat().map((d: { t: number }) => d.t), ...w.wall, w.ind, w.ura];
      expect(Math.max(...count(all))).toBeLessThanOrEqual(4);
      w.riichi.forEach((r: number, o: number) => { if (r >= 0) expect(shanten(w.hands[o])).toBe(0); });
    }
  });
  it.each(STAGES)('$id: every discard has its thousand rounds, and the day on television is a real one that goes wrong or looks right', (stage) => {
    const { all, day: shown } = day(stage.id);
    expect(Object.keys(all).sort()).toEqual(ranking(stage).map((o) => o.key).sort());
    for (const l of Object.values(all)) expect(l.filter((_, i) => i % 2).reduce((a, b) => a + b, 0)).toBe(1000);
    const s = broadcast(stage, shown);
    discard(s, { t: kind(stage.pro.t), riichi: stage.pro.riichi });
    finish(s, { deep: true, mode: stage.pro.riichi ? '' : 'wait' });
    if (stage.points) expect(top(s)).toBe(false);
    else if (stage.id === 'nige') expect(moves(s)[0]).toBeGreaterThanOrEqual(0);
    else expect(moves(s)[0]).toBeLessThan(0);
  });
  it('plays the recorded rounds again to the same result', () => {
    // Changed the rules or the players? node scripts/ore-nara-mahjong-sim.mjs, then read the memos (`why`) against the numbers.
    const stage = STAGES[2]!, base = table(stage), o = { t: kind(stage.pro.t), riichi: stage.pro.riichi };
    const seen = day(stage.id).all[proKey(stage)]!, known = new Set(seen.filter((_, i) => i % 2 === 0));
    for (let i = 0; i < 15; i++) {
      const s = copy(redeal(base, dice(5000 + i)));
      discard(s, o);
      if (!s.end) finish(s, { deep: true, mode: 'wait' });
      expect(known.has(Math.round(moves(s)[0]! / 100))).toBe(true);
    }
  });
  it('lets the professional be right four times and wrong four times, as the memos say', () => {
    expect(STAGES.map((s) => verdict(s, proKey(s), false).win)).toEqual([true, false, false, true, false, false, true, true]);
    expect(verdict(STAGES[1]!, keyOf({ t: kind('八萬'), riichi: false }), true).head).toBe('言うだけのことはあった');
    expect(verdict(STAGES[0]!, keyOf({ t: kind('發'), riichi: false }), true).head).toBe('1局だけの天才だった');
    expect(ranking(STAGES[2]!)[0]!.key).toBe(keyOf({ t: kind('一筒'), riichi: false }));
    // the memo of 「もう来ない牌を待つ」: how often he was paid for a tile that no longer exists
    const paid = day('konai').all[proKey(STAGES[6]!)]!.reduce((k, x, i, l) => k + (i % 2 === 0 && (x === 10 || x === 15) ? l[i + 1]! : 0), 0);
    expect(STAGES[6]!.why).toContain(`${paid}回`);
    // the memo of 「捨てられない」: how often each won. A quiet win may be as small as what one gets for being one tile away,
    // so for the professional the numbers hold only from both sides (341 was counted by playing the thousand again).
    const over = (key: string, least: number) => day('sutenai').all[key]!.reduce((k, x, i, l) => k + (i % 2 === 0 && x > least ? l[i + 1]! : 0), 0);
    const [, , won, reached] = STAGES[5]!.why.match(/[0-9]+(?=回)/g)!.map(Number);
    expect(reached).toBe(over(keyOf({ t: kind('發'), riichi: true }), 30));
    expect(won).toBeGreaterThanOrEqual(over(proKey(STAGES[5]!), 30));
    expect(won).toBeLessThan(over(proKey(STAGES[5]!), 0));
    // the memo of the last hand: 600 of 1000 end with somebody asking why
    expect(worthOf(STAGES.at(-1)!, proKey(STAGES.at(-1)!))).toBeLessThan(400);
    expect(worthOf(STAGES.at(-1)!, 'win')).toBe(0);
  });
  it('may refuse a win that is not worth first place, and the computer does', () => {
    const s = table(STAGES.at(-1)!);
    expect(top(takeTsumo(copy(s)))).toBe(false);
    expect(options(s).some((o) => o.riichi && o.t === s.drawn)).toBe(true);
    expect(choose(s, 0).t).toBe(kind('五萬'));
  });
});

describe('俺ならこうする 麻雀プロ編・二日め', () => {
  it.each(SECOND)('$id: is a table that could be, and the caller always says something else', (stage) => {
    const s = table(stage), { all, day: shown } = day(stage.id);
    expect(spread(s.hands[0])).toHaveLength(14);
    expect(136 - 14 - 53 - s.rivers.flat().length).toBe(s.wall.length);
    expect(Object.keys(all).sort()).toEqual(options(s).map(keyOf).sort());
    for (const key of Object.keys(all)) { const said = call(stage, key).key; expect(said).not.toBe(key); expect(all[said]).toBeDefined(); }
    expect(broadcast(stage, shown).wall).toHaveLength(s.wall.length);
  });
  it('has callers who are right and callers who are wrong, whoever they are', () => {
    // fifty years: wrong. A child: right. The pawnbroker: wrong. A grandmother on her first day: right. A mother who has cooked: right. The man at the fishing pond: right. The professional on his sofa: wrong.
    expect(SECOND.map((s) => keyOf({ t: kind(s.caller.first.t), riichi: s.caller.first.riichi }) === ranking(s)[0]!.key)).toEqual([false, true, false, true, true, true, false]);
    // whoever took the first one is told something better or worse by a clear margin
    for (const s of SECOND) { const first = keyOf({ t: kind(s.caller.first.t), riichi: s.caller.first.riichi }); expect(answer(s, first, true).even).toBe(false); expect(answer(s, ranking(s)[0]!.key, false)).toMatchObject({ win: true, even: false }); }
    // the numbers in the last memo
    expect(SECOND.at(-1)!.why).toContain(`${worthOf(SECOND.at(-1)!, keyOf({ t: kind('四筒'), riichi: false }))}回`);
    expect(SECOND.at(-1)!.why).toContain(`${worthOf(SECOND.at(-1)!, keyOf({ t: kind('六萬'), riichi: false }))}回`);
  });
  it('waits on the two North tiles rather than the three five-characters, as often as its memo says', () => {
    const stage = SECOND.find((s) => s.id === 'tsuribori')!;
    // a win nets more than 20 (hundreds): a drawn hand gives at most that, and the dora makes the smallest win 26
    const won = (name: string) => day('tsuribori').all[keyOf({ t: kind(name), riichi: true })]!.reduce((k, x, i, l) => k + (i % 2 === 0 && x > 20 ? l[i + 1]! : 0), 0);
    expect(stage.why).toContain(`${won('五萬')}回、五萬は${won('北')}回`);
  });
  it('sums up who answered the calls', () => {
    const all = (win: boolean, hear: boolean) => temper(SECOND.map(() => ({ win, hear })));
    expect(all(true, false).name).toBe('もう、だれも電話してこないプロ');
    expect(all(false, false).name).toBe('電話に出ないほうがいいプロ');
    expect(all(false, true).name).toBe('電話のとおりに打つプロ');
  });
});
