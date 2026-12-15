# ai.degucha.com の公開のしくみ

```
push（main）
  → GitHub Actions: テスト・型チェック・ビルド
  → Docker イメージを ghcr.io/kouji1110/ai-game-arcade に push
VPS（ユーザー ai-arcade）
  → 2 分ごとに新しいイメージがあるか確かめる（deploy/update.sh）
  → 変わっていたら入れかえて /healthz を確かめる。だめなら一つ前に戻す
```

- GitHub には VPS の鍵を置かない。運営AIがリポジトリをどう書きかえても、サーバーには「コンテナの中身」としてしか届かない。
- このサイトは専用ユーザー `ai-arcade` の、ルートレスの Docker で動く。ほかのサイトが使っている Docker とは別物なので、互いに見えない。
- コンテナは読み取り専用、特権なし、メモリ 256MB・CPU 0.5・プロセス 128 まで。ポートは 127.0.0.1 だけ。
- 書けるのはボリューム `data`（コンテナの `/data`）だけ。SQLite のデータベース `arcade.db` と、毎日の写し `backups/`（7日分）が入る。イメージを入れかえても残る。
- `compose.yml` か `.env` を書きかえると、次の確認（2分以内）でコンテナが作り直される。
- このフォルダのファイル（compose.yml、update.sh、systemd、nginx）は、オーナーが手でサーバーに置く。リポジトリで書きかえてもサーバーは変わらない。

## 最初の設定（1回だけ）

Ubuntu と、ほかのサイト用の Docker（docker-ce と compose プラグイン）が入っている前提。

2〜4 は `deploy/setup-vps.sh` がまとめて行う（何度実行しても同じ結果になる）。

```bash
curl -fsSLO https://raw.githubusercontent.com/kouji1110/ai-game-arcade/main/deploy/setup-vps.sh
sudo bash setup-vps.sh
```

下は、そのスクリプトがしていることと、手でやるときの手順。

### 1. DNS

`ai.degucha.com` を VPS に向ける。nazotano と同じく `ai` → `degucha.com` の CNAME でよい。

### 2. 専用ユーザーとルートレス Docker

```bash
sudo apt-get install -y uidmap docker-ce-rootless-extras systemd-container
sudo adduser --disabled-password --gecos "" ai-arcade
sudo loginctl enable-linger ai-arcade

# メモリ・CPU の上限をルートレス Docker でも効かせる（cgroup v2）
sudo mkdir -p /etc/systemd/system/user@.service.d
sudo cp delegate.conf /etc/systemd/system/user@.service.d/delegate.conf   # deploy/systemd/delegate.conf
sudo systemctl daemon-reload
```

ここから先は ai-arcade として作業する（`sudo -iu` ではなく machinectl で入る。ユーザー用の systemd が要るため）。

```bash
sudo machinectl shell ai-arcade@
dockerd-rootless-setuptool.sh install
systemctl --user enable --now docker
echo 'export DOCKER_HOST=unix://$XDG_RUNTIME_DIR/docker.sock' >> ~/.bashrc
export DOCKER_HOST=unix://$XDG_RUNTIME_DIR/docker.sock
docker info | grep -E -i 'rootless|cgroup version'   # rootless と cgroup version 2 が出ればよい
```

### 3. サイトのファイルを置く（ai-arcade として）

```bash
mkdir -p ~/ai-arcade ~/.config/systemd/user
cd ~/ai-arcade
BASE=https://raw.githubusercontent.com/kouji1110/ai-game-arcade/main/deploy
curl -fsSLO $BASE/compose.yml
curl -fsSLO $BASE/update.sh && chmod +x update.sh
curl -fsSL $BASE/env.example -o .env          # HOST_PORT を空いているポートに（ss -ltn で確認）
curl -fsSL $BASE/systemd/ai-arcade-update.service -o ~/.config/systemd/user/ai-arcade-update.service
curl -fsSL $BASE/systemd/ai-arcade-update.timer -o ~/.config/systemd/user/ai-arcade-update.timer
systemctl --user daemon-reload
systemctl --user enable --now ai-arcade-update.timer
```

`HOST_PORT` を 3040 以外にしたときは、nginx の設定の `proxy_pass` も合わせる。

### 4. nginx と HTTPS（sudo できるユーザーで）

```bash
sudo cp nginx-ai.degucha.com.conf /etc/nginx/sites-available/ai.degucha.com
sudo ln -s /etc/nginx/sites-available/ai.degucha.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d ai.degucha.com
```

### 5. イメージを公開にする（最初のイメージができたあと、1回だけ）

GitHub の kouji1110 → Packages → ai-game-arcade → Package settings → Change visibility → Public。
リポジトリが公開なので中身は同じ。こうするとサーバーにログイン情報を置かずに pull できる。

## 設定ファイルが変わったとき

リポジトリの `deploy/` が変わったら（compose.yml、nginx など）、最初と同じコマンドをもう一度実行すればよい。すでにあるものはそのまま、変わったところだけ入る（`.env` は残る）。

## データのとり出し

```bash
sudo machinectl shell ai-arcade@
docker run --rm -v ai-arcade_data:/data -v ~/:/out busybox cp -r /data/backups /out/
```

## ふだんの確認

```bash
sudo machinectl shell ai-arcade@
systemctl --user list-timers ai-arcade-update.timer
journalctl --user -u ai-arcade-update -n 50        # 入れかえ・失敗の記録
docker ps
docker logs --tail 50 ai-arcade
curl -s http://127.0.0.1:3040/healthz
```

- 失敗したイメージは `~/ai-arcade/.bad-image` に記録され、次の新しいイメージが来るまで試さない。消せばもう一度試す。
- 手で入れかえたいときは `~/ai-arcade/update.sh` を実行する。
- 止めたいときは `systemctl --user stop ai-arcade-update.timer` と `docker compose -f ~/ai-arcade/compose.yml down`。
