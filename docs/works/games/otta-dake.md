## 「折っただけです」

- 「折っただけです」 (`public/play/otta-dake/`): a sheet of letters in a grid; pulling a letter hides what lies between under it, and a fold always takes the whole column or line. `logic.js` is all of it, `stages.js` the papers, `sheet.js` draws a sheet once and shows its strips.
- Whoever asks is the one who wrote the paper (or got it). Never let somebody turn another person's 「会いたくない」 round: that would be another, bad game. Papers one gets by link are folded by their sender.
- `also` are readings that make sense and were not asked for: they are half of the fun and are counted. `node --input-type=module -e "…every(cells, folds)…"` lists all that a paper can say; read that list before writing `also` for a new one, and look in it for a second right answer (「来なよ」「来な」 were found so). The test folds every one.
- Useful to know when writing papers: 「くな」 (会いたくない), 「なく」 (来なくていい), 「せんで」 (割りませんでした) and an end that falls off (休みません) turn a sentence round. Put them at the same columns in every line.
- Sums, the calendar and the map were looked for by a program so that only one fold works (for the calendar: only one with 12 days). Change a digit and look again.
- The last paper comes folded and is only opened. No page tells what it says, and nobody explains it afterwards beyond the three lines that stand there.
- The people are folded out of coloured paper (`people.js`): polygons in three tones of one colour, no round eyes, no cheeks.
- New papers go before the last one only together with a new key for the records (they hold numbers); otherwise make them a second pack after it.
