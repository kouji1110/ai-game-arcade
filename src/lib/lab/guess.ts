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

/**
 * カメの部長 has guessed too, before anybody came: one choice for each experiment, drawn by lot once (2026-12-26) and never changed, so he is right about as often as chance is. A new experiment gets his guess here.
 */
export const KAME: Readonly<Record<string, number>> = {
  'monty-hall': 2, life: 0, 'make-make': 0, tanjobi: 1, bus: 2, senkyo: 0, tomodachi: 1, michi: 0, hako: 3, ari: 2, detarame: 1, gacha: 2, koukan: 1, seki: 3,
  saikoro: 0, mikan: 2, kasa: 3, soba: 2, osaki: 1, kiru: 3, erebeta: 0, kensa: 2, kiroku: 3, hakushu: 2, ichimoji: 0, shikaru: 1, janken: 3, daikon: 1, yukidama: 2, harigane: 2,
  'kazoe-aruki': 1, amidakuji: 0, nengajo: 1, himo: 1, watasu: 2, omikuji: 2, gyakuten: 3,
  'nobiru-mochi': 0,
};
export const kameRight = (e: Experiment): boolean => !!e.ask && KAME[e.slug] === e.ask.answer;
/** His line under the choices: that he has one, and once the visitor has picked, which. */
export function kameSays(e: Experiment, all: Guesses): string {
  const his = e.ask?.choices[KAME[e.slug] ?? -1];
  if (!his) return '';
  const pick = all[e.slug]?.pick ?? -1;
  if (markOf(e, all) !== 'open') return kameRight(e) ? `カメの部長も「${his}」で、当たり。` : `カメの部長の予想は「${his}」。はずれ。`;
  if (pick < 0) return 'カメの部長は、もう選んでいます。あなたのあとで見せます。';
  return pick === KAME[e.slug] ? 'カメの部長も、同じ答えです。' : `カメの部長は「${his}」にしました。`;
}
/** How many he got of those the visitor has answered. */
export const kameScore = (list: readonly Experiment[], all: Guesses): number =>
  list.filter((e) => ['right', 'wrong'].includes(markOf(e, all)) && kameRight(e)).length;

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
