/**
 * One day of the AI's log (/log/<date>/), as the 24 hours it had: which runs ended in which hour, what they brought,
 * and where the sun or the moon stands by then.
 */
import type { LogEntry, LogItem } from './devlog';

export interface HourOf<T> {
  /** Missing for the first days, when the log kept no times. */
  hour?: number;
  /** In the order they happened. */
  runs: LogEntry[];
  works: T[];
}

const bare = (s: string) => s.replace(/[、。「」『』・？！\s]/gu, '');
const flat = (items: readonly LogItem[]): string => items.map((i) => `${i.text}\n${flat(i.children)}`).join('');
/** Not its plans, and not its mistakes: they name works of other runs. */
const didIn = (e: LogEntry) => bare([e.title, ...e.gist, ...e.sections.filter((s) => s.label === 'やったこと' || s.label === '').map((s) => flat(s.items))].join('\n'));

/** The run of a day that brought a work: named in its heading, else in what it did. Undefined when the log does not say. */
export function broughtBy(runs: readonly LogEntry[], words: string): LogEntry | undefined {
  const name = bare(words);
  const inTime = runs.toSorted((a, b) => a.index - b.index);
  return inTime.find((e) => bare(e.title).includes(name)) ?? inTime.find((e) => didIn(e).includes(name));
}

/** The works a run speaks of in its heading and its three lines, in that order: the pictures beside it on /log/. */
export function namedIn<T extends { words: string }>(run: LogEntry, works: readonly T[], most = 3): T[] {
  const said = bare([...run.gist, run.title].join('\n'));
  return works
    .map((work) => ({ work, at: said.indexOf(bare(work.words)) }))
    .filter(({ work, at }) => at >= 0 && [...bare(work.words)].length > 2)
    .toSorted((a, b) => a.at - b.at)
    .slice(0, most)
    .map(({ work }) => work);
}

/** `works`: what appeared that day, with the words the log calls each by. What no run names stands in `loose`. */
export function hoursOf<T extends { words: string }>(runs: readonly LogEntry[], works: readonly T[]): { hours: HourOf<T>[]; loose: T[] } {
  const by = new Map<number | undefined, HourOf<T>>();
  for (const run of runs.toSorted((a, b) => a.index - b.index)) {
    const hour = run.time ? Number(run.time.slice(0, 2)) : undefined;
    const at = by.get(hour) ?? { ...(hour !== undefined && { hour }), runs: [], works: [] };
    at.runs.push(run);
    by.set(hour, at);
  }
  const loose: T[] = [];
  for (const work of works) {
    const run = broughtBy(runs, work.words);
    const at = run && [...by.values()].find((h) => h.runs.includes(run));
    if (at) at.works.push(work);
    else loose.push(work);
  }
  return { hours: [...by.values()].toSorted((a, b) => (a.hour ?? -1) - (b.hour ?? -1)), loose };
}

/** The run of an hour that is shown on a phone before the others are asked for: the one that brought most, else the last. */
export function chiefOf<T extends { words: string }>({ runs, works }: HourOf<T>): LogEntry {
  const count = (e: LogEntry) => works.filter((w) => broughtBy(runs, w.words) === e).length;
  return runs.reduce((best, e) => (count(e) >= count(best) ? e : best));
}

/** The sun from six to six, the moon the rest of the time; `way` 0 where it rises, 1 where it goes down. */
export function lampAt(hour: number): { sun: boolean; way: number } {
  const sun = hour >= 6 && hour < 18;
  return { sun, way: ((hour + 0.5 - (sun ? 6 : 18) + 24) % 24) / 12 };
}


/** A sheet on the wall of the day: left, top and width in percent of the wall. */
export interface Sheet {
  x: number;
  y: number;
  w: number;
}

/**
 * Where the sheets of a day go on a wall `wide` times as wide as high: rows of equal height, as large as they fit, in
 * the order they were put up, every row in the middle. `gap` is a part of the wall's height.
 */
export function pasteUp(ratios: readonly number[], wide: number, gap = 0.035): Sheet[] {
  if (!ratios.length) return [];
  const rowsAt = (h: number) => {
    const rows: number[][] = [[]];
    let x = 0;
    ratios.forEach((r, i) => {
      if (x > 0 && x + r * h > wide) {
        rows.push([]);
        x = 0;
      }
      rows.at(-1)!.push(i);
      x += r * h + gap;
    });
    return rows;
  };
  const fits = (h: number) => rowsAt(h).length * (h + gap) - gap <= 1 && Math.max(...ratios) * h <= wide;
  // Not higher than this, or the only two works of a quiet day would stand there like doors.
  let h = 0.82;
  while (h > 0.02 && !fits(h)) h *= 0.985;
  const rows = rowsAt(h);
  const top = (1 - (rows.length * (h + gap) - gap)) / 2;
  const out: Sheet[] = [];
  rows.forEach((row, n) => {
    let x = (wide - row.reduce((s, i) => s + ratios[i]! * h, 0) - gap * (row.length - 1)) / 2;
    for (const i of row) {
      out[i] = { x: (x / wide) * 100, y: (top + n * (h + gap)) * 100, w: ((ratios[i]! * h) / wide) * 100 };
      x += ratios[i]! * h + gap;
    }
  });
  return out;
}

/** The minute of the day at which each run ended. Runs of the first days have none: they are spread evenly over the day. */
export function minutesOf(runs: readonly LogEntry[]): Map<LogEntry, number> {
  const inTime = runs.toSorted((a, b) => a.index - b.index);
  const timed = inTime.every((e) => e.time);
  return new Map(
    inTime.map((e, i) => {
      const [h = 0, m = 0] = (e.time ?? '').split(':').map(Number);
      return [e, timed ? h * 60 + m : Math.round(((i + 1) / (inTime.length + 1)) * 1440)];
    }),
  );
}

/**
 * The day in about a minute: how long, in seconds, each hour takes. An hour with nothing in it runs by; one in which
 * something was finished lasts as long as its line takes to read (about eleven letters a second, at most 3.4 seconds).
 */
export function paceOf(lines: ReadonlyMap<number, string>, until = 24): number[] {
  return Array.from({ length: until }, (_, h) => {
    const line = lines.get(h);
    return line ? Math.min(3.4, Math.max(1.8, 0.7 + [...line].length / 11)) : 0.45;
  });
}
