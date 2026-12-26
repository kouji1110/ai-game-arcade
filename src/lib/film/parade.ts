/**
 * 「みんなの一生、早送り」: every life on one road. All of them walk at the pace of the years, are
 * born, grow up, get old, and stop where their life stops being written. Nothing to guess, only to
 * watch (owner's request 19). It is made from the lives themselves, so it grows whenever they do.
 *
 * This file is the plan: who is on the road when, which lines are shown, the music. Drawing is in
 * parade-draw.ts.
 */
import { clamp01, ease, lerp, type Note } from './engine';
import type { MarkKind } from './parade-marks';

export interface Walker {
  id: string;
  short: string;
  born: number;
  /** Last age written. */
  upTo: number;
  ended: boolean;
  hue: number;
}

export interface ParadeLine {
  year: number;
  id: string;
  age: number;
  text: string;
  /** Other people the line names who are on the road that year. */
  with: string[];
}

/** The one to follow, from this moment on the road. */
export interface Lead {
  id: string;
  from: number;
}

/** Something from someone's life that stands behind the road, at the year it comes up. */
export interface Mark {
  id: string;
  hue: number;
  age: number;
  /** Where it stands, in years; a little later than its year when two would overlap. */
  at: number;
  kind: MarkKind;
  label: string;
}

export interface Parade {
  from: number;
  to: number;
  walkers: Walker[];
  lines: ParadeLine[];
  marks: Mark[];
  /** Who to follow: the one chosen, and whoever goes on when that life stops. */
  leads: Lead[];
  /** The year it is now: after it, the road goes on into the night. */
  now: number;
}

/** Seconds for the title, for each year, and for each stop on the way back. */
export const INTRO = 3;
export const YEAR = 1.6;
const OUTRO = 6;
/** Years a line stays up at least, and how long the next one may be waited for. */
const HOLD = 3;
const REACH = 3;
const LINE_MAX = 46;
const LINE_MIN = 14;
/** Words that point back at a line the viewer has not seen. */
const POINTING = /それ|その|そこ|あの|同じ|翌/;

/** Where on the road someone appears and stops, in years. */
export const bornAt = (w: Walker) => w.born + 0.12;
export const stopAt = (w: Walker) => w.born + w.upTo + 0.9;

/** The start of a line, up to a full stop, short enough to read while walking. */
export function shortLine(text: string): string | undefined {
  let out = '';
  let depth = 0;
  let sentence = '';
  for (const ch of text) {
    sentence += ch;
    if (ch === '「') depth++;
    if (ch === '」') depth--;
    if (ch === '。' && depth <= 0) {
      if ([...(out + sentence)].length > LINE_MAX) break;
      out += sentence;
      sentence = '';
    }
  }
  return [...out].length >= LINE_MIN ? out : undefined;
}

/** Whether a short line can be understood without the ones before it. */
export const standsAlone = (short: string) => !POINTING.test(short.split('。')[0].replace(/「[^」]*」?/g, ''));

/** Who to follow all the way: when a life stops, the walker with the most road left takes over. */
export function planLeads(walkers: readonly Walker[], chosen: string): Lead[] {
  const leads: Lead[] = [];
  let who = walkers.find((w) => w.id === chosen);
  let from = who ? bornAt(who) : 0;
  while (who) {
    leads.push({ id: who.id, from });
    const end = stopAt(who);
    from = end;
    who = walkers.filter((w) => bornAt(w) < end && stopAt(w) > end + 2).toSorted((a, b) => stopAt(b) - stopAt(a) || a.id.localeCompare(b.id))[0];
  }
  return leads;
}

/**
 * The age under somebody's feet. While the line under the picture is about them and tells of an earlier year, only the
 * name stands there: two different ages for one person were on the screen at once.
 */
export const walkingTag = (short: string, id: string, age: number, line?: Pick<ParadeLine, 'id' | 'age'>) =>
  line && line.id === id && line.age !== Math.floor(age) ? short : `${short} ${Math.floor(age)}歳`;

