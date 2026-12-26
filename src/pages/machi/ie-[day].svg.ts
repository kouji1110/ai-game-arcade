import type { APIRoute } from 'astro';
import devlogSource from '../../../docs/devlog.md?raw';
import { parseDevlog } from '../../lib/devlog';
import { historyOf } from '../../lib/machi-history';
import { dayPicture, streetOf, type StreetDay } from '../../lib/machi-street';
import { machiWorks } from '../../lib/machi-works';

/** The houses that went up on one day, for the street under 町ができるまで. */
export async function getStaticPaths() {
  const runs = historyOf(parseDevlog(devlogSource), await machiWorks(import.meta.env.BASE_URL));
  return streetOf(runs).map((day) => ({ params: { day: day.date }, props: day }));
}
export const GET: APIRoute<StreetDay> = ({ props }) => new Response(dayPicture(props.refs), { headers: { 'Content-Type': 'image/svg+xml' } });
