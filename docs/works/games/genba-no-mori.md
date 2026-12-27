## 「現場の森さん、とんで！」

- 「現場の森さん、とんで！」 (`public/play/genba-no-mori/`, owner's request 34, 「自分の操作を3秒後にやるゲーム」, 2026-12-27): from a television studio one calls 「とんで」「ふせて」「とまれ」 to a reporter who hears it over a satellite, 1 to 5 seconds later. The delay is the whole game: never let a word be taken back, never slow the reporter down to wait for one.
- `sim.js` knows nothing of the screen: `ask` puts a word on its way, `step` is a sixtieth of a second and gives back the answers, `later` is the shadow (the reporter as she will be when a word sent now arrives), `plan` a good player, who is needed for the fewest words and for `tests/genba-no-mori.test.ts`: every place can be passed a fifth of a second early or late.
- After a fall the words on their way still arrive and are answered out of the hole; only then the flowers and 「しばらくお待ちください」. That is the joke people laugh at: do not cut it short. The button for another try waits for it too.
- What makes it more than one fixed distance: the dog (faster), mud (slower), とまれ (the way ahead gets shorter), the crossing with its clock. The fastest walk times the delay must stay inside `AHEAD`, or a hole has to be jumped before it is on the screen.
- The shadow is shown in the first place of each delay (駅前, 川の土手, 小さな島) and offered elsewhere after two falls. 
- Places are kept by number (`genba-no-mori:kiroku`, `asks`): new ones go at the end of `SPOTS`.
- Drawing: canvas, flat colours, one ground and one sky a place; the reporter is a red raincoat with nothing of a face but a nose. Nobody else in another game is drawn so. Letters: RocknRoll One.
- 南極 (11th place, 4 seconds): penguins walk behind her and jump where she jumped (`hops`), one more after every hole; when she falls they stop at the edge and look in. They are only drawn, never in the way.
- やまびこ谷 (12th place): `echo` seconds after a word has arrived it arrives again (`hear`). Things 3.2 apart (walk × echo) are passed with one word, a 「とまれ」 undoes itself, and an echo can also land where it is not wanted. `plan` knows it: nine things, six words. `tip` is said at the start instead of the usual line.