export const leadAt = (leads: readonly Lead[], time: number) => leads.findLast((l) => l.from <= time)?.id;

export interface LineSource {
  walker: Walker;
  years: readonly { age: number; events: readonly { text: string; mentions: readonly string[] }[]; scene: boolean }[];
}

/**
 * One line every few years: meetings between two lives first, then births and the years that have a
 * longer scene. The one to follow gets about every other line, so that there is someone to remember.
 */
export function pickLines(sources: readonly LineSource[], from: number, to: number, leads: readonly Lead[] = []): ParadeLine[] {
  const byId = new Map(sources.map((s) => [s.walker.id, s.walker]));
  const alive = (id: string, year: number) => {
    const w = byId.get(id);
    return !!w && year >= w.born && year <= w.born + w.upTo;
  };
  const all = sources.flatMap(({ walker, years }) =>
    years.flatMap(({ age, events, scene }) =>
      events.flatMap(({ text, mentions }, i) => {
        const short = shortLine(text);
        if (!short) return [];
        const year = walker.born + age;
        const others = mentions.filter((m) => m !== walker.id && alive(m, year));
        const last = walker.ended && age === walker.upTo;
        if (!last && !standsAlone(short)) return [];
        // A life's last line goes up when it ends; otherwise lines with something said or going on.
        const end = last && i === events.length - 1 ? 20 : 0;
        const plain = /^(\d+月、)?(小学校|中学|高校|幼稚園|学校)に/.test(short) ? 2 : 0;
        const score = others.length * 6 + (age === 0 && i === 0 ? 5 : 0) + end + (scene ? 1.5 : 0) + (/「/.test(short) ? 1.5 : 0) + [...short].length / 20 - plain - i * 0.3;
        return [{ year, id: walker.id, age, text: short, with: others, score }];
      }),
    ),
  );
  const meetings = [...new Set(all.filter((c) => c.with.length > 0).map((c) => c.year))];
  /** A line just before a meeting would still be up when the meeting comes. */
  const covers = (year: number) => meetings.some((y) => y >= year && y < year + HOLD);
  const out: ParadeLine[] = [];
  const shown = new Map<string, number>();
  for (let year = from; year <= to; ) {
    const value = (c: (typeof all)[number]) => {
      const base = c.score - (c.year - year) * 1.5 - (out.at(-1)?.id === c.id && c.with.length === 0 ? 5 : 0) - (c.with.length === 0 && covers(c.year) ? 5 : 0);
      if (c.id === leadAt(leads, c.year + 0.5)) return base + 4;
      return base - (c.with.length > 0 ? 0 : (shown.get(c.id) ?? 0) * 0.8 + (out.at(-2)?.id === c.id ? 2 : 0));
    };
    const best = all.filter((c) => c.year >= year && c.year < year + REACH).toSorted((a, b) => value(b) - value(a) || a.year - b.year)[0];
    if (!best) {
      year += REACH;
      continue;
    }
    out.push({ year: best.year, id: best.id, age: best.age, text: best.text, with: best.with });
    shown.set(best.id, (shown.get(best.id) ?? 0) + 1);
    year = best.year + HOLD;
  }
  return out;
}

/** Everyone in the order the camera meets them on the way back: the furthest first. */
export const stopsBack = (p: Parade) => p.walkers.toSorted((a, b) => stopAt(b) - stopAt(a) || a.id.localeCompare(b.id));
const backStep = (p: Parade) => Math.min(1.3, 18 / Math.max(1, p.walkers.length));

export const walkEnd = (p: Parade) => INTRO + (p.to - p.from + 1) * YEAR;
export const backEnd = (p: Parade) => walkEnd(p) + 1 + p.walkers.length * backStep(p);
export const paradeLength = (p: Parade) => backEnd(p) + OUTRO;

export interface Moment {
  phase: 'title' | 'walk' | 'back' | 'end';
  /** Where the camera is on the road, in years. */
  at: number;
  /** How far time itself has gone (it stays at the end while the camera goes back). */
  time: number;
  line?: ParadeLine;
  /** Seconds the line has been up, and how long it stays. */
  lineAge: number;
  lineFor: number;
}

