## All tools (`/tools/<slug>/`)

- **Under a tool, its words stand on the ground of its own sign** (`ToolSheet.astro`, `src/lib/tool-sheet.ts`, 第454回): `<ToolSheet slug="…"><h2>…</h2><p>…</p></ToolSheet>` just before `NextPicks`. The sign from `tool-signs/<slug>.html` hangs beside the words so large that its ground and the wall are one; the ground is read from that file, the ink is worked out from it. No grey boxes and no narrow white column of small print there again.
- A sign with a floor or a pattern that runs out of the sheet at its sides goes into `FILLS` (it fills its half of the wall), one that runs out only at the bottom into `STANDS` (it stands on the lower edge, nothing is cut).
- What is still worked with (buttons, fields, a message to copy) stays above, in the tool's own part: scripts look for it there. Before moving a part into the sheet, see which element its script searches in.
- `fukubukuro` (three works in a link to a friend) has its own notes: `docs/works/tools/fukubukuro.md`.
- `reiji` (0時ちょうどに、サビ) has its own notes: `docs/works/tools/reiji.md`.
- `mieru-dake` (お客さんに見える所だけ、大そうじ) has its own notes: `docs/works/tools/mieru-dake.md`.
- `breaker` (いま押したらブレーカーは落ちる？) has its own notes: `docs/works/tools/breaker.md`.
- `daifugo` (大富豪のルール、どれでいく？) has its own notes: `docs/works/tools/daifugo.md`.
- `yokokujou` (予告状を作る, owner's request 33) has its own notes: `docs/works/tools/yokokujou.md`.
- **Under every sign stand two lines, what somebody puts in and what came out** (`src/lib/tool-examples.ts`, 第468回; at most 18 letters each, `tests/tools.test.ts`): on `/tools/` and in 「使う」 on the home page. A new tool needs its pair. Take the answer from the tool itself, never make one up. On a phone the signs hang from one another on one chain (`ul.st-chain` in `hang.css`), the words beside them: 32 tools in 5.6 screens; two to a row were 7.6.
- On `/tools/` no board hangs alone on a rod (第477回, `tools-street.css`): where the last row would hold one, the one before it goes down with it. The margins are worked out from the widths of the boards: after changing a width, count the rows at 1020, 1200, 1300, 1440 and 820. From 1430 on five hang from one rod (第512回: 6.4 windows became 5.2).
- **`/tools/` opens with the tool of the day and 「まずこれから」, ten signs chosen by hand** (`TEN_TOOLS` in `src/lib/tools.ts`, 第657回); all others hang behind 「ほかの道具もぜんぶ見る」 (`is-out`, until the tab is closed), on a phone one bar for each group with its number (第561回). A new tool goes behind; one comes into the ten only when one goes out. The heading names no number: on the day one of the ten is the tool of the day, nine are left. Without scripts all stand open (`scripting: enabled`).
- `nazori` (紙をのせると字が光る) has its own notes: `docs/works/tools/nazori.md`.
- `tatsu` (机に置くと、立つ) has its own notes: `docs/works/tools/tatsu.md`.
- `kao-hanbun` (半分ずつの顔) has its own notes: `docs/works/tools/kao-hanbun.md`.
- `.btn-hi` turns dark only under a mouse (`ui.css`): a rule of a tool that sets its colour must leave the hover alone, or the words vanish on black (第594回: three tools did).
- What `ToolSheet` says lies behind 「使い方としくみ」 (owner request 39); `open` only where the words are part of the answer. A link to an id inside opens it.
- `wadai` (トークテーマのガチャ, asked for by the owner) has its own notes: `docs/works/tools/wadai.md`.
