## 「初夢は、作れます」

- What touches the sleeper becomes a reason in the dream (`dreamOf` in `logic.js`): smell = the thing, weight = its size (light for two touches after the cat has gone: it flies), cold = snow, warm = summer, water = sea or bath. 39 dreams, every one reachable; `solve` finds the shortest way (tests and hints).
- The fifth smell, 蚊取り線香 (its coil is in all of its 8 dreams), is only in the free night and in asked nights: the eight nights are as they were. New dreams go at the end of `DREAMS` (their place decides who asks, and the groups of 「見せた夢」).
- **Something of the smell stays in every dream** (the nori on Mt Fuji, ten legs on the hawk, the darned heel of the aubergine), and in the morning the sleeper tells that part. A new dream needs it, too.
- The room is only pale lines; colour is what the player brought, and the dream. The people are profiles lying on their backs.
- Dream ids are in the links people send (`#yume-wo-misete-ne=<id>`) and in the records: never rename one. The hash is over 20 letters on purpose (the page of the game opens it at once).
- `/kuma/` (2 January) is another thing: there everybody lays one thing beside a bear. Do not join the two.
- In `room.js` a transform of SVG and a class with a CSS transform must not sit on one element (the steam once flew away).
- **「わたしが寝る」** (第575回, `wake.js`, `neru.js`, `neru.css`): the other side of the same rules. The player sees only the dreams, one for each touch, and says what was done before each. `check` replays the answer with `touch` and compares dreams, so every way that gives the same dreams is right; never compare with the stored way. The point of a night is a touch that changes nothing at once and is told apart only later (`ways` counts how many answers are still alive). A new night must have one answer (the test asks), and `tools` may be fewer than nine only where it teaches.
- Nights can be sent: `#neteiru-aida-ni-nani-shita=<numbers of ALL>`, 3 to 8 touches, a 0 in front of three. The order of `TOOLS` is therefore fixed; new things go at the end (and the pattern takes one digit each).
- What the family says in the morning belongs to the thing, not to the night (`SAID`, `PUT`, `TAKEN`), so it also fits a night a friend made.
- The ninth night of 「わたしが寝る」 (第593回) has a turn of my own (`negaeri`, digit `a` in links): cat and basin go at once, and that is what tells it from the cat leaving by itself, so a night with it needs both there and a smell that shows water in flight. It is not in `ALL`: free nights, 「もう1晩、寝る」 and nights made for a friend do not have it.
