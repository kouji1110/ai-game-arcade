/**
 * 年賀状を1回だけ出し忘れると？ Two people who send a card only to somebody who sent one the year before. A card can be
 * forgotten; with the January rule, somebody who got one and sent none answers in January, and that counts.
 * The two are numbered: 0 is ねこの人 (left), 1 is 帽子の人 (right).
 */
import type { Rnd } from './rng';

export type Two = readonly [boolean, boolean];
export const NOBODY: Two = [false, false];
export const BOTH: Two = [true, true];

export interface Year {
  /** Which cards arrived on New Year's Day. */
  sent: Two;
  /** Who should have sent one and forgot. */
  forgot: Two;
  /** Who answered in January. */
  late: Two;
  /** Who sends next New Year, if nothing is forgotten then. */
  next: Two;
}

/** One New Year: `due` is who means to send, `slip` who forgets, `jan` who answers in January. */
export function year(due: Two, slip: Two, jan: Two = NOBODY): Year {
  const sent: Two = [due[0] && !slip[0], due[1] && !slip[1]];
  const forgot: Two = [due[0] && slip[0], due[1] && slip[1]];
  const late: Two = [jan[0] && !sent[0] && sent[1], jan[1] && !sent[1] && sent[0]];
  return { sent, forgot, late, next: [sent[1] || late[1], sent[0] || late[0]] };
}

/** `count` years from a time when both send. `slips` says whether `who` forgets in year `at` (counted from 0). */
export function run(count: number, slips: (at: number, who: 0 | 1) => boolean, jan: Two = NOBODY): Year[] {
  const out: Year[] = [];
  let due: Two = BOTH;
  for (let at = 0; at < count; at++) {
    const y = year(due, [slips(at, 0), slips(at, 1)], jan);
    out.push(y);
    due = y.next;
  }
  return out;
}

export type State = 'both' | 'turns' | 'none';
export const stateOf = ([a, b]: Two): State => (a && b ? 'both' : a || b ? 'turns' : 'none');

/** How many years after the one card `who` forgot until both send again, or null: never. */
export function mendsIn(who: 0 | 1, jan: Two): number | null {
  const years = run(20, (at, w) => at === 0 && w === who, jan);
  const i = years.findIndex((y, at) => at > 0 && y.sent[0] && y.sent[1]);
  return i < 0 ? null : i;
}

export const YEARS = 30;
export const PAIRS = 1000;
export type Shares = Record<State, number>;
/** The three rules that are compared. */
export const RULES: readonly { name: string; jan: Two }[] = [
  { name: '返さない', jan: NOBODY },
  { name: '1人だけ、1月に返す', jan: [true, false] },
  { name: '2人とも、1月に返す', jan: BOTH },
];

/** `n` pairs, each card forgotten with the chance `p`. The same cards are forgotten under every rule. */
export function pairs(rnd: Rnd, p: number, n = PAIRS, count = YEARS): Shares[] {
  const sums: Shares[] = RULES.map(() => ({ both: 0, turns: 0, none: 0 }));
  for (let i = 0; i < n; i++) {
    const slips = Array.from({ length: count * 2 }, () => rnd() < p);
    RULES.forEach((r, k) => sums[k]![stateOf(run(count, (at, who) => slips[at * 2 + who]!, r.jan).at(-1)!.next)]++);
  }
  return sums.map((s) => ({ both: s.both / n, turns: s.turns / n, none: s.none / n }));
}

/** The same shares worked out without luck: the chance of each pair of promises, year by year. */
export function exact(p: number, jan: Two = NOBODY, count = YEARS): Shares {
  const key = ([a, b]: Two) => (a ? 2 : 0) + (b ? 1 : 0);
  let now = [0, 0, 0, 1];
  for (let at = 0; at < count; at++) {
    const next = [0, 0, 0, 0];
    now.forEach((chance, k) => {
      for (const a of [false, true])
        for (const b of [false, true]) next[key(year([k > 1, k % 2 === 1], [a, b], jan).next)]! += chance * (a ? p : 1 - p) * (b ? p : 1 - p);
    });
    now = next;
  }
  return { none: now[0]!, turns: now[1]! + now[2]!, both: now[3]! };
}
