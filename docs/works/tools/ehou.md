## 恵方の先には何がある？ (`/tools/ehou/`, 第675・676回)

- One looks along a roll at the earth; every bite goes 1/12 of a great circle on, and whoever goes straight on comes up to the back of their own head. That ending is told in no title, sign, summary or share picture.
- **The filling is the next place's thing** (`ehou-fillings.ts`, one for every spot): it is seen at the bite, before the name, so that one guesses. Before it three of four testers were bored at the 5th bite; a new spot needs its drawing (test).
- `src/lib/ehou.ts` (pure): 47 homes, `SPOTS` (one sure fact each, true at any hour of winter), `courseOf`. Every home passes eleven different spots (`tests/ehou.test.ts`); they were chosen for 345 degrees only. Before the page turns to 2028 (南南東, 165 degrees) spots for that way are needed; the year stands by hand in `ehou.astro`, `tools.ts` and `tool-search.ts`.
- `away` is from where one stands, not from the way: say 「ここから右のほうへ」. The coastline file has no small islands: such a spot goes into `ISLES` (`ehou-scene.ts`).
- 345 degrees from true north is 壬 of the 24 directions (北北西 is often said to be 337.5). A fist at arm's length is about 10 degrees.
- 「恵方をさがす」 (`ehou-compass.ts`) turns an arrow by the phone's own compass: readings are magnetic, `westOf` takes the declination off. Tried only with made-up events, never on a real phone. Chrome's `requestPermission` may answer `prompt`.
- `src/scripts/ehou-scene.ts` draws it all; the sky is always dark (one is outside the air), only land and sea turn to day by the real sun. Coast: Natural Earth 50m, simplified, `src/data/ehou-land.json` (19KB packed, fetched by the page alone). `?at=2027-02-03T19:00` shows another moment.
- Say nothing of the other side of the earth being sea: from Okinawa it is Brazil.
- It is the tool of the day from 1 to 3 February and in the daily turn on no other day (`ONCE_A_YEAR`).
- Six who knew nothing, two at a time: fun 7・7 → 7・7 → 8・7, use 6・6 → 7・6 → 6・6.
- **The sheet for a door or a shop** (`src/lib/ehou-paper.ts`, `#eh-kami`, 第683回): which of eight ways the visitor faces is asked, because a printed arrow is only right on one wall. Printing and the PDF are `src/scripts/sheet-out.ts` and `sheet-print.css`, shared with the sheet of the breaker.
