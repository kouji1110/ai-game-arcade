## 「もとはといえば」

- 「もとはといえば」 (`public/play/moto-wa/`, 第556回): a room after everything has gone wrong. First one thing is pointed at (`point`), then the accident is wound back, last event first, and at the end the whole of it runs forwards once (`film`). `rooms.js` = the stories, `draw.js` = every person and thing with its poses, `logic.js` = which event may go back.
- **A room is one chain**: every event is caused by the one before it, so there is one order only. A room's state is nothing but the number of events that have happened (`stateAt`); the same data runs both ways, so an event needs only what changed (`set`).
- A new room: 4 to 8 events, each of which leaves something **to be seen** in the last picture, and a `clue` from which the order can be thought out (not only felt). Where two orders would be reasonable, change the clue, not the rule. `hold` answers whoever asks too early. At least one innocent thing (`still`), best one that looks guilty (父 with white round his mouth beside the lost cake). The one who shouts at the start may be the one who began it.
- What it came from stays secret on every page and in what is sent; the last room comes from the player, who switched the video on.
- On a phone the two round buttons lie over the top corners of the room: nothing that matters at x < 60 or x > 340 above y = 60.
- Look: ink lines and flat colours printed a little out of place (`ink`), nobody has the same head. The poster is a cassette whose windows are eyes.
- Letters: after new names or headings `node scripts/game-letters.mjs moto-wa`, then `python3 scripts/game-letters-fill.py`. Clues are in the device's own type.
- Six rooms since 第571回; 「大みそかの長ぐつ」 stands fifth, before the video, which has to stay last. Which room opens is asked of `nextRoom` (the first one not solved), never of the number of solved ones: who had finished five would have been sent past the new one.
