## 紙をのせると字が光る (`/tools/nazori/`)

- The phone as a light table: paper is laid on it and the letters shining through are traced. 「字が光る」 is black with white letters, so the ink puts the light out as one writes and one sees how far one has come; 「まわりが光る」 shows where the paper is. **Nobody has tried either with real paper yet** (2026-12-28). If somebody writes in, believe them over the page.
- While the paper lies there a hand rests on the glass: nothing on that screen may react to a short touch. 「とじる」 and 「次は…」 need 0.7 seconds (`HOLD_MS`); keyboard and screen readers press at once. Nothing may move, scroll or zoom there.
- The page is honest about size: no browser tells millimetres, `mmPerPx` is right to about a tenth. The dashed lines are the edges of the paper, to lay it straight.
- Letters: Yuji Syuku and Klee One, all of them, from npm (`@fontsource/…`, 13 MB in `dist/`), cut into pieces of 10–45 KB of which a visitor gets only those with the letters asked for. They are imported by the script, never by the page's CSS. A letter neither has comes out in the phone's own type and is named.
- Names are typed here: nothing is sent, stored or put into a link.
- Keep the warnings (a clear sheet under the paper, no hard ballpoint).
- `WORDS` (one press: お年玉, 御年賀, 寿, 海山…): a word sets paper, direction and size; a name under a word on a のし袋 stays. A new word needs its paper, a size that fits, and the letters in both hands (tested).
