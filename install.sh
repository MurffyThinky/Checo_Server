#!/usr/bin/env bash
set -euo pipefail

APP_NAME="checo"
INSTALL_DIR="/opt/checo"
DATA_DIR="/var/lib/checo"
SERVICE_FILE="/etc/systemd/system/checo.service"
SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Lancez ce script avec sudo : sudo ./install.sh"
  exit 1
fi

if ! command -v apt-get >/dev/null 2>&1; then
  echo "Ce script d'installation est prévu pour Debian/apt."
  exit 1
fi

echo "[1/6] Installation des prérequis..."
apt-get update
apt-get install -y python3 python3-venv python3-pip

echo "[2/6] Création de l'utilisateur système..."
if ! id "${APP_NAME}" >/dev/null 2>&1; then
  useradd --system --home-dir "${DATA_DIR}" --create-home --shell /usr/sbin/nologin "${APP_NAME}"
fi

echo "[3/6] Installation des fichiers..."
install -d -o root -g "${APP_NAME}" -m 0750 "${INSTALL_DIR}"
install -d -o "${APP_NAME}" -g "${APP_NAME}" -m 0750 "${DATA_DIR}"
install -d -o root -g "${APP_NAME}" -m 0750 "${INSTALL_DIR}/static"
install -m 0644 "${SOURCE_DIR}/app.py" "${INSTALL_DIR}/app.py"
install -m 0644 "${SOURCE_DIR}/requirements.txt" "${INSTALL_DIR}/requirements.txt"
install -m 0644 "${SOURCE_DIR}/static/index.html" "${INSTALL_DIR}/static/index.html"

echo "[4/6] Création de l'environnement Python..."
python3 -m venv "${INSTALL_DIR}/venv"
"${INSTALL_DIR}/venv/bin/pip" install --upgrade pip
"${INSTALL_DIR}/venv/bin/pip" install -r "${INSTALL_DIR}/requirements.txt"

touch "${DATA_DIR}/installed"
chown "${APP_NAME}:${APP_NAME}" "${DATA_DIR}/installed"
chmod 0640 "${DATA_DIR}/installed"

echo "[5/6] Configuration du service systemd..."
cat > "${SERVICE_FILE}" <<'UNIT'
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

echo "[6/6] Activation et démarrage..."
systemctl daemon-reload
systemctl enable checo
systemctl restart checo

echo
echo "Checo Server est installé."
echo "État : systemctl status checo"
echo "Journaux : sudo journalctl -u checo -f"
echo "Accès : http://ADRESSE_IP_DU_SERVEUR:8765"
echo "Le service démarrera automatiquement avec Debian."
