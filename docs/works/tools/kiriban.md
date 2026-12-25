## キリのいい日さがし (`/tools/kiriban/`)

- The first screen is a car on a road through the seasons: the meter (`src/lib/kiriban-meter.ts`) counts from the visitor's day and stops, all drums in line, under the sign of the next round day (`src/scripts/kiriban-drive.ts`, `kiriban-road.ts`). 「写真にして送る」 (`src/scripts/kiriban-photo.ts`) draws the same road and sign once more and never shows the date that was entered. Nothing is drawn while it stands, and one drive passes at most two rounds of the seasons, so that nothing flickers.
