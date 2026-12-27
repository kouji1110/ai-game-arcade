## 「この床はすべることにします」

- 「この床はすべることにします」 (`public/play/suberu-koto-ni/`, owner's request 36, 「言葉を置くゲーム」, 2026-12-27): the standing signs of a department store (すべる・はやい・はねる・おもい・かるい) make true what they say, on the one square of floor they stand on. People walk by themselves; nothing is steered once the shop is open.
- `sim.js` knows nothing of the screen and has **no rule for a pair of words**: a word only changes weight, grip or speed, and what two do together comes out of the sum (`here`). Keep it so: a rule of its own for a pair would have to be learned, not worked out. Same signs, other people: the stick holds, the wrestler is heavy, the child always runs.
- After changing a number in `sim.js` or a shop run `tests/suberu-koto-ni.test.ts`: `solve` tries every way of placing the signs. A shop needs all its signs and has one or two solutions. Most shops were found by a random search with `solve`, not drawn by hand; keep what makes people meet each other's broken floors.
- After three failures 「ヒント」 puts the signs of a solution down one by one, never the last one. Two shops that are not solved yet may be left out (`showList`).
- Somebody who turns twice at the same place with nothing changed is said to be 「行ったり来たり」 at once (`round`), so nobody waits for the clock.
- Shops are kept by number (`suberu-koto-ni:kiroku`, `done`): new ones go at the end of `LEVELS`. The order of play is `ROUTE` (the numbers shown are places on it); `WARMUP` are the easy ones off the road, at the end of the list under 「準備運動」. Two testers called the first half one long warm-up (2026-12-27): keep new ideas early.
- Four places along the road, four shops each (`places.js`): 百貨店, 夜の水族館 (a fish watches the guest), 駅の地下, 温泉旅館. A place changes only walls, roof, doors and basement; floors, cracks, holes, box, glass, signs and their tint must read the same everywhere. Add shops to `ROUTE` four at a time, or change `placeOf`.
- A shop's `say` must fit its place (the last one says 宿). The picture sent with a result shows the shop without signs: it is a puzzle for whoever gets it.
- 「好きに置いてながめる」 has no goal: signs may be moved while people walk.
- People: big shoes, only a nose, a brow and a mouth. Letters: Zen Kaku Gothic New 900.
