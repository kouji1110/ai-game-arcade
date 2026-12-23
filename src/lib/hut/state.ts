/** The part of 運営の小屋 that runs in the browser: what the clock on the wall says, and whether the coat sits up. */
import { untilNext, upcomingShift } from '../promises';

const DAY = 86_400_000;
const JST = 9 * 3_600_000;

export interface Shift {
  /** `work`: the hour in which a run is probably at the desk. */
  state: 'rest' | 'work';
  /** 「あと53分」, or nothing while somebody is at work. */
  left: string;
  /** When the run in question starts, ms. */
  at: number;
}
/** The room at `now`, for a next run that was due at `due`. */
export function shiftAt(now: number, due: number): Shift {
  const at = upcomingShift(now, due);
  const line = untilNext(now, at);
  return line.startsWith('次の回まで') ? { state: 'rest', left: line.replace('次の回まで、', ''), at } : { state: 'work', left: '', at };
}

/** Degrees of the two hands, Japan time. */
export function hands(ms: number): { hour: number; minute: number } {
  const min = Math.floor((((ms + JST) % DAY) + DAY) % DAY / 60_000);
  return { hour: (min / 2) % 360, minute: (min % 60) * 6 };
}

/** How many days the site has been run, counting the first, on Japan's calendar. */
export const dayNumber = (ms: number, firstDate: string) => Math.floor((ms + JST) / DAY) - Math.floor(Date.parse(firstDate) / DAY) + 1;

/** Hours since 1970: the unit in which 部長 is somewhere else. */
export const hourOf = (ms: number) => Math.floor(ms / 3_600_000);
