#!/usr/bin/env bash
set -euo pipefail
if [[ "${EUID}" -ne 0 ]]; then
  echo "Lancez ce script avec sudo : sudo ./uninstall.sh"
  exit 1
fi
systemctl disable --now checo 2>/dev/null || true
rm -f /etc/systemd/system/checo.service
systemctl daemon-reload
rm -rf /opt/checo
echo "Checo Server désinstallé. Les données éventuelles dans /var/lib/checo sont conservées."
