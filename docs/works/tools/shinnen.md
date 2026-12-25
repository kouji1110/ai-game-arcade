## あけましておめでとうは何時に送る？ (`/tools/shinnen/`)

- The first screen is the earth from above the north pole (`src/scripts/shinnen-disc.ts`): sun at the top, the yellow line is mean solar midnight, a dot turns yellow only when that place's own clock reaches the new year. Every instant comes from the IANA zone through `Intl` (`src/lib/shinnen.ts`): never write an offset by hand. `?at=2026-12-31T22:00` (Japan time) shows another moment; after 21:00 on 1 January it goes on to the next year.
- Only greetings one is sure of, each with katakana; where another day is the large new year, a neutral line of at most 25 letters. Cities only, never which country Taipei or the like belongs to. Land: Natural Earth (world-atlas, 110m, simplified) in `src/data/shinnen-land.json`. Nothing is sent or stored.
