/** Writes the list of now.ts from the programme itself, for the build. */
import { jst } from './clock';
import type { NowList } from './now';
import { SLOTS_PER_HOUR, slotNumber, slotOf } from './schedule';
import { airing } from './serials';

export function nowList(sec: number, days = 4): NowList {
  const perDay = 24 * SLOTS_PER_HOUR;
  const from = Math.floor(slotNumber(sec) / perDay) * perDay;
  const slots = Array.from({ length: days * perDay }, (_, i) => slotOf(from + i));
  const titles = [...new Set(slots.map((s) => s.title))];
  const number = new Map(titles.map((t, i) => [t, i]));
  const story: Record<string, string> = {};
  for (let d = 0; d < days; d++) {
    const { ymd } = jst(slots[d * perDay]!.start);
    const on = airing(ymd);
    if (on) story[ymd] = `「${on.serial.title}」第${on.n}回`;
  }
  return { from, titles, at: slots.map((s) => number.get(s.title)!), sky: slots.filter((_, i) => i % (3 * SLOTS_PER_HOUR) === 0).map((s) => s.sky), story };
}
