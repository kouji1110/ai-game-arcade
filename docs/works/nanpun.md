## いま、何分ありますか (`/nanpun/`)

- The page is a clock (`src/lib/nanpun-dial.ts`): the lengths stand on its rim where the minute hand will be by then, and the plan is the slice after the hand, its works' pictures in it.
- Minutes and people in, a plan with clock times out (`src/lib/nanpun.ts`). What it can offer is `IDEAS` in `src/lib/nanpun-ideas.ts`: add every new work there, with how long it takes and a line (≤44 letters) for each kind of company it suits; the line says how to enjoy it with those people, never an answer or an ending. A page without a thumbnail needs a picture: `scripts/nanpun-thumbs.mjs`.
- A plan under way lives in `sessionStorage` and shows as a bar on the works' pages (`NanpunBar.astro`).
- 「変なのを1つだけ」 in the band on the home page (`NanpunLink.astro`) opens one of ten works in `src/lib/hen.ts`, in chance order, none twice in a visit. It stays ten: swap one out for a stranger one.
