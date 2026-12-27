## 大富豪のルール、どれでいく？ (`/tools/daifugo/`)

- Sixteen house rules are sixteen cards; face up = あり. The page opens on the rules most houses know (`COMMON`), and what one turns up becomes the paper 「きょうのルール」, the message and the link (`#r=<bits>.<players>.<jokers>`). Bits follow the order of `HOUSE_RULES`: **add new rules at the end only** (the pattern in `houseOf` takes four hex digits = sixteen rules: a seventeenth needs a fifth).
- Whoever opens a link and has a house of their own sees only where the two differ (「ちがう」; pressed, it says what each has). On a device without one the sent rules lie there as they are.
- The game itself is `src/lib/daifugo.ts`; `ask` in `daifugo-rules.ts` must say how it plays every point families quarrel about. Change one and look at the other.
- `EFFECT` is measured (`node scripts/ts.mjs scripts/daifugo-effect.mts`, 40 seconds): after any change to the engine run it again, and with `BOLD=1` (players who keep nothing back). `VERDICT` may say only what holds in both: カード交換 and 都落ち change much, 11バック takes the first place away a little, the rest next to nothing. The effect of 反則上がり on the 大富豪 does **not** hold (48% and 56% against 40% and 57%), so its line gives no number.
- Nothing is counted before the button is pressed; 10 deals at a time, 24 ms a frame.
