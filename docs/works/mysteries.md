## Adding a murder mystery (事件簿)

- Public intro (no spoilers): `src/content/mysteries/<slug>.md` (schema `mysterySchema` in `src/lib/mystery-schema.ts`, `draft: true` hides it).
- Secret handouts: `src/content/mysteries/<slug>/<part>.md` with `kind: character` (one per player, `players` in the intro must match) or `kind: gm` (exactly one). They render at `/mysteries/<slug>/<part>/` behind a "sealed envelope" button and with `noindex`. The body is shipped only as an encoded payload (`src/lib/sealed.ts`, `SealedContent.astro`) and decoded when the seal is broken, so reader view and find-in-page cannot reach it.
- Keep the culprit, solution and evidence cards only in the GM handout; the intro and `profile` fields are read by everyone.

- Every mystery (this and うそさがし) hangs on `/mysteries/` by a poster: `mystery-posters/<slug>.html` (600×800, title in the picture, one idea, a material no other poster there has), then `node scripts/mystery-posters.mjs <slug>`, `node scripts/pics.mjs` and, with the site running, `node scripts/page-og.mjs /mysteries/ /mysteries/<slug>/` (or `/mysteries/uso/<slug>/`). Never draw what the records turn on. `hook` in the front matter is the line under its poster.

## Adding a うそさがし (ひとりで解くミステリー)

- Case data: `src/data/uso/<slug>.ts` (types in `src/lib/uso.ts`), listed in `src/data/uso/index.ts`; what really happened is a component in `TRUTHS` of `src/pages/mysteries/uso/[slug].astro`. Both ship sealed. Set in the となり町 of the radio; keep its facts. Each record has a `kind` (the paper it is set as: `UsoPaper.astro`, `uso-papers.css`) and a `tab` (at most 4 letters); no rule may pick out one line. A pressed line is held up at the foot of the window (`src/scripts/uso.ts`). After changing a word: `node scripts/ts.mjs scripts/uso-fonts.mts`. Never made from the people of いくつもの一生.
- `/mysteries/` begins with the shortest case, large, and the others beside it: people come for a story, so no game stands before it. 「うそつき」 (`src/lib/uso-wall.ts`) comes out only when 「ポスターに、しゃべらせる」 under them is pressed: every poster of a うそさがし says one thing that can be checked on the wall, one of them lies, another one each day. It is worked out from titles and `nick` only, so a new case joins by itself.
- Exactly one line is a lie its speaker knows to be false; everything else is true or an honest mistake. Every other line needs a note. Before publishing, have an agent that has not seen the answer solve it from the documents alone and look for a second contradiction.
- 「毎晩8時のまちがい電話」 (`hachiji.ts`) is the short one to begin with: four records, three minutes. In a short case close every other way out in the records themselves (the shop sells nothing but soba, and never closes): all three testers took a day off for a second answer.
- Share image: `node scripts/page-og.mjs /mysteries/uso/<slug>/` with the site running.
