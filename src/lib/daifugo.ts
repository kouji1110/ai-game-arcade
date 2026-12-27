/**
 * 大富豪のルール、どれでいく？ (/tools/daifugo/). The card game itself, played out by four quiet players, so that the page
 * can say what a house rule does instead of guessing. Pure; tested in tests/daifugo.test.ts.
 *
 * A card is `rank * 4 + suit`: rank 0 is a 3, 12 is a 2, suit 0 is spades; 52 and 53 are the jokers.
 */
export type RuleId = 'kakumei' | 'hachi' | 'jback' | 'supe3' | 'kaidan' | 'shibari' | 'koukan' | 'miyako' | 'hansoku' | 'five' | 'seven' | 'ten' | 'reverse' | 'ambulance' | 'storm' | 'bomber';
export type Rules = ReadonlySet<RuleId>;
export interface Table {
  /** 3 to 6. */
  players: number;
  jokers: 1 | 2;
  rules: Rules;
  /** They never keep a strong card back. Only to see whether what the page says hangs on how people play. */
  bold?: boolean;
}

const JOKER = 13;
const [R3, R5, R7, R8, R9, R10, RJ, RQ, R2] = [0, 2, 4, 5, 6, 7, 8, 9, 12] as const;
const rankOf = (c: number) => (c >= 52 ? JOKER : c >> 2);

/** Small and quick, and the same every time for the same seed. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What lies on the table. `low` is the weakest rank of a run; suits as bits. */
interface Pile { size: number; low: number; run: boolean; suits: number; joker: boolean }
interface Play extends Pile { cards: number[] }

const suitsOf = (cards: readonly number[]) => cards.reduce((m, c) => (c >= 52 ? m : m | (1 << (c & 3))), 0);
const bits = (m: number) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1);

/** Everything a hand can lay down on `pile` (null: it leads). Runs are made without a joker. `turned`: the weak ones are strong now. */
export function plays(hand: readonly number[], pile: Pile | null, bound: boolean, turned: boolean, rules: Rules): Play[] {
  const by: number[][] = Array.from({ length: 14 }, () => []);
  for (const c of hand) by[rankOf(c)]!.push(c);
  const jokers = by[JOKER]!;
  const out: Play[] = [];
  if (!pile?.run) {
    const [from, to] = pile ? [pile.size, pile.size] : [1, 4 + jokers.length];
    for (let r = 0; r < 13; r++) {
      const own = by[r]!;
      if (own.length === 0) continue;
      if (pile && (pile.low === JOKER || (turned ? r >= pile.low : r <= pile.low))) continue;
      for (let k = from; k <= to; k++) {
        const wild = Math.max(0, k - own.length);
        if (wild > jokers.length) continue;
        let use = own.slice(0, k - wild);
        if (pile && bound) {
          const fits = own.filter((c) => pile.suits & (1 << (c & 3)));
          if (fits.length + jokers.length < k) continue;
          use = fits.slice(0, k);
        }
        const cards = [...use, ...jokers.slice(0, k - use.length)];
        if (cards.length === k) out.push({ cards, size: k, low: r, run: false, suits: suitsOf(cards), joker: cards.length > use.length });
      }
    }
    if (jokers.length && pile?.low !== JOKER) {
      for (let k = from; k <= Math.min(to, jokers.length); k++) out.push({ cards: jokers.slice(0, k), size: k, low: JOKER, run: false, suits: pile?.suits ?? 0, joker: true });
    }
    // the one card that beats a joker lying alone
    if (pile && pile.low === JOKER && pile.size === 1 && rules.has('supe3') && hand.includes(0)) out.push({ cards: [0], size: 1, low: JOKER, run: false, suits: 1, joker: false });
  }
  // 砂嵐: three 3s go on anything, whatever its number of cards (leading, they are an ordinary three)
  if (pile && rules.has('storm') && by[R3]!.length >= 3) {
    const cards = by[R3]!.slice(0, 3);
    out.push({ cards, size: 3, low: R3, run: false, suits: suitsOf(cards), joker: false });
  }
  if (rules.has('kaidan') && (!pile || pile.run)) {
    for (let s = 0; s < 4; s++) {
      if (pile && bound && !(pile.suits & (1 << s))) continue;
      for (let r = 0; r < 11; r++) {
        let n = 0;
        while (r + n < 13 && by[r + n]!.includes((r + n) * 4 + s)) n++;
        const [from, to] = pile ? [pile.size, Math.min(pile.size, n)] : [3, n];
        if (pile && (turned ? r >= pile.low : r <= pile.low)) continue;
        for (let k = from; k <= to; k++) out.push({ cards: Array.from({ length: k }, (_, i) => (r + i) * 4 + s), size: k, low: r, run: true, suits: 1 << s, joker: false });
      }
    }
  }
  return out;
}

