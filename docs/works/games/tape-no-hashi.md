## 「テープのはしが、見つからない」

- 「テープのはしが、見つからない」 (`public/play/tape-no-hashi/`, 第562回): turn a roll until its end passes the light, scratch it up sideways, pull straight down. `roll.js` = the tape (pure), `rolls.js` = who needs it and how it was left, `draw.js` = the roll and strip on a canvas, `scene.js` = the thing held by two hands, `game.js` = finger, clock, screens.
- **A roll is 40 columns and how much of each is used (`e`).** Everything comes out of that: steps, points, strands left behind. A strand left behind, pulled until it catches up with its neighbour, takes the neighbour along (`join`): the real way to mend a split tape, and the one insight of the game. Do not add a special rule for a roll; give it another `shape`.
- Roll 7 needs two strands one after the other. `tests/tape-no-hashi.test.ts` pulls all ten.
- Rolls 8 and 9 (`added: true`, offered alone to who had finished the eight): お年玉の袋 = two halves exactly one turn apart look like one line, so pull the half that is behind for a whole turn; しめ飾り = the longest thread is walled by deep trenches and leads nowhere, leave it (`goal` in `roll.js` does not light such a thread).
- The last roll is the first one, as the visitor left it. **Nothing may give that away before**, on no page and in no sent text.
- `#tsukatta-tape=` and 24 letters (ten groups of columns, folded or not, five scratches, how many hands, a check): never change their meaning, sent rolls would break. No words travel. What is sent never says where the end is or whether it was folded.
- Down and up turn, sideways scratches, down from a raised end pulls: told apart by the first 7px. The strip is held by the canvas, which is never rebuilt (石けんは止まれない lost its finger that way).
- Letters: buttons, names and headings only (`hashi.woff2`); after new ones `node scripts/game-letters.mjs tape-no-hashi`, then `python3 scripts/game-letters-fill.py tape-no-hashi/hashi`.
