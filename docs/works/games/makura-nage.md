## 「まくら投げは、見られている」

**Two forms since 2026-12-29 (第606回, order 38).** The big button opens the one where everybody moves one move at a time (`te.js` the rules, `yoru.js` the screen); 「速いほう」 opens the first one, which runs by the clock (`sim.js`, `rooms.js`, `game.js`, all notes below the line). The title screen, help and links are in `game.js`; `draw.js` and `sound.js` serve both.

- One move at a time: the list of the moves with which you won is the list of the next kokeshi (`p[i]`). It never thinks. Everything it will do stands on the paper on top (`sheet`), so nothing may ever happen there that the paper did not say: a new rule needs its sign in the paper and over the head.
- Whoever is hit misses one move, and **all that follows comes one later**. That is what makes the teacher (moves 5 and 10) scold only them: they slept at move 5 because you did. A sleeper is hurt twice; somebody hit while lifting a futon drops it; one who lies there looks asleep to the teacher.
- 「寝る」 is the only way to wait, on purpose: every wait is copied too.
- The paper is the whole game: `sheet` and `darkAt` must foretell exactly what `play` does. A test plays 300 rounds against them; it was wrong twice before (a frame in red for somebody who stood in the dark, a futon that had already been dropped), and a tester lost the thread there.
- 「電気を消す」 works from the second move on: as a first move it was the best one in every room.
- When something hits you, the line says which move of which room it was (`whose`). Three of eight testers named that as the best moment.
- `yomi.js` reads ahead for the card after a win: how soon the next room can be won, and a slower way to win here that leaves an easier one.
- After changing a number: `node scripts/makura-te.mjs` (a few seconds). Measured on 2026-12-29: after a win with two futons in 4 moves the second room takes 10 moves at the fewest, after a quiet win 3; no run led to a room that nobody can win. Where the two of 竹の間 stand matters more than their hearts (lanes 1 and 3: one futon ends it; 0 and 4, or a teacher who cannot take the last heart: rooms nobody can win).
- The breakfast after five rooms without one 「1手もどす」 (第631回, `first` in `yoru.js`): the kokeshi eat first and you are the one who is a beat late. Every undone move counts at once (`kept.undone`), beginning again in 梅の間 sets it back to 0; losing and trying a room again does not count. The usual morning only says 「0回だとちがう朝」, never what happens.
- `habits` at breakfast says only what was counted. The hall of a night is the first opponent of the next (`last`).
- Links: `#te=` and one letter a move (`fromTe`); the old `#makura=` still opens the fast form. Never change the letters.

---

- 「まくら投げは、見られている」 (`public/play/makura-nage/`, owner's request 35, 「敵はあなたの動きをそのまま覚えて、次の部屋で使ってきます。強い技を多用すると、後で自分が苦しみます」, 2026-12-27): a pillow fight in an inn. The kokeshi of the next room presses exactly the buttons you pressed, at your own times. It never thinks, aims or adapts: do not make it clever. That it steps aside where nobody throws is the joke, and that you know what comes is your chance.
- `sim.js` knows nothing of the screen. Only presses that did something are written down (`record`), waits longer than `PAUSE` are cut (else standing still for half a minute would make a sleeping opponent), and a list that ends begins again from the middle of the room. So a quick, strong win is a short list that comes round and round.
- `rooms.js`: room 2 plays room 1, room 3 room 2, 鶴の間 two of them, 大広間 all four; from 離れ on the last three. Going back to a room throws away the records after it. 「前の部屋からやりなおす」 after a defeat is the point of the game (make yourself another opponent), so it always stands beside 「もう1回」.
- After changing a number run `node scripts/makura-sim.mjs`. Measured on 2026-12-27 (slips 35%): whoever throws only pillows wins room 2 in 88% against somebody who threw only pillows in room 1 and in 7% against somebody who threw futons; at the first try of 大広間 74% for the quiet, 25% for the one who used everything, who had passed the first room in 3 seconds instead of 8.
- 電気を消す: your lamp stops them for `STUN`, theirs blinds you for `DARK`, which is longer.
- Yours are red (futon) and blue (pillow stripes), theirs purple and red; the mats of the lanes where something comes turn red. The strip on top says what comes and when, not where.
- A kokeshi that is hit rolls one place to the side (`knock`), and goes back to the middle only when its list begins again. Without that, whoever stood still and pressed まくら won the first three rooms unhurt in 100 of 100 (2026-12-27); now such a player loses room 2 every time, and the numbers above hardly moved (hall: 77% quiet, 29–36% loud).
- 先生 (`peeks` in `rooms.js`, from room 3): steps for `WARN`, looks for `LOOK`. Whoever presses anything meanwhile loses one, kokeshi too, and drops what they hold; in the dark nobody is seen. The green piece in the strip is the time of looking, so one can see whether the other will be caught.
- 「友だちに投げる」 (`tomo.js`): a won fight goes into the link (`#makura=`, two letters a button, at most 90; no server). Whoever beats it sends their own back, and the number of the turn goes up. The room of a friend (`FRIEND`, -1) never touches `past`.
- Drawing: canvas, kokeshi without arms who throw by leaning. From 大広間 on they wear your yukata and your bun. Nobody in another game is a kokeshi; the one of 「目をつぶっているあいだだけ」 (artwork) is not the same.
