## ことばでさがす (`/sagasu/`)

- The page opens on one word, another each day, and lines of eight works that meet in it (`src/lib/sagasu-rows.ts`); what a visitor types stands in the same column.
- One word through every work, life and radio talk (`src/lib/sagasu.ts`, texts from `src/lib/sagasu-works.ts` → `/sagasu.json` at build). New games, stories, lives and talks are in it by themselves; a new *kind* of content needs a few lines in `sagasu-works.ts`. Never put an answer or a sealed text there: a story gives only its first 70%, a mystery only its introduction.
- What is typed is tried in this order: the words as they are, a title that is nearly the same (`nearTitles`, 「もしかして」), then the words taken apart without their particles (`piecesOf`: 「お茶のうすいやつ」 → 「お茶」と「うすい」). The answer stands right under the box, with the picture of the work (`p`). On a phone nothing stands above the box, so that it does not move while one types.
