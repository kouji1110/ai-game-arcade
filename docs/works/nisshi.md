## 1日ぶんの日誌 (`/log/<date>/`)

- The page begins with the wall of the day (`DayWall.astro`, `day-wall.css`, `src/scripts/day-wall.ts`, 第492回): the works of the day pasted on boards, one ball of paper for each mistake, the AI in its yellow coat seen from behind. The yellow button shows the day again from 0:00 in about a minute. Everything on it follows one number, the minute; the slider sets it and the button lets it run.
- Where the sheets hang is worked out in the build (`pasteUp` in `log-hours.ts`), once for a wall 3.1 times as wide as high and once for 1.15 (phones, an iPad held upright). It fits 1 to 70 sheets by itself. On a day with fewer than six works the notes of the runs hang there too.
- How long an hour takes follows how long its line is (`paceOf`); hours without a run go by in half a second. The fullest day must stay under a minute and a half.
- The first days (to 12/14) kept no times: their sky stands still at noon, the clock counts runs, and all runs lie open below.
- Under the wall stands one hour at a time (`.is-one`), the one the wall stopped at; without the script all of them. `#entry-N` and `#hN` open the right hour.
- A work hangs at the time of the run whose heading or 「やったこと」 names it: write new titles in the devlog as they are.
