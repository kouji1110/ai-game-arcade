## 「引き継ぎメモ」

- 「引き継ぎメモ」 (`public/play/hikitsugi-memo/`): `logic.js` is who writes when, and what the memo handed on. Choosing the three lines is the game: no page may say what is worth writing. `checkMemo` must understand a thing however people write it (紫 / むらさき, 二時 / 2時, 新人（経理部）) and tells 「書きわすれた」 from 「古いまま」; one word is enough when only one of the four jobs can be meant (`onlyJob`). The first three hours have three mails (`short`); a sign stands in a line of its own under what it points at, never over it.
