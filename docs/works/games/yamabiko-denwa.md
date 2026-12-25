## 「やまびこ電話」

- 「やまびこ電話」 (`public/play/yamabiko-denwa/`): `logic.js` is the valley (no screen, no lot): a letter shouted at time t to a mountain of distance d is heard at t + d, a mountain answers one voice at a time, and the word is heard only when no moment inside it is empty or taken twice. `solve` finds a way, `inOrder` says whether shouting the word in order at once would do: no word may allow that (`tests/yamabiko-denwa.test.ts`). List `yama` from far to near: the scene stands the nearest on the left, away from the grandmother's bubble.
- The grandmother's special answers (`miss`) must be hearable with that round's mountains; the test checks it, so change them together with the distances. Two rounds with the same mountains and the same places of 「゛」 are solved by the same moves (かぎはどこ and そばのびた were, for an hour): compare the solutions of neighbours before adding one.
- Letters already shouted leave their place empty: when the row closed up, a tester pressed the wrong letter in the round of eight.
- The end: she shouts 「おとしだま」 without knowing about far and near mountains, and it arrives as 「まだおとし」. No page tells it. Records hold ids.
