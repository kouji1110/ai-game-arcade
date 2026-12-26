import { jstDay } from './dates';
/**
 * 年が変わる瞬間に跳ぶ: on 31 December the road at the top of the home page (HomeRoad.astro) has a clock in its sky and one
 * button. Whoever is in the air when the clock turns was not on the earth at that moment. Any full minute will do for
 * practice; at 0:00 the whole town jumps too.
 */
/** How long a jump lasts, and how long the legs are stuck in the snow after it (so that pressing all the time does not do). */
export const AIR = 900;
export const STUCK = 2100;
const MINUTE = 60_000;
export const TURN = Date.parse('2027-01-01T00:00:00+09:00');
/** The town leaves the ground a little before the year turns, and nobody has to press for it. */
export const TOWN = { from: TURN - 450, long: 1300 } as const;
/** How long the sky goes on saying 2027 for somebody who watched it turn. */
export const AFTER = 40_000;

/** 0 on the ground, 1 at the top. */
export const height = (at: number, from: number, long: number = AIR): number => {
  const u = (at - from) / long;
  return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u);
};
/** Is the sky a clock at this moment? All of the 31st, and until the sky has said the new year. */
export const isEve = (now: number): boolean => now < TURN + AFTER && jstDay(new Date(now - AFTER)) === '2026-12-31';
/** People of the town come out to the road ten minutes before the year turns, and go in when the sky stops saying 2027. */
export const peopleOut = (now: number): boolean => now >= TURN - 10 * MINUTE && now < TURN + AFTER;

export interface Jump {
  /** The full minute (or the year) the jump went over, if it did. */
  over: number | null;
  /** Tenths of a second: from leaving the ground to that moment, and from it to the landing. Without one: how far off it was. */
  before: number;
  after: number;
}
const tenth = (ms: number) => Math.round(ms / 100) / 10;
export function judge(from: number): Jump {
  const next = Math.ceil(from / MINUTE) * MINUTE;
  const before = tenth(next - from);
  if (next > from && next < from + AIR) return { over: next, before, after: Math.round((AIR / 1000 - before) * 10) / 10 };
  const [early, late] = [next - from - AIR, from - (next - MINUTE)];
  return { over: null, before: early <= late ? Math.max(0.1, tenth(early)) : 0, after: early <= late ? 0 : Math.max(0.1, tenth(late)) };
}
const clock = (ms: number, sec = false) => {
  const s = new Date(ms + 9 * 3600_000).toISOString();
  return `${Number(s.slice(11, 13))}:${s.slice(14, sec ? 19 : 16)}`;
};
/** What is said after the landing. */
export function verdict({ over, before, after }: Jump): string {
  if (over === TURN) return '2027年になった瞬間、あなたは地球にいませんでした。';
  if (over !== null) return `${clock(over)}になった瞬間、あなたは地球にいませんでした。`;
  return before ? `着地してから、${before}秒後に0秒が来ました。早すぎです。` : `0秒は、${after}秒前にすぎました。おそすぎです。`;
}
/** The two lines in the sky. */
export function skyWords(now: number): { small: string; big: string } {
  const left = TURN - now;
  if (left <= 0) return { small: 'あけましておめでとう', big: '2027年' };
  if (left <= 10_000) return { small: '2026年はあと', big: String(Math.ceil(left / 1000)) };
  return { small: left > 3600_000 ? '大みそかのいま' : `2026年はあと${Math.ceil(left / MINUTE)}分`, big: clock(now, true) };
}

/** Kept in the browser: the jump over the year, for the week after it. */
export const KEPT_KEY = 'tool:aruku-nenga:tobu';
export function parseKept(raw: string | null): Jump | null {
  try {
    const x = JSON.parse(raw ?? 'null') as Partial<Jump> | null;
    return x?.over === TURN && [x.before, x.after].every((v) => typeof v === 'number' && v >= 0 && v <= AIR / 1000) ? (x as Jump) : null;
  } catch {
    return null;
  }
}
