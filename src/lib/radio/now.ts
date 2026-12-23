/**
 * What is on the air, without the programme: the titles of the days to come, written down when the site is built
 * (src/pages/radio-now.json.ts, about 2KB). The home page only wants to say what is on; the words of every talk are
 * twenty times as much. Nothing here may import schedule.ts.
 */
import { JST, jst, type Sky } from './clock';

const SLOT = 120;
const SKY = 3 * 3600;
export interface NowList {
  /** Number of the first slot in `at`. */
  from: number;
  titles: string[];
  /** For each slot the number of its title. */
  at: number[];
  /** One for every three hours, from the first slot on (which begins a day). */
  sky: Sky[];
  /** つづきの電話: title and episode, by day. */
  story: Record<string, string>;
}
export interface OnAir {
  title: string;
  start: number;
  sky: Sky;
  story?: string;
}
/** Undefined when the list was written too long ago. */
export function onAir(list: NowList, sec: number): OnAir | undefined {
  const i = Math.floor((sec + JST) / SLOT) - list.from;
  const title = list.titles[list.at[i]!];
  if (title === undefined) return undefined;
  return { title, start: (list.from + i) * SLOT - JST, sky: list.sky[Math.floor((i * SLOT) / SKY)]!, story: list.story[jst(sec).ymd] };
}
