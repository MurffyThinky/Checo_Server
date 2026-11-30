#!/usr/bin/env bash
set -euo pipefail
if [[ $EUID -ne 0 ]]; then
  if command -v sudo >/dev/null 2>&1; then exec sudo "$0" "$@"; fi
  echo "Connectez-vous en root puis relancez ce script."; exit 1
fi
install -m 0755 "$(dirname "$0")/checo" /usr/local/bin/checo
exec /usr/local/bin/checo update
