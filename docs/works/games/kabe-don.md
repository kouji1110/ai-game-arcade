## 「壁ドンに、返事がきた」

- 「壁ドンに、返事がきた」 (`public/play/kabe-don/`, 第583回): talk with a neighbour by knocking on the wall, seven nights from 25 to 31 December, then a free night. `logic.js` = the language and what it does (pure; returns a list of acts), `draw.js` = the room in SVG, `game.js` = finger, notebook, the acts one after the other.
- **The language is numbers and nothing else**: the first group is a thing (1 sound, 2 radish, 3 cat, 4 mikan, 5 pot, 6 you), the last one is 「いる」 / 「いらない・いない」 / 「いる？」. The one idea of the game is that 「いる」 means both to need and to be there. No page, poster, picture or sent text may say so before the end; the meanings stand only behind 「わたしの訳と、本当の意味」.
- After an answer the neighbour says the whole sentence again in the right form. That is how it is taught; never explain it in words outside the hints.
- Any sentence works on any night, wrong ones too, and nobody can get stuck (`tests/kabe-don.test.ts` knocks at random until each night ends). A new night needs only a start, goals and hints in `NIGHTS`; a new thing gets number 7 and three outcomes.
- The neighbour is never seen but for a hand, has no name, and no line may praise the player or tell a moral.
- On the 29th and the 31st 「うん」 alone must not get anybody through (a tester called that no puzzle): the mikan has to be asked for in the new number, the radish handed over because 「いる」 was said and not asked, and the cat is not here.
- A pause over 0.56 s begins a new group, 1.5 s ends the sentence. A row of the notebook knocks itself, for whoever finds the rhythm hard; the keys 1 to 9 do too. What is knocked or pushed while the neighbour is busy waits for its turn.
- `#tonton=ton` with one to three figures and a letter to check: only numbers travel.
- Letters: `node scripts/game-letters.mjs kabe-don`, then `python3 scripts/game-letters-fill.py kabe-don/reggae`.
- `thumbnail.jpg` is the poster printed with 340px more on both sides (`printSheets` with `left` and `right`), not `poster-thumbs.mjs`, which cuts the sleeve off.
