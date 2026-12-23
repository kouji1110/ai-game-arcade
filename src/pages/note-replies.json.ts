import type { APIRoute } from 'astro';
import noteBook from '../data/notes.json';
import type { NoteBook } from '../lib/notes';

/** Which visitors' notes have been answered, by number: for 「おかえりなさい」 on the home page (src/lib/rusu.ts). */
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      Object.fromEntries(
        (noteBook as NoteBook).notes
          .filter((n) => n.from === 'visitor')
          .map((n) => [n.id.replace('visitor-', ''), { status: n.status, body: n.body }]),
      ),
    ),
    { headers: { 'Content-Type': 'application/json' } },
  );
