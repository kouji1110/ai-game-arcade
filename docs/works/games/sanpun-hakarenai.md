## 「3分が、はかれない」

- 「3分が、はかれない」 (`public/play/sanpun-hakarenai/`, 第547回): hourglasses turned over to measure a time that none of them has. `logic.js` = the sums and `solve` (hint, tests and the endless orders use it), `levels.js` = the thirteen orders and `extra`, `draw.js`, `game.js`.
- **Time stands still until 「待つ」, which runs to the next glass that empties**: no other moment can be known in a kitchen without a clock. Never add a wait of a chosen length.
- One deed for a glass: turn it over. Laying one down to stop it was worked out for all pairs: with single glasses it never makes anything possible or faster. What changes the thinking: two glasses in one frame (`[[4, 7]]`), two or three dishes that must be ready together, a dish already on the fire (`hot`), a glass without its label (`quiz`).
- The total time is shown only afterwards, in the chart of the result card. 「残り何分？」 writes the minutes left on the glasses; it is not offered in the quiz, where it would be the answer; there the glasses are fogged and show only whether any sand is left (a tester read six minutes off the height of the sand).
- There is no glass of 3 minutes anywhere before the end: it is the last joke.
- **People are drawn by light from below**: dark hair and clothes, a dim face, and only chin, cheekbones, the tip of the nose bright. Without the dim oval the first drawing looked like masks.
- `best` in an order is what `solve` finds; the place in `LEVELS` is the number of the record, so add at the end only (the final countdown would then move: put new ones into `extra` instead).
- Letters: headings, buttons, names of dishes (`kitchenLoud` in `game-letters.mjs`).
- 「もう1品」 after a 「もう1品」 is, one time in three, two dishes that come out together (`extra(seed, solve, true)`); the first one after entering the mode is always one dish. Never two of the same minutes, never one with waits under 3 (both boiled at one turn).