export function momentAt(p: Parade, t: number): Moment {
  const time = p.from + Math.min(p.to - p.from + 1, Math.max(0, t - INTRO) / YEAR);
  const none = { lineAge: 0, lineFor: 0 };
  if (t < walkEnd(p)) {
    const i = p.lines.findLastIndex((l) => l.year <= time);
    const line = t < INTRO ? undefined : p.lines[i];
    if (!line) return { phase: t < INTRO ? 'title' : 'walk', at: time, time, ...none };
    const until = Math.min(line.year + HOLD + 0.2, p.lines[i + 1]?.year ?? p.to + 1);
    if (time >= until) return { phase: 'walk', at: time, time, ...none };
    return { phase: 'walk', at: time, time, line, lineAge: (time - line.year) * YEAR, lineFor: (until - line.year) * YEAR };
  }
  const stops = stopsBack(p).map(stopAt);
  const step = backStep(p);
  const k = (t - walkEnd(p) - 1) / step;
  const i = Math.floor(k);
  const a = i <= 0 ? p.to + 1 : stops[Math.min(i, stops.length) - 1];
  const b = stops[Math.min(Math.max(0, i), stops.length - 1)];
  // Dash to the next person, then look at them for the rest of the step.
  const at = k <= 0 ? p.to + 1 : lerp(a, b, ease(clamp01((k - i) / 0.6)));
  return { phase: t < backEnd(p) ? 'back' : 'end', at: t < backEnd(p) ? at : stops[stops.length - 1], time, ...none };
}

/** Film time of the start of a year (for links into the film). */
export const timeOfYear = (p: Parade, year: number) => INTRO + (year - p.from) * YEAR;

// Five notes that never clash, moved a little every eight years.
const SCALE = [0, 2, 4, 7, 9];
const ROOTS = [0, -3, 5, 2, -5, 0, 4, -1];
const hz = (semi: number) => 220 * 2 ** (semi / 12);

/**
 * The music is the people: everyone on the road plays one note a year at their own moment, so it
 * starts almost alone, fills up as they are born, and thins out as they stop.
 */
export function paradeNotes(p: Parade): Note[] {
  const notes: Note[] = [];
  const beat = YEAR / 8;
  const crowd = Math.max(8, p.walkers.length);
  p.walkers.forEach((w, i) => {
    const slot = (i * 3) % 8;
    for (let age = 0; age <= w.upTo; age++) {
      const year = w.born + age;
      const root = ROOTS[Math.floor((year - p.from) / 8) % ROOTS.length];
      const octave = age < 12 ? 24 : age < 60 ? 12 : 0;
      const step = SCALE[(i * 2 + (age % 4 === 3 ? 1 : 0)) % 5];
      notes.push({ at: timeOfYear(p, year) + slot * beat, kind: 'pluck', hz: hz(root + step + octave), len: 0.9, gain: age === 0 ? 0.2 : Math.min(0.13, 1.1 / crowd) });
    }
    if (w.ended) notes.push({ at: timeOfYear(p, stopAt(w)), kind: 'hum', hz: hz(-12), len: 3, gain: 0.12 });
  });
  for (let year = p.from; year <= p.to; year += 2) {
    const root = ROOTS[Math.floor((year - p.from) / 8) % ROOTS.length];
    notes.push({ at: timeOfYear(p, year), kind: 'hum', hz: hz(root - 12), len: YEAR * 1.8, gain: 0.05 });
  }
  stopsBack(p).forEach((_, i) => {
    notes.push({ at: walkEnd(p) + 1 + (i + 0.55) * backStep(p), kind: 'pluck', hz: hz(24 + SCALE[4 - (i % 5)] - 12 * Math.floor((i % 15) / 5)), len: 1.2, gain: 0.14 });
  });
  for (const semi of [-12, 0, 7, 16]) notes.push({ at: backEnd(p) + 0.4, kind: 'pluck', hz: hz(semi), len: 4, gain: 0.12 });
  return notes.toSorted((a, b) => a.at - b.at);
}
