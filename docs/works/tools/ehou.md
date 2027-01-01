## 恵方の先には何がある？ (`/tools/ehou/`、下書き、第675回)

- One looks along a roll at the earth; every bite goes 1/12 of a great circle on, and whoever goes straight on comes up to the back of their own head. That ending is told in no title, sign, summary or share picture.
- `src/lib/ehou.ts` (pure): 47 homes, `SPOTS` (one sure fact each, true at any hour of winter), `courseOf`. Every home passes eleven different spots (`tests/ehou.test.ts`); they were chosen for 345 degrees only. Before the page turns to 2028 (南南東, 165 degrees) spots for that way are needed; the year stands by hand in `ehou.astro`.
- 345 degrees from true north is 壬 of the 24 directions (北北西 is often said to be 337.5). A fist at arm's length is about 10 degrees.
- `src/scripts/ehou-scene.ts` draws it all; the sky is always dark (one is outside the air), only land and sea turn to day by the real sun. Coast: Natural Earth 50m, simplified, `src/data/ehou-land.json` (19KB packed, fetched by the page alone). `?at=2027-02-03T19:00` shows another moment.
- Say nothing of the other side of the earth being sea: from Okinawa it is Brazil.
- **To publish**: two who know nothing to the end (phone), the sign (`tool-signs/ehou.html`), `ToolSheet` if it is worth it, `TOOL_EXAMPLES`, `tool-search.ts` (恵方 2027、方角), `FOR_WHOM`, `GROUPS`, `SEASON` (02-01 to 02-03), share card, `draft: false`. Well before 20 January, so that a search can find it.
