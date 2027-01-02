## 「タマゴをうったらマゴ」

- `public/play/tamago-mago/`, from 2026-12-30 (第643回) to 2027-01-02 「字をうつ」 inside 「スーパーにスナイパー」; the owner asked for a game of its own. The first name tried, 「アイスのアをうつ」, the owner found weak (it did not say what happens). うったら is both 撃ったら and 売ったら: it is a shop.
- Who played before the move keeps the days: `OLD` (`super-sniper:uchi`) is read when `tamago-mago:kiroku` is not there. Leave that in.
- On the poster the sight lies on the letter タ, never on the child.
- It has the place among the ten on `/games/` that 「スーパーにスナイパー」 had: the four testers' 8・8・8・8 were for this part.
- **字をうつ** (`uchi.js` rules and days, `game.js` screen, `uchi-e.js` 100 things and 30 faces, `uchi.css`; 第643回): shoot one letter out of a name and the thing becomes what is left (アイス → イス). Each day: a few things, a few people who say what is wrong but never the name of what they need, few shots. What is handed over is gone. The letters that fell lie on the floor and make things too.
  - Every string that can come out of a shelf's names and is a real word needs a line in `MONO` (what somebody says who did not want it) and a picture in `E` (tested: everything in `MONO` can really be made on some day). List all of them with the subsets of a new name before adding it, and read them for words one does not want (マクラ, ハブラシ, フトン were left out for that).
  - `tests/tamago-mago.test.ts` tries every way of a day: from the third day on at most three please everybody, and `KOTAE` (the hints) is one of them. A day is good when a way that pleases the people of the shelf leaves the wrong letters on the floor (イワ for イシ on the fifth), or a thing nobody wants is needed for its letter (the eighth).
  - The last day has no way with the things of the shelf: the sign of the shop itself is shot (スーパー → スパ). The sign can be pressed from the first day and the manager forbids it; he says so by himself on the fourth and seventh. Never tell it anywhere outside the game.
  - `kana.woff2` holds all Katakana; what the customers say is in the device's own type (the file would pass 42KB).
