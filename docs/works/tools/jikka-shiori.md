## 実家のしおり (`/tools/jikka-shiori/`)

- Eight pages of 370 × 524 (A7), drawn once as plain marks (`src/lib/jikka-shiori-pages.ts`) for the screen (SVG), the picture and the A4 sheet (canvas, `src/scripts/jikka-shiori.ts`). `SHEET` says where each page stands on the sheet, so that with the one cut in the middle it folds into a book: nobody has folded one out of real paper yet.
- **People hold the links** (everything is in the `#`, no name ever reaches the server): `BRING`, `RULES`, `DUTIES` and `PLANS` travel as numbers and only grow at the end; `tests/jikka-shiori.test.ts` opens an old link. A new form gets a new first number.
- The booklet is read by children: the お年玉 of the grown-ups stays in 「おとなだけの控え」 and never goes into a link, a picture or the sheet.
- People are drawn from behind, so there are no faces. The rules are things a family really says: no advice, no slogans. 「何もしない係」 is never drawn by lot.
- The days are those of 28 December 2026 to 5 January 2027 (`DAYS`); after that make it a tool for any stay (or for お盆).
- After changing a word: `node scripts/jikka-shiori-fonts.mjs` (it also holds letters names are written with, fetched only when one is used).
- 「何をどれだけ買う？」 (`#kaimono`; `src/lib/jikka-shiori-kaimono.ts` meals and amounts, `src/scripts/jikka-shiori-kaimono.ts`): hidden from whoever opens a sent link, never part of the link. Its people follow the booklet until somebody presses ＋/−. Amounts are for guests, a rule of thumb out of recipes, no source is quoted for them: say 「目安」. A new thing to buy gets a `GOODS` line (aisle, unit, smallest piece); then `node scripts/jikka-shiori-fonts.mjs`.
