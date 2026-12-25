## 羊2027匹の年賀状 (`/tools/nenga/`)

- The first screen is a meadow: the flock walks in and becomes the big sheep, a press goes near, and there every sheep answers (`src/scripts/nenga-meadow.ts`; `nenga-draw.ts` paints the card that is saved). There are really 2027, and the odd one walks in looking like everybody else.
- A sent link holds choices and words only (`src/lib/nenga-code.ts`); the flock is seated again from name and turn. **People hold these links**: never change `makeFlock`, `bigSheep`, `seedFor` or the order of the lists; `tests/nenga-code.test.ts` opens an old one.
