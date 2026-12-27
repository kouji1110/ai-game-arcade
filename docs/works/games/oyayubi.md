## 「親指で犯人が見えない」

- 「親指で犯人が見えない」 (`public/play/oyayubi/`, 2026-12-27): four mornings on a train; one reads the neighbour's detective story out of the corner of the eye. The word that matters always lies under the thumb. Whoever looks long makes the neighbour uneasy (0.5), and only then the book is gripped anew and the thumb moves; at 1 the eyes meet. **That one rule is the game**: looking away costs time, looking on shows the word.
- `books.js`: at most 14 letters a line, 8 lines a page, broken by hand. `a` / `b` = where the thumb lies before and after: `[line, first letter hidden]`; it hides everything down to the 14th, so the word has to stand at the foot of its line, and what is left above has to read as something else (「青なんて、持って…」). `tests/oyayubi.test.ts` checks lengths, that nothing is hidden both times, and that no hidden word is needed to read who the four suspects are.
- Every page must be fair: with all of it read, one answer only. Tuesday shows the last page first (only the name is covered), Wednesday turns from page 42 to 45 and back (the page numbers are the clue).
- Thursday's book is about the reader: the seconds are the true sum of all mornings, the line is the one being looked at, the countdown is kept. What it tells on page 4, and what the last button does, stand on no page outside the game.
- `logic.js` is pure. A page that has been read to the last letter turns by itself after 1.5 seconds; 「ゆっくり」 makes pages 1.7 times as long.
- After the answer the neighbour shows the last page through the window: the ending is always seen, right or wrong. What one goes back through (「読んだ順に」) shows only the letters that were really seen.
- `hon.woff2` must keep its tables for upright type (`vhea`, `vmtx`): never run `game-letters-fill.py` over it (it lost them, and the letters stood far apart). The digits are a second file, `suuji.woff2`.
- Faces are cut to eyes and brows, one flat colour a morning, ink lines; no two have the same eyes.
