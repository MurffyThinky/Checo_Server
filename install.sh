#!/usr/bin/env bash
set -euo pipefail
APP=checo; DIR=/opt/checo; DATA=/var/lib/checo
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[[ $EUID -eq 0 ]] || { echo "Lancez en root ou avec sudo."; exit 1; }
command -v apt-get >/dev/null || { echo "Debian/apt requis."; exit 1; }

echo "[1/8] Prérequis"
apt-get update
apt-get install -y python3 python3-venv python3-pip git curl sudo tesseract-ocr ffmpeg

echo "[2/7] Utilisateur système"
id "$APP" >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --create-home --shell /usr/sbin/nologin "$APP"

echo "[3/7] Dossiers et fichiers"
install -d -o root -g "$APP" -m 0750 "$DIR" "$DIR/static"
install -d -o "$APP" -g "$APP" -m 0750 "$DATA"
install -m 0644 "$SRC/app.py" "$DIR/app.py"
install -m 0644 "$SRC/requirements.txt" "$DIR/requirements.txt"
cp -a "$SRC/static/." "$DIR/static/"
find "$DIR/static" -type d -exec chmod 0755 {} +
find "$DIR/static" -type f -exec chmod 0644 {} +

echo "[4/8] Gestionnaire sécurisé Ollama"
install -d -o root -g root -m 0755 /usr/local/lib/checo
install -o root -g root -m 0755 "$SRC/scripts/ollama-manager" /usr/local/lib/checo/ollama-manager
install -o root -g root -m 0755 "$SRC/scripts/ollama-install-worker" /usr/local/lib/checo/ollama-install-worker
cat > /etc/sudoers.d/checo-ollama <<'SUDOERS'
checo ALL=(root) NOPASSWD: /usr/local/lib/checo/ollama-manager install, /usr/local/lib/checo/ollama-manager start, /usr/local/lib/checo/ollama-manager uninstall
SUDOERS
chmod 0440 /etc/sudoers.d/checo-ollama
visudo -cf /etc/sudoers.d/checo-ollama

echo "[5/8] Dépendances Python"
python3 -m venv "$DIR/venv"
"$DIR/venv/bin/pip" install --disable-pip-version-check -r "$DIR/requirements.txt"

touch "$DATA/installed"
chown "$APP:$APP" "$DATA/installed"
chmod 0640 "$DATA/installed"

echo "[6/8] Configuration du dépôt et commande"
install -d -m 0755 /etc/checo
if [[ ! -f /etc/checo/checo.conf ]]; then
  cat > /etc/checo/checo.conf <<'CONF'
CHECO_REPO="https://github.com/MurffyThinky/Checo_Server.git"
CHECO_BRANCH="main"
CHECO_PORT="8765"
CONF
  chmod 0644 /etc/checo/checo.conf
fi
install -m 0755 "$SRC/checo" /usr/local/bin/checo

echo "[7/8] Service systemd"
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
# Autorise uniquement les deux actions sudo strictement listées dans sudoers.
NoNewPrivileges=false
PrivateTmp=true
ProtectSystem=full
ProtectHome=true
ReadWritePaths=/var/lib/checo
[Install]
WantedBy=multi-user.target
UNIT

echo "[8/8] Activation"
systemctl daemon-reload
systemctl enable checo
systemctl restart checo

echo
VERSION="$(sed -n 's/^VERSION = "\(.*\)"/\1/p' "$SRC/app.py" | head -n1)"
echo "Checo Server ${VERSION:-unknown} installé / mis à jour."
echo "Commande disponible : checo help"
echo "Accès : http://ADRESSE_IP_DU_SERVEUR:8765"
