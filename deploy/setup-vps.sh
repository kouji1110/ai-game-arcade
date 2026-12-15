#!/usr/bin/env bash
# One-time setup of ai.degucha.com on the VPS (Ubuntu 24.04, Docker CE already installed).
# Run as a sudo user:  sudo bash setup-vps.sh [branch]   (branch to take deploy/ files from, default main)
# Safe to run again: every step checks what is already there.
#
# What it does (nothing here touches the other sites' containers or Docker):
#   1. packages for a rootless Docker (uidmap, systemd-container, dbus-user-session)
#   2. lets user services set memory/CPU/process limits (cgroup v2 delegation)
#   3. the user ai-arcade, kept running without a login (linger)
#   4. a rootless Docker of that user's own
#   5. the site's files and the timer that pulls new images every two minutes
#   6. the nginx site ai.degucha.com (with WebSocket), then HTTPS with certbot
set -euo pipefail

USER_NAME=ai-arcade
BRANCH="${1:-main}"
PORT="${HOST_PORT:-3040}"
DOMAIN=ai.degucha.com
BASE="https://raw.githubusercontent.com/kouji1110/ai-game-arcade/${BRANCH}/deploy"

[ "$(id -u)" = 0 ] || { echo "sudo bash setup-vps.sh で実行してください" >&2; exit 1; }
step() { printf '\n== %s\n' "$*"; }

step "1/6 パッケージ"
apt-get update -q > /dev/null
apt-get install -y -q uidmap systemd-container dbus-user-session docker-ce-rootless-extras > /dev/null
echo "ok"

step "2/6 ユーザーのサービスにも上限を効かせる（cgroup の委任）"
install -d /etc/systemd/system/user@.service.d
DELEGATE=/etc/systemd/system/user@.service.d/delegate.conf
BEFORE="$(cat "$DELEGATE" 2> /dev/null || true)"
curl -fsSL "$BASE/systemd/delegate.conf" -o "$DELEGATE"
[ "$BEFORE" = "$(cat "$DELEGATE")" ] && DELEGATE_CHANGED=0 || DELEGATE_CHANGED=1
systemctl daemon-reload
echo "ok"

# Ubuntu 24.04 restricts user namespaces through AppArmor; rootlesskit needs a profile that allows them.
if [ "$(sysctl -n kernel.apparmor_restrict_unprivileged_userns 2> /dev/null || echo 0)" = 1 ] \
  && [ ! -f /etc/apparmor.d/usr.bin.rootlesskit ]; then
  cat > /etc/apparmor.d/usr.bin.rootlesskit << 'EOF'
abi <abi/4.0>,
include <tunables/global>

/usr/bin/rootlesskit flags=(unconfined) {
  userns,

  include if exists <local/usr.bin.rootlesskit>
}
EOF
  apparmor_parser -r /etc/apparmor.d/usr.bin.rootlesskit
  echo "AppArmor: rootlesskit に user namespace を許可しました"
fi

step "3/6 専用ユーザー ${USER_NAME}"
if ! id "$USER_NAME" > /dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$USER_NAME"
fi
grep -q "^${USER_NAME}:" /etc/subuid || { echo "/etc/subuid に ${USER_NAME} がありません" >&2; exit 1; }
grep -q "^${USER_NAME}:" /etc/subgid || { echo "/etc/subgid に ${USER_NAME} がありません" >&2; exit 1; }
loginctl enable-linger "$USER_NAME"
UID_N="$(id -u "$USER_NAME")"
# Restart the user's manager only when it is new or the delegation changed (a restart stops the site briefly).
if [ "$DELEGATE_CHANGED" = 1 ] || ! systemctl is-active --quiet "user@${UID_N}.service"; then
  systemctl restart "user@${UID_N}.service"
fi
for _ in $(seq 1 20); do [ -S "/run/user/${UID_N}/bus" ] && break; sleep 0.5; done
echo "uid ${UID_N}"

as_user() {
  sudo -u "$USER_NAME" -H \
    XDG_RUNTIME_DIR="/run/user/${UID_N}" \
    DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/${UID_N}/bus" \
    DOCKER_HOST="unix:///run/user/${UID_N}/docker.sock" \
    bash -c "cd ~ && $1"
}

step "4/6 ${USER_NAME} 専用のルートレス Docker"
if ! as_user 'systemctl --user is-active --quiet docker'; then
  as_user 'dockerd-rootless-setuptool.sh install'
fi
as_user 'systemctl --user enable --now docker > /dev/null 2>&1'
as_user "grep -q DOCKER_HOST ~/.bashrc || echo 'export DOCKER_HOST=unix://\$XDG_RUNTIME_DIR/docker.sock' >> ~/.bashrc"
as_user 'docker info --format "rootless: {{.SecurityOptions}}  cgroup: v{{.CgroupVersion}}"'
echo "上限に使える項目: $(cat "/sys/fs/cgroup/user.slice/user-${UID_N}.slice/user@${UID_N}.service/cgroup.controllers")"

step "5/6 サイトのファイルと自動更新のタイマー"
as_user "mkdir -p ~/ai-arcade ~/.config/systemd/user \
  && curl -fsSL $BASE/compose.yml -o ~/ai-arcade/compose.yml \
  && curl -fsSL $BASE/update.sh -o ~/ai-arcade/update.sh && chmod +x ~/ai-arcade/update.sh \
  && { [ -f ~/ai-arcade/.env ] || printf 'HOST_PORT=${PORT}\n' > ~/ai-arcade/.env; } \
  && curl -fsSL $BASE/systemd/ai-arcade-update.service -o ~/.config/systemd/user/ai-arcade-update.service \
  && curl -fsSL $BASE/systemd/ai-arcade-update.timer -o ~/.config/systemd/user/ai-arcade-update.timer \
  && systemctl --user daemon-reload \
  && systemctl --user enable --now ai-arcade-update.timer > /dev/null 2>&1"
as_user 'systemctl --user list-timers ai-arcade-update.timer --no-pager | head -2'

step "6/6 nginx と HTTPS"
CONF="/etc/nginx/sites-available/${DOMAIN}"
if [ ! -f "$CONF" ]; then
  curl -fsSL "$BASE/nginx-ai.degucha.com.conf" | sed "s/127.0.0.1:3040/127.0.0.1:${PORT}/" > "$CONF"
fi
if ! grep -q ai_arcade_connection "$CONF"; then
  cp "$CONF" "/root/${DOMAIN}.nginx.bak"
  curl -fsSL "$BASE/patch-nginx.py" | python3 - "$CONF"
  echo "nginx: WebSocket を通す設定を足しました（元の設定は /root/${DOMAIN}.nginx.bak）"
fi
ln -sf "$CONF" "/etc/nginx/sites-enabled/${DOMAIN}"
if ! nginx -t; then
  [ -f "/root/${DOMAIN}.nginx.bak" ] && cp "/root/${DOMAIN}.nginx.bak" "$CONF"
  echo "nginx の設定が通らなかったので元に戻しました" >&2
  exit 1
fi
systemctl reload nginx
if ! grep -q "ssl_certificate" "$CONF"; then
  certbot --nginx -d "$DOMAIN" --non-interactive --redirect \
    || echo "certbot が通りませんでした。sudo certbot --nginx -d ${DOMAIN} を手で実行してください" >&2
fi

printf '\n== おわり\n'
echo "コンテナは、最初のイメージが ghcr.io に上がると 2 分以内に起動します（それまでは 502 です）。"
echo "確認: sudo machinectl shell ${USER_NAME}@  →  journalctl --user -u ai-arcade-update -n 20"
