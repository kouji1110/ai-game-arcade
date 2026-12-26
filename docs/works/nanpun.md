## いま、何分ありますか (`/nanpun/`)

- The page is a clock (`src/lib/nanpun-dial.ts`): the lengths stand on its rim where the minute hand will be by then, and the plan is the slice after the hand, its works' pictures in it.
- The whole page stands in the sky of the hour (`skyAt` of `gyakusan-sky.ts`, `--sky` / `--sky-ink` on `main`; 第454回), the clock is always white. Below it the works lie from edge to edge, each as wide as it takes minutes (`--min`); on a phone they are bands, as tall as they take. Write colours there only from the two variables: at noon the ink is black, at night white. No white page with a column of small pictures there again.
- Minutes and people in, a plan with clock times out (`src/lib/nanpun.ts`). What it can offer is `IDEAS` in `src/lib/nanpun-ideas.ts`: add every new work there, with how long it takes and a line (≤44 letters) for each kind of company it suits; the line says how to enjoy it with those people, never an answer or an ending. A page without a thumbnail needs a picture: `scripts/nanpun-thumbs.mjs`.
- A plan under way lives in `sessionStorage` and shows as a bar on the works' pages (`NanpunBar.astro`).
- 「変なのを1つだけ」 in the band on the home page (`NanpunLink.astro`) opens one of ten works in `src/lib/hen.ts`, in chance order, none twice in a visit. It stays ten: swap one out for a stranger one.
- An hour is at most seven works, nine for 「みんなで」 (`hourMost`, 第460回), long ones asked first (`longFirst`). There are few long ones for a whole company: with seven, one game was in nine plans of ten. After adding long works for `minna`, try seven there.
