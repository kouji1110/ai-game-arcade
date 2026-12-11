# AI Game Arcade: design

Date: 2026-12-11. Approved by the owner in chat.

## Goal

A website to publish AI-made browser games continuously (1 to 5 per day), with Claude doing the work end to end.

## Decisions

- **Game format:** HTML5 browser games, played on the site.
- **Hosting:** GitHub Pages, repository `kouji1110/ai-game-arcade` (public), URL `https://kouji1110.github.io/ai-game-arcade/`.
- **Stack:** Astro static site, Vitest for tests, GitHub Actions for test, build and deploy.

## Architecture

- One folder per game: `public/play/<slug>/` with `index.html`, `game.json` and an optional thumbnail. Served as-is at `/play/<slug>/`.
- `src/content.config.ts` loads every `game.json` into the `games` collection, validated by `src/lib/game-schema.ts`.
- Pages: list (`/`), detail with iframe player and fullscreen (`/games/<slug>/`), tag list (`/tags/<tag>/`).
- Detail and play URLs differ because Astro pages and public files cannot share a path.
- `draft: true` hides a game from every page.
- AI disclosure: site-wide notice; each game lists the AI tools used (`aiTools`).

## Workflow

`npm run new-game <slug>` copies `templates/game/`; build the game; fill `game.json`; push to `main`. CI runs tests, type check and build, and deploys only if all pass.

## Quality

- Unit tests for schema, sorting, tags, paths and scaffolding.
- Content test over every game folder: schema, `index.html` present, thumbnail present, no root-absolute paths, no remote scripts, no leftover placeholders.
- Coverage threshold 80% on `src/lib` and `scripts/lib`.
