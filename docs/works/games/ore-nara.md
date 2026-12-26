## 「俺ならこうする」

- 「俺ならこうする」 (`public/play/ore-nara/`, the owner's request 31): one watches a day of the organisers as a guest, says 「俺ならこうする！」, is handed their armband and has to run the same day with the same helpers and the very same guests. `logic.js` is all of it: every guest comes at an hour drawn once (`crowd`), queues, loses patience and leaves; a plan never changes whose dice fell how, so the comparison with the organisers is fair (the test holds it).
- Every plan (`stages.js`, `does`) carries what is good in it **and** what goes wrong, both in numbers; the card says only the good half until it has been tried, afterwards `back`. A plan without a price does not go in. The plan everybody shouts first (more tills, a wider entrance, a time limit) must lose.
- After changing a number: `node scripts/ore-nara-sim.mjs` (left alone / with somebody who sends helpers). Wanted: at least one choice that wins, never more than about half of them; in the last place the armbands for the complainers belong to the best.
- The organisers are never the fools: their memo at the end is a real reason (a hot pot, a platform). Keep that, it is the point.
- Pressing a post sends the helper with the least to do (`spare`), who is gone for 2.5 seconds: moving people about for nothing makes it worse.
- People have no faces; how they feel is folded arms, a scribble, a hop. A new edition (soccer manager, mahjong professional) is a game of the same frame (watch, claim, do it, compare on the same dice), not five more places here.
