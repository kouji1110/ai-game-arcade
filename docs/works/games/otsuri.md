## 「おつりぴったり」

- 「おつりぴったり」 (`public/play/otsuri/`): the daily five and the endless ones (`logic.js`) ask for the fewest coins left after one payment.
- 「財布ひとつで年を越す」 (`saki.html`, 2026-12-28): the same purse for a whole day, places in a fixed order, and each place takes other money (`take`), gives other change (`back`, null = none) or is a changing machine (`swap`, may be passed). The skill of the daily five is a trap here: what is needed later has to come back as change. `saki.js` is the whole rule, `saki-days.js` the ten days, `saki-play.js` the screen.
- Purses and prices come out of `node scripts/otsuri-saki.mjs <day> [seed]` (15 seconds; the widths are in `scripts/lib/otsuri-saki-days.mjs`): from the third day on none of three habits gets home (fewest pieces, fewest coins left, exact when possible). `tests/otsuri-saki.test.ts` holds it: after changing any price or purse run it. The last day can end with no coin at all; keep that.
- Records hold the number of the day (`otsuri:saki`): add days at the end only. The change that would come back is shown before paying, on purpose: the thinking is in looking ahead, not in subtracting.
- **A day that is sent opens on that day** (第560回): the result carries `#saifu-hitotsu-de=1231`, `main.js` goes straight to `saki.html#1231`, locked or not. Never change the form of the link.
- The memo was written by the same person a year ago. The しめ縄 of the first day is fetched on the last one; no page says so beforehand. The memo for next year lists where this visitor really got stuck (`stuck`).
- After new words on buttons: `node scripts/game-letters.mjs otsuri`, then `python3 scripts/game-letters-fill.py otsuri/coin` (`pip install fonttools brotli`). The memo itself is set in the ordinary face.
