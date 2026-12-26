import { chaptersOf, lifeEntries, lifeHues, mentionsIn, plainLine, publishedPeople, writtenUpTo, type ChapterLike, type PersonLike } from './lives';
import { paradeLength, pickLines, planLeads, type LineSource, type Parade, type Walker } from './film/parade';
import { planMarks } from './film/parade-marks';

type Person = PersonLike & { data: { publishedAt: Date } };

/** 「みんなの一生、早送り」 from the lives as they are written now, following `lead` (the first one born if not given). */
export function buildParade(all: readonly Person[], chapters: readonly ChapterLike[], now: number, lead?: string): Parade {
  const people = publishedPeople(all).filter((p) => p.data.years.length > 0);
  const hues = lifeHues(people);
  const names = new Map(people.map((p) => [p.id, p.data.short]));
  const sources: LineSource[] = people.map((p) => {
    const walker: Walker = {
      id: p.id,
      short: p.data.short,
      born: p.data.born,
      upTo: writtenUpTo(lifeEntries(p, chapters)),
      ended: p.data.ended,
      hue: hues.get(p.id) ?? 0,
    };
    const scenes = new Set(chaptersOf(chapters, p.id).map((c) => c.data.age));
    const years = p.data.years.map((y) => ({
      age: y.age,
      scene: scenes.has(y.age),
      events: y.events.map((line) => ({ text: plainLine(line, (s) => names.get(s)), mentions: mentionsIn(line) })),
    }));
    return { walker, years };
  });
  const walkers = sources.map((s) => s.walker);
  const from = Math.min(...walkers.map((w) => w.born));
  const to = Math.max(...walkers.map((w) => w.born + w.upTo));
  const leads = planLeads(walkers, lead ?? walkers.toSorted((a, b) => a.born - b.born || a.id.localeCompare(b.id))[0]?.id);
  return { from, to, now, walkers, leads, marks: planMarks(walkers), lines: pickLines(sources, from, to, leads) };
}

/** How long 「みんなの一生、早送り」 runs today, in seconds: every page that says its length asks here. */
export const paradeSeconds = (all: readonly Person[], chapters: readonly ChapterLike[], now: number) => paradeLength(buildParade(all, chapters, now));
