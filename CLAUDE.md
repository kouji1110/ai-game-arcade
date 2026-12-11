# AI Game Arcade

A site that publishes browser games, all made by AI. Live at https://kouji1110.github.io/ai-game-arcade/ (GitHub Pages, deployed by `.github/workflows/deploy.yml` on every push to `main`).

## Operating mode

The owner delegates everything and watches the site grow. A cloud scheduled task runs once a day (22:00 JST) and does **either one site improvement or one game** (a large game may span several days). Claude designs, builds, tests and publishes without asking for each step. Ask the owner only for things that are genuinely theirs to decide (money, accounts, anything outside this repo).

- **Read `docs/devlog.md` first** and append an entry at the end of every run: date, what was done, why, and what to do next. It is the only memory between runs.
- Unfinished games stay `"draft": true` so they are not listed; note their state in the devlog.
- Never push unless `npm test`, `npm run check` and `npm run build` all pass.
- **Git identity (privacy):** before committing, run `git config user.name "kouji1110"` and `git config user.email "18276350+kouji1110@users.noreply.github.com"` in this repo. Never commit with any other name or email.
- Commit with conventional messages and push to `main` (deploys automatically).
- Large work: Claude Opus does the design and review; Sonnet subagents may do bulk implementation. Keep token use reasonable.
- Never commit secrets, personal data or local machine paths.

## ゲーム作成時のルール

- ゲームのジャンルは問わない
- 過去に発表したゲームと同じものは作らないこと。テーマなどは被っても良いが全く同じにならないように工夫すること（作る前に `public/play/*/game.json` で既存作品を確認する）
- デザインはAIっぽさを極力減らすこと
- 大人向け・子供向け問わない
- 過去に作ったゲームを改良などしても良い
- とにかくいいものを目指すこと

## サイト修正時のルール

- デザインはAIっぽさを極力減らすこと
- 使っていて気持ちいいを目指すこと
- またやりたくなるを目指すこと
- とにかくいいものを目指すこと

## Adding a game

1. `npm run new-game <slug>` (slug: lowercase, numbers, single hyphens, e.g. `jelly-jump`). Creates `public/play/<slug>/` from `templates/game/`.
2. Build the game in `public/play/<slug>/index.html` (more files in that folder are fine).
3. Fill in `public/play/<slug>/game.json` (schema: `src/lib/game-schema.ts`). Add a `thumbnail` (svg/png/jpg/webp, 16:10 works best). Set `"draft": false` when ready.
4. `npm test && npm run check && npm run build`, then play it with `npm run dev` (http://localhost:4321/ai-game-arcade/games/<slug>/). Check keyboard and touch, start, game over and restart.
5. Commit with `feat(game): add <title>` and push.

## Game rules

- **Original only.** Common genres and mechanics are fine; never recreate a specific existing game (its name, characters, art, music, levels or look).
- **Self-contained.** Everything inside `public/play/<slug>/`. No CDN scripts, no network calls, no root-absolute paths (`/foo`); use relative paths. Tests enforce this.
- **Plays in an iframe and on phones.** Scale to the window, support both keyboard and touch/pointer, prevent page scrolling on arrow keys/space, and call `preventDefault` where needed.
- **Japanese UI text**, short instructions on the title screen, a clear game over and quick restart.
- `localStorage` access must be wrapped in `try/catch`.
- Keep `aspectRatio` in game.json matching the game's logical resolution.
- Use `templates/game/index.html` as the starting skeleton (fixed logical resolution, input, state machine, loop).
- Tags are lowercase slugs; Japanese labels live in `TAG_LABELS` in `src/lib/games.ts` (add new ones there).
- Vary genres across days (action, puzzle, rhythm, strategy, physics, etc.) so the catalogue stays diverse.

## Site code

- `src/content.config.ts` loads every `public/play/*/game.json` as the `games` collection (id = folder name).
- `src/lib/` holds pure, tested helpers; pages live in `src/pages/` (`index`, `games/[slug]`, `tags/[tag]`).
- Game files are served at `/play/<slug>/`, detail pages at `/games/<slug>/`.
- Tests: `tests/` (Vitest). `tests/games-content.test.ts` validates every game folder; coverage thresholds are 80%.
