## きょうの福袋 (until 第663回 「3つ詰めて、友だちに福袋」) (`/tools/fukubukuro/`)

- A bag is a link and nothing else: `toHash` in `src/lib/fukubukuro/bag.ts` writes three addresses, a word to each, two names, the paper and the useless thing after the `#`; no server hears of it. **People hold these links**: never change what a place in the list means, `DUDS` and `PAPERS` grow only at the end. A work that is gone shows as 「もう店にないもの」.
- The shop slips in one useless thing, and neither the page nor the text one sends says which. It goes on in the bag that comes back (`passOn`), remembers its last six hands and is kept better and better (`careOf`: 1, 2, 4 and 6 times). A new one needs its drawing in `THINGS` (`art.ts`, 300×260, standing on y=230), at the same place.
- `called` puts さん behind a name: a tester wrote 「田中さん」 and got 「田中さんさんへ」.
- The shelf is `/tools/fukubukuro.json`, made from the works of 「ことばでさがす」 that have a picture; 「おすすめ」 follows `BESTS`. Every tile says its kind: a tester took a story for a puzzle.
- How far a bag was unpacked is kept as `tool:fukubukuro:<letters of the link>`. Two bags on the page need two ids (`bagArt`'s last argument), or the hidden one hides the pattern of the other.
- **The page opens on a bag for the visitor, not on a form** (第663回, after a visitor's 「凝りすぎ」 on another page): the bag of the day, one press to the first thing. Before, nobody saw anything before about eight presses. Its three come from the ten of every entrance (`d` in the JSON, `ofDay`), unopened ones first, and are kept for the day in `tool:fukubukuro:kyou`. Keep it that way: packing (`#tsumeru`) comes second and begins full, names and patterns lie folded.
- 「元日の朝まであかない」 is no longer offered; links that carry it still keep their day (`until`).
