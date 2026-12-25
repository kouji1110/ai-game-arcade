## こどもの えにっき (`/kodomo/`)

- The page is a child's picture diary: `src/lib/enikki.ts` (days, book, squares), `src/scripts/enikki/` (sheet, eyes, player). Three games a day by the date; a round in `?kodomo=1` sends `kids` (kana only, true for that round, at most three columns of ten squares) and a 4:3 picture without words. The sentences are in each game's `diary.js`; `tests/enikki.test.ts` plays the rounds.
- No streaks, no totals, no reproach for an empty day; three pictures and it is enough for today. 部長 never moves while the child looks. Everything stays in this browser.
- A new kids' game needs a name in `KIDS_GUIDES`, an outline in `lines.ts`, `diary.js` and `public/kodomo/<slug>.jpg`; after a new word on the sheet `node scripts/enikki-font.mjs`. `/kodomo/?at=2026-12-25T09:00` opens another day with a separate diary.
