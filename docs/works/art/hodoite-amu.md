## ほどいて、編む

- Somebody's own words (three lines of five letters) and own picture (15×12 cells) are knitted in (第450回). The desk stands in the page, not in the frame (`KnitDesk.astro`, `src/scripts/knit-desk.ts`): a phone's keyboard does not open for a field inside the frame, because the page only hands taps on. It talks to the frame through `window.__knit.say(words, now)`.
- `words.js` turns letters into stitches with whatever bold font the device has: kana may be fat, anything with Chinese characters gets a lighter weight, or 謹賀 becomes a block. Look at 謹賀新年 and お誕生日 after every change there. A stitch is wider than tall (16 to 12.5), so letters are stretched upwards.
- The first knitting of a message takes its colours from the number alone (`turns`), so that the one who gets the link sees the same wool.
- Some words bring a pattern of their own (`KNOWN`). Say one or two on the page at most.
- A touch inside the words runs down to the foot of them: half a word can say something else.
- **People hold the links** (`#ami=a…`, `src/lib/knit.ts`): a new form gets a new first letter, and the old reader stays. The words stand behind the #, so the server never sees them; keep it so.
- Pictures to begin from are `MODELS` in `src/lib/knit.ts` ('#' the pale wool, 'o' the second). The wools shown before anything is knitted are only a sample, chosen so that a sheep is white; the real ones come with the knitting. Show a new one to somebody without its name.
