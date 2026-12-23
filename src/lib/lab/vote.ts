export const FOODS = ['カレー', 'ラーメン', 'すし'] as const;
/** First, second and third choice, as places in FOODS. */
export type Ballot = readonly [number, number, number];
export const ORDERS: readonly Ballot[] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const rep = (n: number, b: Ballot): Ballot[] => Array.from({ length: n }, () => b);

export const PRESETS: { id: string; name: string; ballots: Ballot[] }[] = [
  { id: 'three', name: '3つとも勝つ', ballots: [...rep(4, [0, 2, 1]), ...rep(3, [1, 2, 0]), ...rep(2, [2, 1, 0])] },
  { id: 'ring', name: 'じゃんけんになる', ballots: [...rep(3, [0, 1, 2]), ...rep(3, [1, 2, 0]), ...rep(3, [2, 0, 1])] },
  { id: 'calm', name: 'もめない', ballots: [...rep(5, [2, 0, 1]), ...rep(2, [0, 2, 1]), ...rep(2, [1, 2, 0])] },
];
export interface Count {
  /** The winners: more than one is a tie. */
  win: number[];
  score: [number, number, number];
}
const best = (score: readonly number[]) => score.flatMap((s, i) => (s === Math.max(...score) ? [i] : []));
/** 1位の数だけ。 */
export function most(ballots: readonly Ballot[]): Count {
  const score: Count['score'] = [0, 0, 0];
  for (const b of ballots) score[b[0]]!++;
  return { win: best(score), score };
}
/** 1位2点、2位1点。 */
export function points(ballots: readonly Ballot[]): Count {
  const score: Count['score'] = [0, 0, 0];
  for (const b of ballots) {
    score[b[0]]! += 2;
    score[b[1]]! += 1;
  }
  return { win: best(score), score };
}
/** aが好きな人の数（bより）。 */
export const over = (ballots: readonly Ballot[], a: number, b: number) => ballots.filter((v) => v.indexOf(a) < v.indexOf(b)).length;
/** 半分より多ければ、それで決まり。なければ、いちばん少ないものを外して、残り2つで決選。同じ数のときは決まらない。 */
export function runoff(ballots: readonly Ballot[]): Count & { out: number | null } {
  const { score } = most(ballots);
  // More than half already: nobody has to be sent away.
  const top = score.findIndex((s) => s * 2 > ballots.length);
  if (top >= 0) return { win: [top], score, out: null };
  const low = score.flatMap((s, i) => (s === Math.min(...score) ? [i] : []));
  if (low.length > 1) return { win: [], score, out: null };
  const out = low[0]!;
  const [a, b] = [0, 1, 2].filter((i) => i !== out) as [number, number];
  const final: Count['score'] = [0, 0, 0];
  final[a] = over(ballots, a, b);
  final[b] = over(ballots, b, a);
  return { win: best(final), score: final, out };
}
/** 1対1を3回。どの相手にも勝つものがなければ、だれも勝たない。 */
export function duels(ballots: readonly Ballot[]): Count {
  const score: Count['score'] = [0, 0, 0];
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
    const [x, y] = [over(ballots, a, b), over(ballots, b, a)];
    if (x > y) score[a]!++;
    if (y > x) score[b]!++;
  }
  return { win: score.flatMap((s, i) => (s === 2 ? [i] : [])), score };
}