/** 0 for the weakest card, 1 for a 2, a little more for a joker; the other way round after a 革命. */
const worth = (c: number, turned: boolean) => (c >= 52 ? 1.2 : turned ? 1 - (c >> 2) / 12 : (c >> 2) / 12);

const has = (cards: readonly number[], rank: number) => cards.some((c) => rankOf(c) === rank);
const count = (cards: readonly number[], rank: number) => cards.filter((c) => rankOf(c) === rank).length;

/** Three real 3s at once. */
const isStorm = (p: Play, rules: Rules) => rules.has('storm') && !p.run && p.size === 3 && count(p.cards, R3) === 3;
/** Two real 9s at once. */
const isAmbulance = (p: Play, rules: Rules) => rules.has('ambulance') && !p.run && p.size === 2 && count(p.cards, R9) === 2;

/**
 * The numbers a 12ボンバー names, `k` of them. It knows its own hand and how many of each number everybody has seen go
 * (`gone`), never what the others hold: it goes for strong numbers that are probably out there, and for its own weak ones.
 */
export function bombs(hand: readonly number[], gone: readonly number[], k: number, turned: boolean, rules: Rules): number[] {
  const score = (r: number) => {
    const own = count(hand, r);
    if (own > 0 && own === hand.length) return 100;
    const strong = worth(r * 4, turned);
    const stuck = foul([r * 4], turned, rules) ? 0.8 : 0;
    return Math.max(0, 4 - own - gone[r]!) * (0.2 + strong) * 0.6 + own * (0.8 - 1.6 * strong + stuck);
  };
  return Array.from({ length: 13 }, (_, r) => r).toSorted((a, b) => score(b) - score(a)).slice(0, k);
}

/** May nobody go out with these? */
export function foul(cards: readonly number[], turned: boolean, rules: Rules): boolean {
  if (!rules.has('hansoku')) return false;
  return has(cards, JOKER) || has(cards, turned ? R3 : R2) || (rules.has('hachi') && has(cards, R8));
}

/** Weakest first, but a card that belongs to a pair is kept longer. */
function spare(hand: readonly number[], turned: boolean): number[] {
  const many = (c: number) => (c < 52 && hand.some((d) => d !== c && rankOf(d) === rankOf(c)) ? 0.15 : 0);
  return hand.toSorted((a, b) => worth(a, turned) + many(a) - worth(b, turned) - many(b));
}

/** Somebody who plays like most people: the weak ones first, the strong ones kept until they are needed. null = パス. */
function choose(hand: readonly number[], pile: Pile | null, bound: boolean, turned: boolean, back: boolean, near: number, rules: Rules, bold: boolean): Play | null {
  const can = plays(hand, pile, bound, turned !== back, rules);
  let best: Play | null = null;
  let least = Infinity;
  const kinds = new Set(hand.map(rankOf)).size;
  for (const p of can) {
    const left = hand.length - p.size;
    const turns = rules.has('kakumei') && !p.run && p.size >= 4;
    if (left === 0) {
      if (!foul(p.cards, turns ? !turned : turned, rules)) return p;
      if (pile) continue;
    }
    let cost = p.cards.reduce((s, c) => s + worth(c, turned), 0) / p.size;
    for (const c of p.cards) if (c < 52 && count(hand, rankOf(c)) > count(p.cards, rankOf(c))) cost += 0.25 / p.size;
    if (p.joker && p.low !== JOKER) cost += 0.4;
    if ((rules.has('hachi') && has(p.cards, R8)) || isAmbulance(p, rules)) cost -= 0.15;
    // 砂嵐 on a pile is kept until nothing cheaper will do
    if (pile && isStorm(p, rules)) cost += 0.6;
    if (left === 0) cost += 3;
    if (turns) {
      const rest = hand.filter((c) => !p.cards.includes(c));
      const [now, then] = [turned, !turned].map((t) => rest.reduce((s, c) => s + worth(c, t), 0));
      cost += then! > now! + 0.6 ? -0.6 : 1.5;
    }
    if (rules.has('hansoku') && left > 0) {
      // whoever is left with nothing but these cannot go out: away with them in time
      const rest = hand.filter((c) => !p.cards.includes(c));
      if (rest.every((c) => foul([c], turned, rules))) cost += 1.2;
      else if (kinds <= 5 && foul(p.cards, turned, rules)) cost -= 0.35;
    }
    if (!pile) {
      cost -= 0.12 * p.size;
      // two kinds left: the strong one first, then out with the other
      if (kinds === 2 && !p.run && count(hand, p.low) === p.size) {
        const rest = hand.filter((c) => !p.cards.includes(c));
        cost = foul(rest, turned, rules) ? 2 : -worth(p.cards[0]!, turned) - (rules.has('hachi') && p.low === R8 ? 1 : 0);
      }
    }
    if (cost < least) [least, best] = [cost, p];
  }
  if (!pile || !best || bold) return best;
  // a strong card is worth it when somebody is nearly out, or few are left
  const dare = 0.72 + (hand.length <= 5 ? 0.35 : 0) + (near <= 3 ? 0.35 : 0);
  return least <= dare ? best : null;
}

