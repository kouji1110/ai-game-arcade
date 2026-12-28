# うちの番付 (`/games/banzuke/`, 第550回)

- Two to eight people (第558回; seven or eight stand in two rows on a phone), one phone, three games, or one: `src/lib/banzuke.ts` (rules, names), `banzuke-draw.ts` (the sheet), `src/scripts/banzuke.ts`, `banzuke.css`. A page like アルバム, not a game of the list: it only uses games that are there.
- Every turn opens `/games/banzuke/<slug>.html` (`[game].html.ts`): the game's own page with a `localStorage` that is empty and forgets. So all begin on the same step with the first hints, and the records of the phone's owner stay as they were. Never let a turn open `/play/<slug>/`.
- Taps of a quick game go on after its end: the frame goes deaf with the result and 「つぎは」 answers 0.7 s after it came. あとだし and うごいてないもん are never offered first (`later`): three slow people all had 0.
- A game may join (`EVENTS`) when its first round takes under about two minutes, says one number in its `arcade:result` text, and starts with one button from an empty save. `tests/banzuke.test.ts` holds the words of each text; the winning move is a real one of sumo that is also a joke about the game. After a new word: `node scripts/ts.mjs scripts/banzuke-font.mjs`.
- A white star for everybody one has beaten in a bout. Equal stars: who beat whom, then who led a bout; still equal means the same rank, and that is said as it is.
- The last one chooses the next game, the leader plays first (the others learn by looking on). 「1.5倍」 is for small children.
- 「ここまでにして、番付を見る」 after the first or second bout sets `ended`: with seven people one bout is long enough.
- 「1番だけ」 is chosen on the first screen (3番勝負 stays the default; `one` in the kept contest): no star table after it, the sheet comes at once and says the winning move. `boutsOf` is how many; never count with `BOUTS` alone.
- The first screen is a ring in a village under snow (`BanzukeYard.astro`, `BanzukeDohyo.astro`, `Yagura.astro`), banners in the middle; on a computer the choice, the button and the names are all seen without scrolling (check 1440×900 and 360×640 after a change).
- The first screen shows the banners that are there and one white one (「だれか」), never a row of bare poles: a design critic called that the worst page of the site. `futo.woff2` has no 「？」.
- Nothing is sent anywhere; the contest is kept under `tool:banzuke:now`, so a locked phone goes on where it was. The card for links: `scripts/banzuke-og.mjs`.
- 凧あげ begins on its second day (`ask: '?hi=1'`, three letters instead of seven): the first took each person a minute and a half (2026-12-28).
