## 予告状を作る (`/tools/yokokujou/`)

- Letters are really cut out of one old page of となり町日報 (`src/lib/yokokujou/paper.ts`): the same place that is missing on the page is what lies on the letter, with bits of its neighbours. Never fake a cutting with a font in a box; only what the page does not have (or has no more of) comes from the flyers (`paintFlyer`), and the page says which.
- `cut.ts` decides (no drawing), `draw.ts` paints anew at every size. A letter of the page is used once; words that stand together in a line across become one strip of at most four.
- A new headline: no overlap, all inside, every hiragana still there (`tests/yokokujou.test.ts`), then `python3 scripts/yokokujou-fonts.py` (each face carries only its own headlines, 43 KB for all five). Do not quote the ten front pages of `/shinbun/`.
- 「あそびの予告状です　となり町」 at the foot of the picture stays: a letter of cut-out words must not pass for a threat. The samples steal only silly things (a pudding, one's sleep); never write one that could frighten.
- Pressing works by `click` alone, so a finger that draws over the letter moves the page.
