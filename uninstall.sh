#!/usr/bin/env bash
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Lancez en root."; exit 1; }
systemctl disable --now checo 2>/dev/null || true
rm -f /etc/systemd/system/checo.service
systemctl daemon-reload
rm -rf /opt/checo
echo "Checo désinstallé. /var/lib/checo est conservé."
