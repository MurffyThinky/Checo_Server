#!/usr/bin/env bash
set -euo pipefail
APP=checo; DIR=/opt/checo; DATA=/var/lib/checo
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[[ $EUID -eq 0 ]] || { echo "Lancez en root ou avec sudo."; exit 1; }
command -v apt-get >/dev/null || { echo "Debian/apt requis."; exit 1; }
echo "[1/6] Prérequis"; apt-get update; apt-get install -y python3 python3-venv python3-pip
echo "[2/6] Utilisateur système"; id "$APP" >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --create-home --shell /usr/sbin/nologin "$APP"
echo "[3/6] Fichiers"; install -d -o root -g "$APP" -m 0750 "$DIR" "$DIR/static"; install -d -o "$APP" -g "$APP" -m 0750 "$DATA"
install -m 0644 "$SRC/app.py" "$DIR/app.py"; install -m 0644 "$SRC/requirements.txt" "$DIR/requirements.txt"; install -m 0644 "$SRC/static/index.html" "$DIR/static/index.html"
echo "[4/6] Dépendances Python"; python3 -m venv "$DIR/venv"; "$DIR/venv/bin/pip" install --upgrade pip; "$DIR/venv/bin/pip" install -r "$DIR/requirements.txt"
touch "$DATA/installed"; chown "$APP:$APP" "$DATA/installed"; chmod 0640 "$DATA/installed"
echo "[5/6] Service systemd"
cat > /etc/systemd/system/checo.service <<'UNIT'
[Unit]
Description=Checo Server
After=network.target
[Service]
Type=simple
User=checo
Group=checo
WorkingDirectory=/opt/checo
Environment=CHECO_PORT=8765
Environment=CHECO_INSTALL_MARKER=/var/lib/checo/installed
ExecStart=/opt/checo/venv/bin/uvicorn app:app --host 0.0.0.0 --port 8765
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true
ReadWritePaths=/var/lib/checo
[Install]
WantedBy=multi-user.target
UNIT
echo "[6/6] Activation"; systemctl daemon-reload; systemctl enable checo; systemctl restart checo
echo "Checo Server 0.1.1 installé / mis à jour. Accès : http://ADRESSE_IP:8765"
