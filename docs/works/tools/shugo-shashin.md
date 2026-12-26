## 集合写真の並び方 (`/tools/shugo-shashin/`)

- The picture is drawn from the same projection that decides who is hidden (`src/lib/shugo-shashin.ts`, a phone's normal lens), so what one sees is the sum itself: never move a figure by hand. When a room is too small it says so instead of claiming nobody is hidden (`tests/shugo-shashin.test.ts`).
- A baby's `by` is who holds it (an id; `parseState` numbers people anew, so it is carried over there). Whoever holds a baby by choice never presses the timer.
- The first screen (2026-12-26) is a phone's camera: `paint` goes on past the photograph by `Bleed`, the frame is `frameIn`. The shutter (`shashin-shoot.ts`) shows the walk of `walkPath` at the speed `timer` counts with, and eyes close by `BLINK`, the same number `shotsNeeded` uses: change one and the other stays true. The picture from the ceiling (`shashin-plan.ts`) is to scale up to 2 m from the phone, then the line is broken. Say ためし撮り: a tester read the result as that of a real photograph.
