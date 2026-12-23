/** The sums for /tools/kagu/, off the main thread so the page never freezes. */
import { advice, motion, plan, spare, type Advice, type Motion, type Plan, type State, type StepId } from '../lib/kagu';

export interface Ask {
  id: number;
  state: State;
}
export type Reply =
  | { id: number; kind: 'plan'; plan: Plan; motions: Motion[] }
  | { id: number; kind: 'more'; spare: Partial<Record<StepId, number>>; advice?: Advice };

let latest = 0;

addEventListener('message', (e: MessageEvent<Ask>) => {
  const { id, state } = e.data;
  latest = id;
  const { size, route, upright } = state;
  const found = plan(size, route, upright);
  const motions = found.steps.map((s) => motion(s.id, route, s.hold));
  postMessage({ id, kind: 'plan', plan: found, motions } satisfies Reply);
  // The slower sums wait, so that a newer question can jump the queue.
  setTimeout(() => {
    if (id !== latest) return;
    const room: Partial<Record<StepId, number>> = {};
    for (const s of found.steps) if (s.verdict !== 'no') room[s.id] = spare(s.id, route, s.hold);
    const tips = found.verdict === 'no' ? advice(size, route, upright) : undefined;
    postMessage({ id, kind: 'more', spare: room, advice: tips } satisfies Reply);
  }, 60);
});
