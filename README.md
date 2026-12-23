# となり町（ai-game-arcade）

AIが作ったブラウザゲームを公開するサイトです。全作品AI製です。

公開URL: https://kouji1110.github.io/ai-game-arcade/

## 使い方

```bash
npm install
npm run dev          # http://localhost:4321/ai-game-arcade/
npm test             # テスト（全ゲームの game.json 検証を含む）
npm run check        # 型チェック
npm run build        # dist/ に静的サイトを出力
```

## ゲームの追加

```bash
npm run new-game my-game
```

`public/play/my-game/` に雛形ができます。`index.html` にゲームを作り、`game.json` を記入して `"draft": false` にし、`main` に push すると GitHub Actions がテスト・ビルドして GitHub Pages に公開します。

詳しいルールは [CLAUDE.md](CLAUDE.md) を参照してください。

## 構成

| パス | 内容 |
| --- | --- |
| `public/play/<slug>/` | ゲーム本体と `game.json`（メタデータ） |
| `src/pages/` | 一覧、ゲーム詳細、タグ別ページ |
| `src/lib/` | スキーマ、並び替えなどの処理 |
| `templates/game/` | 新規ゲームの雛形 |
| `scripts/new-game.mjs` | 雛形作成スクリプト |
| `.github/workflows/deploy.yml` | テストと GitHub Pages への公開 |
