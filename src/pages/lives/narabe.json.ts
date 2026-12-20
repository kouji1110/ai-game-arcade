import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { lifeHues, plainLine, publishedPeople } from '../../lib/lives';
import type { NarabePerson } from '../../lib/lives-narabe';

/** The first line of every written year, for 「あなたの年と並べる」 (fetched only when it is used). */
export const GET: APIRoute = async () => {
  const people = publishedPeople(await getCollection('people'));
  const hues = lifeHues(people);
  const names = new Map(people.map((p) => [p.id, p.data.short]));
  const data: NarabePerson[] = people
    .toSorted((a, b) => a.data.born - b.data.born || a.id.localeCompare(b.id))
    .map((p) => ({
      id: p.id,
      short: p.data.short,
      born: p.data.born,
      hue: hues.get(p.id) ?? 0,
      lines: Object.fromEntries(p.data.years.map((y) => [String(y.age), plainLine(y.events[0], (s) => names.get(s))])),
    }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
};
