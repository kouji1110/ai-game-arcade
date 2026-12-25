## 「うごいてないもん」

- 「うごいてないもん」 (`public/play/ugoitenaimon/`): だるまさんがころんだ for one, as the one who counts. No child moves by lot: `guess()` in `logic.js` is how each of them reckons the seconds that are left, from the pace of now and the rhythm of last time (`mem` says which they trust), so an even rhythm catches nobody. Who moved is what was really seen after the turn; the tortoise never moves while anybody looks. After changing `KIDS` or `EVENINGS` run `tests/ugoitenaimon.test.ts`: an even and a hurried rhythm must lose, a broken one must win.
