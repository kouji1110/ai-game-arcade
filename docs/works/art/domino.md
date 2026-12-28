# 年が明けるまで倒れるドミノ (`public/art/domino/`)

- One line of 1,036,800 dominoes, three a second, from 28 December 0:00 to 1 January 0:00 Japan time; everybody sees the same one fall. From New Year on the tortoise stands them up again from the end, one in about 30 seconds, and is done on the next 28 December. The year counts itself: nothing has to be changed next year.
- `line.js` = sums only (which room, where, when; tested), `gl.js` = the painter (WebGL2, boxes, balls and turned things with one shadow), `rooms.js` = colours and things in the rooms, `index.html` = camera, finger, sound.
- A number is a room of two minutes (1–2880); 9999 and none are 「いま」. **Do not reorder `KINDS`, change `rnd`, or the length of a room while the line runs**: numbers sent about and dominoes people chose (`aga-domino`: year and index) would be other ones.
- Every fifth room is a clock: the backs of the dominoes show its time once all lie. A fallen one covers the next square but one, so `pic` is read one square off, to the right in rows that run right and to the left in the others.
- For pictures: `?still&at=2026-12-28T00:22:50` (`&seed=` a room). New Year's midnight: `?at=2026-12-31T23:59:50`. Look at a new room by day and by night: white floors burn out at noon.
- `rooms.js` HERO things stand where `heroOf` in `line.js` says; the camera leans to them. A new kind of room must keep its thing clear of the line (the pocket of its shape).
- It is left open for days: 20 pictures a second when nobody touches it, 10 after two minutes, 「絵を止める」 for none (the numbers go on), at most 1.5 times the pixels of the page.
- 暮れの部屋（年越しそば `soba`、こたつがめ `kotatsu`）は `line.js` の `SKINS` に部屋の番号で書く（29〜31日に12ずつ）。`KINDS` は足さず、列はもとの部屋のままで色と置き物だけが変わる。そばはうずまきの部屋、こたつは横に行ったり来たりの部屋にしか置けない。もう倒れた番号は足さない。
