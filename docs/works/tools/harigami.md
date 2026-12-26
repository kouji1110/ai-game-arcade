## その貼り紙、何m先から読める？ (`/tools/harigami/`)

- Every polite word on a notice has a price in metres: the words stand as large as the paper lets them, 4 mm of letter to one metre (`src/lib/harigami.ts`). That is a rule of thumb, and the page says so; no source could be opened on 2026-12-26, so do not name one.
- What can go is a list of patterns (`RULES`). A rule that takes away a fact (the first day of a holiday) has `ask`: it is offered alone, with 「もう始まっているなら」, and never goes with 「ぜんぶけずる」. A tester lost the first day of the holiday that way.
- The large number belongs to the lines that are not small; the small ones are named under it. The blur of the sheet is worked out for the eye of the one on the road, on the paper's own scale, so it is right at any size of window.
- Screen, print and PDF are one drawing (`drawNotice` in mm). For printing the sheets are put beside the page, straight into `body`. Nothing is kept or sent.
- Upright writing (`tate`) is the same sum turned round: a row's `y` is its distance from the right edge, `cellsOf` makes squares (two figures share one), and `column` in `harigami-draw.ts` lays the long marks and brackets down.
