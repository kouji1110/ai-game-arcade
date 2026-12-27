## 「重箱づめ」

- 「重箱づめ」 (`public/play/jubako-zume/`): numbers pay, colours hardly: with four colours and four columns, sorting by colour needs no thought. After changing the table in `evalLine` run the test: somebody who only sorts colours must stay below まずまず, and the AI (`ai.js`, which sees no more than the player and packs the same cards for the result screen) well above.
- A card is food that can be counted (第426回): 五 of 黒 is five beans, 一 is one large thing (えび, 伊達巻, しいたけ, 昆布巻き); the places are `URU_LAY` in `urushi.js`, the numeral lies on a board in the corner and never over the food. The picture sent with a result (`n: 0`) packs food without numbers, so that the daily puzzle is not given away: keep it so.
- While packing, the button 「点と残り」 opens the score table with the food that has not come yet (`drawRest`, 2026-12-28): it counts what the player has seen, never the order.
