/**
 * 消灯: every night from 22:00 the houses of 町の地図 are dark for half an hour, and only those shine that this
 * visitor has been in. Joined by the shortest lines they are a constellation, a larger one the more one has walked.
 * Pure sums; the drawing is in scripts/machi/shoto.ts. The first night is `FIRST_NIGHT`.
 */
import { jstParts } from './machi-time';

export const FIRST_NIGHT = '2026-12-24';
/** Minutes after midnight, Japan time, and how many minutes it lasts. */
export const SHOTO = { from: 22 * 60, len: 30 } as const;
const START = Date.parse(`${FIRST_NIGHT}T00:00:00+09:00`);

const minuteOf = (ms: number) => {
  const { hour, minute } = jstParts(ms);
  return hour * 60 + minute;
};
export const isOut = (ms: number): boolean => ms >= START && minuteOf(ms) >= SHOTO.from && minuteOf(ms) < SHOTO.from + SHOTO.len;
/** The hour before it, when the end of a page says that it comes. */
export const isSoon = (ms: number): boolean => ms >= START && minuteOf(ms) >= SHOTO.from - 60 && minuteOf(ms) < SHOTO.from;
/** Milliseconds until the lights next go out or come back. */
export function untilTurn(ms: number): number {
  const day = 86_400_000;
  const now = (ms + 9 * 3_600_000) % day;
  const turns = [SHOTO.from, SHOTO.from + SHOTO.len].map((m) => m * 60_000);
  return Math.min(...turns.map((t) => (t > now ? t - now : t - now + day)));
}

/** What passes over the dark town, three times a night: the same for everybody, by the clock. `soon` never tells what it is; after `gone` seconds nothing of it is left to see. */
export const EVENTS = {
  stars: { soon: '空を見ていてください', after: '流れ星がたくさん', gone: 77 },
  lanterns: { soon: 'だれか歩いてきます', after: 'ちょうちんの列でした', gone: 66 },
  beam: { soon: '海のほうから光が来ます', after: '沖の船のサーチライト', gone: 78 },
  swans: { soon: '空がさわがしくなります', after: '白鳥の引っこしでした', gone: 70 },
  signals: { soon: '暗い家の窓を見ていてください', after: '懐中電灯のないしょ話', gone: 75 },
  balloon: { soon: '下からなにか上がってきます', after: 'だれかの手をはなれた風船', gone: 78 },
  sled: { soon: '鈴の音が近づいています', after: 'いま、通りましたよね', gone: 54 },
  fireworks: { soon: '海でだれかが準備しています', after: '来年のぶんのためし打ち', gone: 72 },
} as const;
export type EventKind = keyof typeof EVENTS;
/** Minutes after 22:00 at which one begins, and how many seconds it lasts. */
export const EVENT_MINUTES = [6, 14, 22] as const;
export const EVENT_SECONDS = 80;
/** For so many seconds before it something can be seen coming. */
export const EVENT_BEFORE = 45;
const TURNING = ['stars', 'signals', 'lanterns', 'swans', 'beam', 'balloon'] as const;
const LAST: Readonly<Record<string, EventKind>> = { '12-24': 'sled', '12-31': 'fireworks' };
/** Tonight's three. Two of them are others than last night's. */
export function eventsOn(ms: number): readonly EventKind[] {
  const day = Math.floor((ms - START) / 86_400_000);
  const n = TURNING.length;
  const pick = [0, 1, 2].map((i) => TURNING[(((day * 2 + i) % n) + n) % n]!) as EventKind[];
  const last = LAST[new Date(ms + 9 * 3_600_000).toISOString().slice(5, 10)];
  if (last) pick[2] = last;
  return pick;
}
export interface Tonight { kind: EventKind; /** Seconds since it began; below 0 it has not come yet. */ since: number; time: string }
/** The one going on or coming next, and the one that has just been (until the next one is near). */
export function eventAt(ms: number): { now?: Tonight; next?: Tonight; past?: Tonight } {
  if (!isOut(ms)) return {};
  const into = ((ms + 9 * 3_600_000) % 86_400_000) / 1000 - SHOTO.from * 60;
  const all = eventsOn(ms).map((kind, i) => ({ kind, since: into - EVENT_MINUTES[i]! * 60, time: `22時${String(EVENT_MINUTES[i]).padStart(2, '0')}分` }));
  return {
    now: all.find((e) => e.since >= 0 && e.since < EVENT_SECONDS),
    next: all.find((e) => e.since < 0),
    past: all.findLast((e) => e.since >= EVENT_SECONDS),
  };
}

export type Star = readonly [number, number];
/** The shortest net of lines that joins all the stars: pairs of their numbers (Prim). Two lines of it never cross. */
export function joinStars(stars: readonly Star[]): [number, number][] {
  const lines: [number, number][] = [];
  const near = stars.map(() => ({ from: 0, d: Infinity }));
  const left = new Set(stars.keys());
  let at = 0;
  left.delete(0);
  while (left.size) {
    let next = -1;
    for (const i of left) {
      const d = Math.hypot(stars[i]![0] - stars[at]![0], stars[i]![1] - stars[at]![1]);
      if (d < near[i]!.d) near[i] = { from: at, d };
      if (next < 0 || near[i]!.d < near[next]!.d) next = i;
    }
    lines.push([near[next]!.from, next]);
    left.delete(next);
    at = next;
  }
  return lines;
}
/** The tall town laid on its side and fitted into a sheet, whole: the pass at the left, the sea at the right. */
export function fitStars(stars: readonly Star[], box: { x: number; y: number; w: number; h: number }): Star[] {
  if (!stars.length) return [];
  const side = (k: 0 | 1) => {
    const all = stars.map((s) => s[k]);
    const [lo, hi] = [Math.min(...all), Math.max(...all)];
    return (v: number) => (hi - lo < 1 ? 0.5 : (v - lo) / (hi - lo));
  };
  const [across, down] = [side(1), side(0)];
  return stars.map(([x, y]) => [box.x + across(y) * box.w, box.y + (1 - down(x)) * box.h] as const);
}
/** Named after the first work one opened. */
export const nameOf = (title: string) => `${title.replace(/[、。？！?!]/g, '')}座`;
