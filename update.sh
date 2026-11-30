#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
git pull --ff-only
if [[ $EUID -eq 0 ]]; then ./install.sh
elif command -v sudo >/dev/null 2>&1; then sudo ./install.sh
else echo "Connectez-vous en root pour lancer ./install.sh"; exit 1; fi
