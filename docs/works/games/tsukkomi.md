## 「つっこみは1回だけ」

- 「つっこみは1回だけ」 (`public/play/tsukkomi/`, 第592回): one stands on a stage, the partner says one odd thing after the other, and the harisen in the red emergency box can be used once an act. `neta.js` = the words, `logic.js` pure, `draw.js` = the forty of the hall, the partner, the box (flat paper shapes, no outlines), `game.js` = the clock.
- **After the one press the act goes on to its end** (第598回): the box is empty, the partner says the odder things, the whole hall looks at the player. A press on the empty box whispers that line's word (`softly`), and only the tortoise laughs. Do not end an act at the press again: two testers named that as the reason it was not good.
- **A friend's link for an act already heard opens on the friend's stage** (第612回, `reply`): how many laughed, the line, the word, the ending, then one's own press beside it (`tsukkomi:last`). It is shown once a visit; going home leads to 「同じネタを聞く」. The word is shown here only, never in what is sent.
- **`ends`: where the press was decides how the act ends** ([from line, text], 3–5 an act, and `nobody`). The one after a miss must be as good as the one after the best place; a remark on the score (「もう少し待つと」) is not an ending. What is collected and what is sent are endings, not points.
- **The noses say when it begins, never where the best is** (`noses`): as many as would laugh, and from 27 (`FULL`) all forty. With the true number a tester got 40 without reading a line.
- **All forty laugh at one line only**; everywhere else it is 0.7 of the number written (`hit`). Before that 33–40 laughed wherever one pressed, and nothing felt missed.
- Eight acts, the best first. 「買い物」 and 「健康診断」 were taken out (4 points each, 第598回): a new act must beat the weakest of the eight.
- A press on the bubble hurries the talk only in an act already heard (`again`): with it in a new act three testers of four lost the very line the act is about.
- 「ほんとの話」 (第598回, in the place of 「きょうは、逆」, 4 points): everything said about animals is true. Check a new one before it goes in.
- `|` in a line stands before the word that makes it odd: a press before it still belongs to the line before (`beatAt`). Every line has its own word, answer and laughs; exactly one line of an act has 40, and it stands somewhere else in every act (ふつうの日: the 3rd and only odd one; おじいちゃん: a peak, a moving stretch, a higher peak).
- A word may not lean on an earlier one: nobody has heard it, there is only one an act. Each act has an ending for whoever never presses (`nobody`).
- `#pashin=108x`: act (a tenth needs a second figure), line (99 = never), a letter to check. What is sent says the line and the ending, never the words of the player.
- Reading speed: 78 ms a letter, 1.5 s and more after a line; 「ゆっくり話す」 is 1.6 times that.
- Letters: `node scripts/game-letters.mjs tsukkomi` (fontsource **@5**; version 6 has no figures in the Japanese part). Only titles and the words of the player are in the heavy face. After a new act also raise nothing by hand: `TOTAL` counts.
