## 「無罪のほうが、はずかしい」

- Round one phone (3–8 people): `cases.js` the trials, `logic.js` the rule, `game.js` the screens. Every proof has to fit both the guilty and the innocent story, and the shadow must not tell which it was.
- **はなれた人と裁判** (第560回, `hanareta.js`; the link in `hanareta-code.js`): the accused sees the case and writes an excuse, somebody far away looks at the proofs and judges, the verdict comes back as a link. **The link carries numbers only** (which case, guilty or not, the verdict); the excuse travels in the visitor's own message and never through this site. Do not put words into the link: anybody could make our page say anything.
- `#hanareta-saiban=` and the six letters never change, or trials already sent break; new cases (20 since 第562回) go **at the end** of `CASES` (a test holds the order). `#hanareta-saiban=hikoku` makes whoever opens it the accused.
- The message that carries the verdict does not say it: the accused has to open it.
- After new words in headings or buttons: add their kanji in `scripts/lib/game-letters.mjs`, then `node scripts/game-letters.mjs muzai-no-houga` and `python3 scripts/game-letters-fill.py muzai-no-houga` (the file must stay under 42KB).
- **The judge's face at each proof travels home** (第593回): the far judge answers 「あやしい」 or 「合っている」 to every proof; two more letters behind the six of a verdict carry the three answers (`eyes`), and the accused sees the tortoise nod or tilt its head before the verdict (`looked` puts faces and verdict into one line). Verdicts with six letters only still open, straight to the verdict.
