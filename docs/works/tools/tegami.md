## 本音をたてにかくす手紙 (`/tools/tegami/`)

- The first screen is the letter on a red desk with a dark card over it: the slot in the card (`.tg-film`, cut by `clip-path` from the same `--s`, `--col`, `--count` as the letters) leaves only the hidden word. The card is laid on a moment after the letter, and for the one who gets it only once the word is found.
- The letters are only lines from `src/lib/kakushi-bank.ts`, put in an order that makes the hidden word stand in one column (`src/lib/kakushi.ts`). A sent link holds line numbers, so **append lines at the end only**; never edit, move or delete one (`tests/kakushi.test.ts` opens old links). At most 511 lines a voice.
