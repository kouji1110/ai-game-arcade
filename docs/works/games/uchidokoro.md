## 「打ちどころが悪い」

- 「打ちどころが悪い」 (`public/play/uchidokoro/`, 第541回): a notice in kana without a comma; the player sets one 「、」 between two letters and the town does what it now says. `signs.js` = the notices, `draw.js` = one picture for every reading, `game.js` the screen.
- A new notice needs **at least three readings that can be drawn**, each at a place of its own, one of them `right` (what its writer meant). Good ones are found by looking for a second word across the seam (「あおいかば｜ん」, 「わた｜しはいしゃ」, 「ぼくのう｜しろに」). Readings that need explaining are not good enough: 「飴入り、ません」 (a sweet called ません) was made and thrown out, the tester found it forced; 「蛾、逃げた」 without its が is the limit. `near` answers the places where one is tempted to press and nothing comes out.
- The record is kept by `id` and by the number of the reading: notices may change places, readings may not. The hippo comes third, because the first screen promises it.
- A card not found yet is the thing of the reading as a flat shadow (`ICONS`): look at it in one colour. A pair of geta was a car, an old telephone a bow tie, a tied sack a cat.
- People: every head has the shape of a 「、」. Ink and four colours, nothing else. The last notice takes three commas (`all`), and everything that came out of a misplaced one arrives.
- Letters: after new words `node scripts/game-letters.mjs uchidokoro`, then `python3 scripts/game-letters-fill.py uchidokoro/fude uchidokoro/fude-kanji`. Only the brush words are in the font; small words are in the device's own.

### The streets (第607回, `toori.js` = rules and words, `tooridraw.js` = pictures)

- Two or three notices stand along a street, and すなおさん does what each one says, in order, carrying along whatever happened at the one before. The player sets the commas first and lets him walk. Four testers in a row called this a different and better game than finding readings (9 against 6 and 7): that is why the first street is stop 2 of 22 and the five come among the first notices (`AFTER` in `game.js`). Do not put notices in front of them again.
- `run(keys, say)` is the whole street: every combination, also with unread notices (null), has to end in one of `ends`, every end has its picture in `PLACE`, and few combinations win (tested). A street is good when **the obvious reading never helps**, one notice changes what the next one means, and an end that fails is as funny as the one that wins. The line of an end says why it failed: that is the only clue most people read.
- The wish carries the hint (「何年でも待ちます」, 「バケツは、燃えました」). It stays on the screen all the time.
- A comma has to be possible in kana: 「偽、千円」 out of 「にせんえん」 was written and thrown out (one せ short). Every reading that can really be read needs a way of its own: a tester set 「水には、居るな」 and was told it could not be read.
- A comma where nothing can be read is not "no comma": the line says 「この点では」.
- Walking again begins at the first notice that was changed. 「歩かせる」/「打ちなおす」 always stands at the right end, 「次へ」 left of it: when they changed places, a thumb went to the next street by mistake.
- The street's kanji are a third cut, `fude-toori.woff2`, fetched when the first street opens; those only the streets from `mukae` on need are a fourth, `fude-michi.woff2` (one file may not pass 42KB).
- **There and back** (`back: true`, 第633回): the notices are read again on the way home, with the same comma. `run` calls `say` for the way there, for the far house, then for the way home in reverse (`pathOf`). The player's home is drawn at `HOME`, left of the first notice. With two notices, two testers solved it in 1 and 3 walks by luck (手ごたえ 3 and 5); the third one is good on the way there and spoils everything on the way home (a borrowed chair has to be given back). A notice of such a street needs that turn.
- Whatever he carries must not vanish from the picture without a word, and a thing the line makes much of (the little fish) has to matter at the end: both testers asked where the rice cake had gone.
- The last hint may name the place; the one before it may not, and must say something the failed walks have not said already.
