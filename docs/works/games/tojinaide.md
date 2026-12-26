## 「このページを閉じないでください」

- 「このページを閉じないでください」 (`public/play/tojinaide/`): the page can remember three things (`memory.js`), and the reader decides what is rubbed out for something about them. It must stay true: what it says at the next visit comes only from those three in the browser. Every line is written `{漢字|かな}`, because the page can lose its kanji; the endings follow from what is left.
- From 「はじめる」 to the first 「どれを消す？」 one presses four times (第467回; it was twelve): `tell` goes on by itself when a line can have been read, `say` waits for a press. `tests/first-move-kotoba.test.ts` counts.
