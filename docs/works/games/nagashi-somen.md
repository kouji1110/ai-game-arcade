## 「流しそうめん」

- **ピンクの1本** (第481回, `pinkPuzzle` / `pinkPath` in `logic.js`): one pink strand among the white ones. All to one side takes it along, 半分ずつ sends it to the right (a single strand has only the left to go to). A puzzle is kept only when the counts alone have at least two answers and some of them give the pink to another bowl: without that the pink says nothing. So pipes cross and meet from level 1. Measured over 9,000 puzzles: one answer with the pink in all but one, worst 58 ms in node. From level 9 the recipe is that of level 8.
- `dailyPuzzle` and `endlessPuzzle` must give what they gave: `tests/nagashi-somen-logic.test.ts` holds hashes.
