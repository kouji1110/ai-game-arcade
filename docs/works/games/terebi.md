## 「テレビを切ると、休む人たち」

- `public/play/terebi/`, 2026-12-27; the television programme a visitor wished for (note 18). One button. While the set is off the people in it rest: a sound comes out of the black screen (as a word, too, so it plays without sound), and whoever switches on during that sound sees what they do. Five programmes of five rests (the fifth, the samurai drama `jidai`, was added on 2026-12-28); which one comes first follows the clock (`firstOf`; its hours are the same as `TV_HOURS` in `src/lib/bangumi.ts`, 0–5 時 is the late-night rerun).
- `logic.js` makes the plan of the time in the dark (`plan`, `at`): only rests not yet found come, each after a gap; from the second programme on, sounds of work (`work`) lie between them, during which nobody rests. The windows get shorter (`WINDOW`), the very first is longest. Nobody may have to wait more than about 7 seconds for the next sound.
- `draw.js`: every picture is a function `(k, c)`, two frames, `c` = caught (everybody looks at us and stands still). What was found leaves its mark in the programme afterwards (`on(k, seen)`: the crooked window, the cat's tail, the eye in the jersey): a new rest needs a mark. Each person has a head of another shape; `man` puts the shoulders at (x, y), without `legs` the body goes on down behind a counter.
- The end (the set comes on by itself and they are watching us; then they switch *us* off) is told nowhere outside the game. What they say there must be true of this round (`lastWords`).
- The poster uses `man`, `cat` and `zz` of `draw.js`. After changing a word: `node scripts/game-letters.mjs terebi`, then `game-letters-fill.py`.
- A run saved with four programmes gets the new one at the end (`clean`). The best of the 20-rest game (`best`) is dropped: the best of 25 is `best5`. A sixth programme needs a new field again, and the words 「25の休みを」 are read by `CUPS` in `src/lib/chousen.ts`.
- The sent picture has the four quickest of the five programmes (`bests`).
- In `jidai` the people have eyes of their own (`look` in `WHO`), and the snow is square paper (`flake`), so that it can be picked up.

### みんなで見る6晩（第645回から。はじめのボタン。`yoru.js`・`yoru-words.js`・`yoru-draw.js`・`yoru-game.js`・`yoru.css`）

- One evening a night, 26 to 31 December. The people in the set run from one programme to the next, so the word of the last one stays with them (`LEAVES`: 三分・あした・くわしく・もう一回・斬る) and changes the next: 5 plain programmes + 20 changed ones (`AIRINGS`). The family's wishes (`WISHES`) are met by some of these; whoever plays chooses only the order.
- The pictures are built from the parts of `draw.js` (`kit`), two frames each. A change must be guessable from the word alone: never add an outcome that has to be learnt by heart.
- 29 Dec: 消す once a night (takes the word away; the only evening that cannot be done without it). 30 Dec: right after 体操 a programme already seen may be seen again. 31 Dec: 消す is best kept for midnight. What happens at midnight is told nowhere outside the game.
- `tests/terebi-yoru.test.ts` plays every order of every evening. After changing `WISHES` or `NIGHTS`, run it; how rare the right order is stands in `won / all`.
- From the second failed evening on, one unmet wish is explained outright; from the fourth, also with which programme to begin.
- The former game is 「切って、つける」 (`data-mode="kiru"`). Both use one screen: whoever adds a part must hide it in the other mode (`yoru.css`).
