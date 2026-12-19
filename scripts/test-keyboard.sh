#!/usr/bin/env bash
# Smoke test: shell cursor + Steam keyboard (Game Mode + vpad daemon required). Safe with live sessions: it only
# opens and closes its own terminal.
# Known flake (2026-12-18, 2 failures in about 75 runs, never with real hands): once the Steam keyboard did not open (the page saw
# X's release), once it opened but the gamepad focus was not on it, so A reached the page as Enter. Not reproduced under reload,
# idle time, a fresh vpad or a shorter hold (so hold timing is not the cause). On failure the test prints the page's button events,
# window blur/focus and the gamepad focus: start from that report.
RT="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
exec podman run --rm --network=host -v "$(cd "$(dirname "$0")" && pwd):/s:ro" -v "$RT:$RT" -e "VPAD_SOCK=$RT/vpad.sock" -e "KB_HOLD=${KB_HOLD:-1.3}" docker.io/library/node:lts node /s/test-keyboard.mjs
