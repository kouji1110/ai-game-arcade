## 向かい合って書ける紙 (`/tools/mukai/`)

- One sheet, shown twice: the far half is the same drawing turned by 180 degrees (`onSheet` in `src/lib/mukai.ts`), so everything either person writes is upright for both. Both may write at once (one stroke per pointer).
- Nothing is kept: closing empties it. Do not add saving, a link or a sample that stays on the sheet; what people write here may be private.
- Every button stands on both sides, except 「とじる」. The far seat is turned as a whole (`rotate`), so a place in it is measured on the screen and turned by `onSheet`, never from `offsetX`.
- 「新しい紙」 keeps the sheet before it until something is written: 「1画もどす」 on the empty sheet brings it back.
