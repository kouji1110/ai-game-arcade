/**
 * 勘で答える10問 (/lab/): what the visitor guessed for each experiment, and whether they have since watched
 * it run. Kept in their browser only. The first guess before the result counts, and only that one.
 */
import type { Experiment } from './list';

export { LAB_KEY } from '../storage-keys';

export interface Guess {
  /** Which choice was picked, or -1: the experiment was watched without a guess. */
  pick: number;
  /** The experiment has run and shown its result. */
  seen: boolean;
}
export type Guesses = Readonly<Record<string, Guess>>;

export function parseGuesses(raw: string | null): Guesses {
  try {
    const data: unknown = JSON.parse(raw ?? '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).flatMap(([slug, v]) => {
        const { pick, seen } = (v ?? {}) as Partial<Guess>;
        return /^[a-z0-9-]{1,40}$/.test(slug) && Number.isInteger(pick) && pick! >= -1 && pick! < 10 ? [[slug, { pick: pick!, seen: seen === true }]] : [];
      }),
    );
  } catch {
    return {};
  }
}
/** A guess can be changed until the result has been seen. */
export const guessed = (all: Guesses, slug: string, pick: number): Guesses => (all[slug]?.seen ? all : { ...all, [slug]: { pick, seen: false } });
export const watched = (all: Guesses, slug: string): Guesses => ({ ...all, [slug]: { pick: all[slug]?.pick ?? -1, seen: true } });

export type Mark = 'right' | 'wrong' | 'seen' | 'open';
export function markOf(e: Experiment, all: Guesses): Mark {
  const g = all[e.slug];
  if (!g?.seen || !e.ask) return 'open';
  return g.pick < 0 ? 'seen' : g.pick === e.ask.answer ? 'right' : 'wrong';
}
export function score(list: readonly Experiment[], all: Guesses) {
  const marks = list.map((e) => markOf(e, all));
  const count = (m: Mark) => marks.filter((x) => x === m).length;
  return { marks, right: count('right'), wrong: count('wrong'), open: count('open') };
}
/** A line to send. It tells how it went and nothing about the answers. */
export function shareLine(list: readonly Experiment[], all: Guesses): string | null {
  const { marks, right, wrong } = score(list, all);
  if (right + wrong === 0) return null;
  const row = marks.map((m) => ({ right: '○', wrong: '×', seen: '・', open: '・' })[m]).join('');
  return `勘で答える10問　${row}\n${right + wrong}問こたえて、当たったのは${right}問でした。`.replace('10問', `${list.length}問`);
}
