#!/usr/bin/env bash
# Usage: scripts/shot.sh /abs/path.png  -- full-screen Game Mode capture (works over SSH).
set -euo pipefail
WAYLAND_DISPLAY=gamescope-0 gamescopectl screenshot "$1"
sleep 1; ls -la "$1"
