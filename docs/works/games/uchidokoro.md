## 「打ちどころが悪い」

- 「打ちどころが悪い」 (`public/play/uchidokoro/`, 第541回): a notice in kana without a comma; the player sets one 「、」 between two letters and the town does what it now says. `signs.js` = the notices, `draw.js` = one picture for every reading, `game.js` the screen.
- A new notice needs **at least three readings that can be drawn**, each at a place of its own, one of them `right` (what its writer meant). Good ones are found by looking for a second word across the seam (「あおいかば｜ん」, 「わた｜しはいしゃ」, 「ぼくのう｜しろに」). Readings that need explaining are not good enough: 「飴入り、ません」 (a sweet called ません) was made and thrown out, the tester found it forced; 「蛾、逃げた」 without its が is the limit. `near` answers the places where one is tempted to press and nothing comes out.
- The record is kept by `id` and by the number of the reading: notices may change places, readings may not. The hippo comes third, because the first screen promises it.
- A card not found yet is the thing of the reading as a flat shadow (`ICONS`): look at it in one colour. A pair of geta was a car, an old telephone a bow tie, a tied sack a cat.
- People: every head has the shape of a 「、」. Ink and four colours, nothing else. The last notice takes three commas (`all`), and everything that came out of a misplaced one arrives.
- Letters: after new words `node scripts/game-letters.mjs uchidokoro`, then `python3 scripts/game-letters-fill.py uchidokoro/fude uchidokoro/fude-kanji`. Only the brush words are in the font; small words are in the device's own.
