## この返事、冷たく見えない？ (`/tools/tsumetaku-mienai/`)

- The first screen is the person who reads it (`src/scripts/kado-people.ts`: five people, four faces each, by `overall`), and the face changes while one types. The judging is `src/lib/kado*.ts` and knows nothing of the picture.
- Pressing a wording rewrites that place (`src/lib/kado-swap.ts`): only sentences that can be sent as they stand, no blanks to fill in, and only when they really weigh less. After changing a rule or a wording read what comes out for the whole corpus aloud; the test cannot hear bad Japanese.
