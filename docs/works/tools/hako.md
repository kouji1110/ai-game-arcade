## あと何cm切れば、安く送れる？ (`/tools/hako/`)

- Parcels are priced by length + width + height; a box cut lower falls into a smaller class. `src/lib/hako.ts` is the sum, `src/scripts/hako-draw.ts` the box (corner in front = (0,0,0), cm), nothing is kept or sent.
- 1 cm is always kept free (`SPARE`) and 1 cm for bottom and lid (`WALLS`): never promise a class to the millimetre.
- No prices and no carrier's name on the page: prices change, and some carriers count weight as well (said on the page). The classes are the ones most carriers share.
- The flaps grow by what the walls lose; when they get longer than the opening, step 4 says how much to cut off (`trim`).
