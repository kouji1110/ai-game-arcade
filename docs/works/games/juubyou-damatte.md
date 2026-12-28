## 「10秒だけ、だまってて」

- 「10秒だけ、だまってて」 (`public/play/juubyou-damatte/`, 第544回): count ten seconds in your head and press; somebody talks beside you. `people.js` = who, what they say and when (seconds), `draw.js` = the faces, `logic.js` = the sums and the link, `game.js` the screen.
- **No clock and no sign of the time may be seen while somebody counts.** The reason under the result (`truth`) gives real numbers out of `words`; `tests/juubyou-damatte.test.ts` compares them. Change both together.
- Every person disturbs in a way of their own (numbers in talk, a count too fast, a tick too slow, a hand that is needed, a false signal). One more who only says numbers adds nothing. Everybody goes on until second 14.
- **Faces are only the nose and what is below; never eyes.** The whole window is the skin. The mouth is one line drawn three times (`lipLine`). The finger of the quiet round must stay an index finger before the lips with its fist on one side: the first drawing had a knuckle on both sides and was a rude sign.
- Times are whole hundredths, so that the sum is the sum of what was shown. The numbers in the link are places in `IDS`: add at the end only.
- A new word lets the one before go at once (a tester could read neither), except in 「10人いっぺんに」, where the heap is the joke. That one opens when all ten have been met. The cat goes by itself at 9.4 s: before, somebody who did not stroke it lost five seconds.
- Letters: only what is said aloud is in the poster's font (`loudOnes` in `game-letters.mjs`), then `python3 scripts/game-letters-fill.py juubyou-damatte/koe`.
- Whoever joins after the first ten goes into `LATER` (`logic.js`), never into `TEN`: the first two games are the ten, 「10人いっぺんに」 opens with them, and unmet newcomers come first from the third game on (第568回: a sneeze that does not come, a time signal that is exact six times and then loses the line).
