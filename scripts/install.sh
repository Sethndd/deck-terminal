#!/usr/bin/env bash
# Copy the built plugin into Decky's plugin folder. Frontend-only changes need no Decky restart
# (switch Desktop Mode and back); main.py / py_modules changes need `sudo systemctl restart plugin_loader`.
# First-time setup (needs sudo once):
#   sudo mkdir -p ~/homebrew/plugins/deck-terminal && sudo chown -R deck:deck ~/homebrew/plugins/deck-terminal
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HOME/homebrew/plugins/deck-terminal"
[ -d "$DST" ] || { echo "Missing $DST: run the first-time setup in this script's header." >&2; exit 1; }
if [ -f "$DST/dist/index.js" ]; then
  mkdir -p "$HOME/src/deck-terminal-backups"
  cp "$DST/dist/index.js" "$HOME/src/deck-terminal-backups/index.js.$(date +%Y%m%d-%H%M%S)"
fi
# Decky may re-own the top folder to root; dist/ and the files stay writable by the user.
cp "$SRC/dist/index.js" "$DST/dist/index.js"
for f in main.py plugin.json package.json LICENSE; do
  if ! cmp -s "$SRC/$f" "$DST/$f"; then
    cp "$SRC/$f" "$DST/$f" 2>/dev/null || echo "WARNING: $f differs and could not be copied (needs sudo cp)." >&2
  fi
done
cp -r "$SRC/py_modules/ptyprocess" "$DST/py_modules/" 2>/dev/null || true
echo "Installed to $DST"
