import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { jstYear, publishedPeople } from '../../../lib/lives';
import { buildParade } from '../../../lib/parade-data';

/** 「みんなの一生、早送り」 following someone else: who leads when, and the lines (fetched when they are chosen). */
export const getStaticPaths: GetStaticPaths = async () =>
  publishedPeople(await getCollection('people'))
    .filter((p) => p.data.years.length > 0)
    .map((p) => ({ params: { lead: p.id } }));

export const GET: APIRoute = async ({ params }) => {
  const { leads, lines } = buildParade(await getCollection('people'), await getCollection('chapters'), jstYear(new Date()), params.lead);
  return new Response(JSON.stringify({ leads, lines }), { headers: { 'Content-Type': 'application/json' } });
};
