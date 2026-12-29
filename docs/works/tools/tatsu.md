## 机に置くと、立つ (`/tools/tatsu/`)

- The picture on the glass is what the line from an eye through the thing meets on the table (`flat` in `src/lib/tatsu.ts`; anamorphosis). Everything is in millimetres: the eye is 450 from the spot where the thing stands, at 58°, 42° or 34°. The page's table (`tools-tatsu.css`) is the same geometry in CSS: `perspective` 450 units, turned about that very spot, 33 above the lower edge of the glass. Change one and the thing leans.
- The pictures are rendered with Blender (`scripts/tatsu-render.py`, no image generator): `python scene cup 42 out.png 80 0.9`, then AVIF, 760 wide, in `public/tools/tatsu/<id>-<deg>.avif`. Needs `pip install bpy` in a folder of its own (Python 3.13). A new thing: model it there, render the three heights, add it to `ITEMS` with `ground` read from the finished file and `front`/`side`/`top` as large as it really is (these decide the size on the screen; tested against the sheet).
- 茶柱 (`cha`, 第616回) is on the page because of the name: a stalk standing in tea is luck.
- A thing must not be higher than about 46 mm: at 34° it is 104 mm long on the glass already, and Safari leaves about 110.
- The own letters are drawn in the browser (`tatsu-draw.ts`): an upright plane facing the eye keeps its horizontal lines horizontal, so each letter goes down line by line, 7 mm thick in layers. Same light as the pictures (from the back left).
- The buttons go away after 9 seconds, so that nobody photographs them; a first touch only brings them back.
- **Nobody has laid a real phone on a real table yet** (2026-12-28): only checked by working out what the eye sees. If somebody writes that it does not stand, believe them.