export interface Round {
  /** Who went out in which order, the first first. */
  order: number[];
  /** How often somebody laid cards down. */
  laid: number;
  turned: number;
  fouls: number;
  /** The 大富豪 fell. */
  fell: boolean;
}

/** One deal. `ranks` = the order of the last one (the first is the 大富豪), or null for the first. */
export function round(table: Table, ranks: readonly number[] | null, random: () => number): Round {
  const { players: n, rules } = table;
  const deck = Array.from({ length: 52 + table.jokers }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const hands: number[][] = Array.from({ length: n }, () => []);
  const first = Math.floor(random() * n);
  deck.forEach((c, i) => hands[(first + i) % n]!.push(c));
  const give = (from: number, to: number, cards: number[]) => {
    hands[from] = hands[from]!.filter((c) => !cards.includes(c));
    hands[to]!.push(...cards);
  };
  if (ranks && rules.has('koukan')) {
    const swap = (rich: number, poor: number, k: number) => {
      const up = hands[poor]!.toSorted((a, b) => worth(b, false) - worth(a, false)).slice(0, k);
      const down = spare(hands[rich]!, false).slice(0, k);
      give(poor, rich, up);
      give(rich, poor, down);
    };
    swap(ranks[0]!, ranks[n - 1]!, 2);
    if (n >= 4) swap(ranks[1]!, ranks[n - 2]!, 1);
  }

  const top: number[] = [];
  const bottom: number[] = [];
  const inside = Array<boolean>(n).fill(true);
  const passed = Array<boolean>(n).fill(false);
  let left = n;
  const seen: Round = { order: [], laid: 0, turned: 0, fouls: 0, fell: false };
  const leave = (p: number, where: number[]) => { inside[p] = false; left--; where.push(p); hands[p] = []; };
  /** 1, or n - 1 once a 9 has turned the table round. */
  let step = 1;
  const next = (p: number) => { do p = (p + step) % n; while (!inside[p]); return p; };
  /** How many of each number everybody has seen go. */
  const gone = Array<number>(14).fill(0);
  const show = (cards: readonly number[]) => { for (const c of cards) gone[rankOf(c)]!++; };
  /** Out with the last card: the place it is worth, and the fall of the 大富豪. */
  const out = (p: number, bad: boolean) => {
    if (bad) seen.fouls++;
    leave(p, bad ? bottom : top);
    const king = ranks?.[0];
    if (!bad && king !== undefined && rules.has('miyako') && top.length === 1 && p !== king && inside[king]) {
      seen.fell = true;
      leave(king, bottom);
    }
  };

  let turn = ranks ? ranks[n - 1]! : first;
  let [turned, back, bound] = [false, false, false];
  let pile: Pile | null = null;
  let owner = turn;
  const clear = () => { pile = null; back = false; bound = false; passed.fill(false); };
  while (left > 1) {
    const near = Math.min(...hands.filter((_, p) => inside[p] && p !== turn).map((h) => h.length));
    const play: Play | null = passed[turn] ? null : choose(hands[turn]!, pile, bound, turned, back, near, rules, table.bold === true);
    if (!play) passed[turn] = true;
    else {
      seen.laid++;
      const { cards } = play;
      hands[turn] = hands[turn]!.filter((c) => !cards.includes(c));
      show(cards);
      // before anything is handed on or skipped: an odd number of 9s turns the order round
      if (rules.has('reverse') && count(cards, R9) % 2 === 1) step = n - step;
      const old: Pile | null = pile;
      if (old && rules.has('shibari') && play.suits === old.suits && bits(play.suits) > 0) bound = true;
      if (rules.has('kakumei') && !play.run && play.size >= 4) { turned = !turned; seen.turned++; }
      if (rules.has('jback') && has(cards, RJ)) back = true;
      pile = play;
      owner = turn;
      const bad = foul(cards, turned, rules);
      const sevens = rules.has('seven') ? count(cards, R7) : 0;
      const tens = rules.has('ten') ? count(cards, R10) : 0;
      if (sevens && hands[turn]!.length) give(turn, next(turn), spare(hands[turn]!, turned).slice(0, sevens));
      if (tens && hands[turn]!.length) {
        const thrown = spare(hands[turn]!, turned).slice(0, tens);
        hands[turn] = hands[turn]!.filter((c) => !thrown.includes(c));
      }
      const queens = rules.has('bomber') ? count(cards, RQ) : 0;
      if (queens) {
        const named = bombs(hands[turn]!, gone, queens, turned, rules);
        for (let p = 0; p < n; p++) {
          if (!inside[p]) continue;
          show(hands[p]!.filter((c) => named.includes(rankOf(c))));
          hands[p] = hands[p]!.filter((c) => !named.includes(rankOf(c)));
        }
      }
      // whoever has nothing left is out: the one who laid the cards first, then in the order of turns
      const seats = [turn];
      while (seats.length < left) seats.push(next(seats.at(-1)!));
      for (const p of seats) if (inside[p] && hands[p]!.length === 0) out(p, p === turn && bad);
      if (left <= 1) break;
      if ((rules.has('hachi') && has(cards, R8)) || (old?.low === JOKER && old.size === 1) || isStorm(play, rules) || isAmbulance(play, rules)) {
        clear();
        if (inside[turn]) continue;
      } else if (rules.has('five')) {
        for (let k = count(cards, R5); k > 0; k--) turn = next(turn);
      }
    }
    // on to the next one who has not passed; back at the owner of the pile (or at an empty place of theirs) it is cleared
    if (pile && !inside.some((yes, p) => yes && !passed[p] && p !== owner)) {
      clear();
      turn = inside[owner] ? owner : next(owner);
    } else {
      turn = next(turn);
      while (passed[turn]) turn = next(turn);
      if (pile && turn === owner) clear();
    }
  }
  const last = inside.indexOf(true);
  seen.order = [...top, ...(last >= 0 ? [last] : []), ...bottom.toReversed()];
  return seen;
}

export interface Tally {
  games: number;
  /** The last one is not the last one again. */
  up: number;
  /** The last one is the first one next. */
  leap: number;
  /** The first one is the first one again. */
  keep: number;
  laid: number;
  turned: number;
  fouls: number;
  fell: number;
}

export const EMPTY: Tally = { games: 0, up: 0, leap: 0, keep: 0, laid: 0, turned: 0, fouls: 0, fell: 0 };

/** Plays `games` deals one after the other, as on an evening, on from the order `from`; every order goes into `log`. */
export function evening(table: Table, games: number, random: () => number, sum: Tally = EMPTY, from?: readonly number[], log?: number[][]): Tally {
  const t = { ...sum };
  let ranks: readonly number[] = from ?? round(table, null, random).order;
  for (let i = 0; i < games; i++) {
    const r = round(table, ranks, random);
    const [king, poor] = [ranks[0], ranks.at(-1)];
    t.games++;
    if (r.order.at(-1) !== poor) t.up++;
    if (r.order[0] === poor) t.leap++;
    if (r.order[0] === king) t.keep++;
    t.laid += r.laid;
    t.turned += r.turned > 0 ? 1 : 0;
    t.fouls += r.fouls;
    t.fell += r.fell ? 1 : 0;
    ranks = r.order;
    log?.push(r.order);
  }
  return t;
}
