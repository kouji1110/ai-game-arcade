## 0時ちょうどに、サビ (`/tools/reiji/`)

- When to press play so that the chorus comes at the very turn of the year (`src/lib/reiji.ts` sums, link and words; `src/scripts/reiji.ts` the page; `reiji-draw.ts` the strips). Every strip is as long as every other, whatever it lasts, so each runs at its own speed and all meet the line at one moment: do not draw them to scale.
- The clock is the server's (`GET /api/time`, `server/routes/time.ts`, nothing kept): four questions, the quickest answer counts. Without it the device's own clock, and the page says so. The offset is never changed during a practice.
- No music is played and none may be added; names and lengths stay in the browser (`tool:reiji:rows`) or behind the `#` of the link.
- A practice has `READY` seconds before the first press and ends on a whole second. Too late for the press: 「いま、0:42の所」.
- Rice (`gohan`, 第534回) is only a length: the page never says how long a cooker takes, it asks.
- A new thing to match goes into `KINDS` with its own strip in `reiji-draw.ts`; `skips` means it can be opened in the middle. On 31 December the home page reminds whoever has used it (`reijiRow` in `rusu.ts`).
