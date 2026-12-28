// 本当の元日の1枚: on the real 1 January (to the 3rd, for those who come late) one picture, one shutter a year,
// kept for good. Nothing here draws or touches the browser.
import { LION, NAME, YEAR, comment, dayOf, nosy, pose, rng, widest } from './logic.js';

/** The first real New Year's Day this can be done on. */
export const REAL_FIRST = 2027;
export const REAL_LAST_DAY = 3;

/**
 * What today is, by the visitor's own clock (`now`: a Date) and the pictures already kept.
 * open: this year's picture can be taken. taken: it is January 1-3 and it has been. wait: any other day.
 * `year`: the year of the next picture (for open, this year); `days`: days until its 1 January.
 */
export function realTurn(now, kept = {}) {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  const season = m === 1 && d <= REAL_LAST_DAY && y >= REAL_FIRST;
  if (season && !kept[y]) return { state: 'open', year: y, day: d, days: 0 };
  let next = Math.max(y + 1, REAL_FIRST);
  while (kept[next]) next++;
  return { state: season ? 'taken' : 'wait', year: next, day: d, days: Math.round((Date.UTC(next, 0, 1) - Date.UTC(y, m - 1, d)) / 864e5) };
}

/** What the browser had kept, without what cannot be a picture. Nothing is ever thrown away from storage itself. */
export function records(stored) {
  const all = stored && typeof stored === 'object' ? stored : {};
  return Object.fromEntries(Object.entries(all).filter(([k, v]) => /^\d{4}$/.test(k) && v?.snap?.poses && Array.isArray(v.who)));
}

/** The pages of the album: from the first picture (or the coming one), with two empty years after the last. */
export function bookPages(kept, turn) {
  const taken = Object.keys(kept).map(Number);
  const from = Math.min(turn.year, ...taken), to = Math.max(turn.year, ...taken.map((y) => y + 2));
  const all = Array.from({ length: Math.min(200, to - from + 1) }, (_, k) => from + k);
  return all.length < 3 ? [from, from + 1, from + 2] : all;
}

/* ---------- その朝 ---------- */

const I = YEAR.length - 1;
/** The family as it stands in the last of the ten years. わたし stays behind the camera. */
export const FAMILY = ['jii', 'chichi', 'haha', 'ani', 'baa', 'imo', 'inu', 'mio', 'aka', 'oji'];
const BITTEN = ['chichi', 'jii', 'haha', 'ani', 'oji'];

/** A lion dancer comes twice, each time for another head. */
export function makeReal(seed) {
  for (let k = 0; ; k++) {
    const s = seed * 131 + k * 7919;
    const y = dayOf(s, I, { who: FAMILY, events: [] });
    const r = rng(s + 5);
    const one = Math.floor(r() * BITTEN.length);
    const two = (one + 1 + Math.floor(r() * (BITTEN.length - 1))) % BITTEN.length;
    y.events = [one, two].map((n, turn) => ({ kind: 'shishi', on: BITTEN[n], at: 3.6 + turn * 7.6 + r() * 2.4 }));
    if (k > 200 || widest(y) >= 0.25) return y;
  }
}

/** Everything needed to draw the moment again, as it was: not worked out again, so later changes cannot alter it. */
export function keep(y, t, calls) {
  const last = calls.filter((c) => c <= t).at(-1);
  return {
    poses: Object.fromEntries(y.def.who.map((w) => [w, { ...pose(y, w, t, calls) }])),
    dog: nosy(y, t, calls) ? t - last - 2.1 - y.slow : null,
    events: y.events.map((e) => ({ kind: e.kind, on: e.on, s: t - e.at })),
  };
}

export function realComment(result, snap, auto) {
  const bitten = result.find((r) => r.why === '獅子');
  if (bitten) return `${NAME[bitten.who]}は獅子にかまれている。今年は病気をしないらしい。`;
  if (snap.events.some((e) => e.kind === 'shishi' && e.s > 0 && e.s < LION) && result.every((r) => r.ok)) return 'ぜんいんいい顔。獅子まで写っている。';
  return comment(result, {}, auto);
}

/** How many people (the dog is not counted) had their eyes shut. */
export const shutEyes = (rec) => rec.who.filter((w) => w !== 'inu' && rec.snap.poses[w].lid < 0.08 && !rec.snap.poses[w].gone && !rec.snap.poses[w].behind).length;

/** '27 1 2: the day it was really taken. */
export const realStamp = (rec) => `'${String(rec.at[0]).slice(2)} ${rec.at[1]} ${rec.at[2]}`;

