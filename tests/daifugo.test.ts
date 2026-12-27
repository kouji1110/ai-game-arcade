import { describe, expect, it } from 'vitest';
import { bombs, dice, evening, foul, plays, round, type RuleId } from '../src/lib/daifugo';
import { COMMON, EFFECT, HOUSE_RULES, codeOf, houseOf, kindOf, paperText, places, quarrels } from '../src/lib/daifugo-rules';

const ALL = HOUSE_RULES.map((r) => r.id);
const rules = (...ids: RuleId[]) => new Set(ids);
/** `4s` = the 4 of spades. */
const card = (s: string) => (s === 'jo' ? 52 : ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'].indexOf(s.slice(0, -1)) * 4 + 'shdc'.indexOf(s.slice(-1)));
const hand = (s: string) => s.split(' ').map(card);
const pile = (s: string, low: number, run = false) => ({ size: hand(s).length, low, run, joker: false, suits: hand(s).reduce((m, c) => (c >= 52 ? m : m | (1 << (c & 3))), 0) });

describe('what may be laid down', () => {
  const cards = (list: ReturnType<typeof plays>) => list.map((p) => p.cards.toSorted((a, b) => a - b).join());
  it('takes stronger cards of the same number, weaker ones when the order is turned', () => {
    const mine = hand('4s 4h 9d Kc');
    expect(cards(plays(mine, pile('6s', 3), false, false, rules()))).toEqual([String(card('9d')), String(card('Kc'))]);
    expect(cards(plays(mine, pile('6s', 3), false, true, rules()))).toEqual([String(card('4s'))]);
    expect(plays(mine, pile('3s 3h', 0), false, false, rules())).toHaveLength(1);
  });
  it('fills a pair with a joker, and lets only the 3 of spades beat a joker', () => {
    expect(plays(hand('9d jo'), pile('6s 6h', 3), false, false, rules())).toHaveLength(1);
    const joker = { size: 1, low: 13, run: false, suits: 0, joker: true };
    expect(plays(hand('3s 2h'), joker, false, false, rules())).toHaveLength(0);
    expect(cards(plays(hand('3s 2h'), joker, false, false, rules('supe3')))).toEqual(['0']);
  });
  it('knows runs and the bound suit', () => {
    expect(plays(hand('5h 6h 7h 9s'), null, false, false, rules('kaidan')).filter((p) => p.run)).toHaveLength(1);
    expect(plays(hand('5h 6h 7h'), pile('4s 5s 6s', 1, true), false, false, rules('kaidan'))).toHaveLength(1);
    expect(cards(plays(hand('9s 9h Kd'), pile('6s', 3), true, false, rules('shibari')))).toEqual([String(card('9s'))]);
  });
  it('nobody goes out with the strongest', () => {
    expect(foul(hand('2s'), false, rules('hansoku'))).toBe(true);
    expect(foul(hand('2s'), true, rules('hansoku'))).toBe(false);
    expect(foul(hand('3s'), true, rules('hansoku'))).toBe(true);
    expect(foul(hand('8s'), false, rules('hansoku'))).toBe(false);
    expect(foul(hand('8s'), false, rules('hansoku', 'hachi'))).toBe(true);
    expect(foul(hand('2s'), false, rules())).toBe(false);
  });
});

describe('the four later rules', () => {
  it('lets three 3s go on anything once 砂嵐 is on, and only then', () => {
    const mine = hand('3s 3h 3d Kc');
    for (const under of [pile('2s', 12), pile('As Ah', 11), pile('4s 5s 6s 7s', 1, true)]) {
      expect(plays(mine, under, true, false, rules('storm'))).toContainEqual(expect.objectContaining({ cards: hand('3s 3h 3d') }));
      expect(plays(mine, under, true, false, rules()).filter((p) => p.size === 3)).toHaveLength(0);
    }
  });
  it('has the bomber name what is probably out there, and keep its own strong cards', () => {
    const gone = Array<number>(14).fill(0);
    expect(bombs(hand('4s 4h 5d'), gone, 1, false, rules())).toEqual([12]);
    expect(bombs(hand('2s 2h 4d'), gone, 3, false, rules())).not.toContain(12);
    // all of one number: that one, and out
    expect(bombs(hand('2s 2h'), gone, 1, false, rules())).toEqual([12]);
    gone[12] = 4;
    expect(bombs(hand('4d 9c'), gone, 1, false, rules())).not.toContain(12);
  });
  it('changes what happens in the same deals', () => {
    const laid = (...ids: RuleId[]) => evening({ players: 4, jokers: 2, rules: rules(...ids) }, 500, dice(9));
    const plain = laid('koukan');
    for (const id of ['reverse', 'ambulance', 'storm'] as const) expect(laid('koukan', id)).not.toEqual(plain);
    expect(laid('koukan', 'bomber').laid).toBeLessThan(plain.laid * 0.93);
  });
});

describe('a deal', () => {
  it('ends with everybody in one place, whatever the rules and the number of people', () => {
    const random = dice(1);
    for (let i = 0; i < 400; i++) {
      const players = 3 + (i % 4);
      const some = new Set(ALL.filter(() => random() < 0.5));
      const last = Array.from({ length: players }, (_, p) => p);
      const r = round({ players, jokers: i % 2 ? 1 : 2, rules: some }, i % 3 ? last : null, random);
      expect(r.order.toSorted()).toEqual(last);
      if (r.fell) expect(r.order[0]).not.toBe(0);
    }
  });
  it('ends with all sixteen on, also when a bomb empties several hands', () => {
    const random = dice(11);
    for (let i = 0; i < 2000; i++) {
      const players = 3 + (i % 4);
      const last = Array.from({ length: players }, (_, p) => p);
      const r = round({ players, jokers: i % 2 ? 1 : 2, rules: new Set(ALL), bold: i % 5 === 0 }, i % 7 ? last : null, random);
      expect(r.order.toSorted()).toEqual(last);
      if (r.fell) expect(r.order[0]).not.toBe(0);
    }
  });
  it('lets the 大富豪 fall whenever somebody else is first', () => {
    const t = evening({ players: 4, jokers: 2, rules: rules('koukan', 'miyako') }, 300, dice(3));
    expect(t.keep + t.fell).toBe(t.games);
  });
  it('still does what the page says of the two rules that matter (EFFECT)', () => {
    const up = (...ids: RuleId[]) => { const t = evening({ players: 4, jokers: 2, rules: rules(...ids) }, 2500, dice(5)); return (t.up / t.games) * 100; };
    expect(Math.abs(up('koukan') - EFFECT.base.up)).toBeLessThan(4);
    expect(Math.abs(up('koukan', 'miyako') - EFFECT.miyako.up)).toBeLessThan(4);
    expect(Math.abs(up() - EFFECT.koukan.up)).toBeLessThan(4);
  });
});

describe('the house', () => {
  const house = { rules: new Set(COMMON), players: 5, jokers: 1 as const };
  it('goes into an address and comes back, and nothing else does', () => {
    expect(houseOf(codeOf(house))).toEqual(house);
    expect(houseOf(codeOf({ ...house, rules: new Set(ALL) }))!.rules.size).toBe(16);
    // a link sent when there were twelve cards
    expect(houseOf('fff.4.2')!.rules).toEqual(new Set(ALL.slice(0, 12)));
    expect(ALL.slice(12)).toEqual(['reverse', 'ambulance', 'storm', 'bomber']);
    for (const bad of ['', 'zz.4.2', 'fff.9.2', '1ffff.4.2', 'f.4.3']) expect(houseOf(bad)).toBeNull();
  });
  it('finds what two houses quarrel about', () => {
    expect(quarrels(rules('hachi', 'ten'), rules('hachi', 'five')).map((r) => r.id)).toEqual(['five', 'ten']);
  });
  it('writes the message, and names the places', () => {
    expect(paperText(house, 'LINK')).toContain('あり：カード交換・都落ち・革命・8切り');
    expect(places(3)).toEqual(['大富豪', '平民', '大貧民']);
    expect(places(6)).toHaveLength(6);
  });
  it('names a house by what happened in it', () => {
    const sum = { games: 100, up: 65, leap: 0, keep: 40, laid: 0, turned: 0, fouls: 0, fell: 0 };
    expect(kindOf(rules(), sum)).toBe('毎回ふりだしの家');
    expect(kindOf(rules('koukan'), sum)).toBe('大貧民が3回に1回は居残る家');
    expect(kindOf(rules('koukan', 'miyako'), { ...sum, up: 85 })).toBe('大富豪がよく落ちる家');
    expect(kindOf(rules('koukan', 'jback'), { ...sum, keep: 33 })).toBe('大富豪が長つづきしない家');
    expect(kindOf(rules('koukan', 'hansoku'), { ...sum, keep: 48 })).toBe('大富豪が居すわる家');
  });
});
