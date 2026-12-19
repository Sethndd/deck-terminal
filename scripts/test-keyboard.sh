#!/usr/bin/env bash
# Smoke test: shell cursor + Steam keyboard (Game Mode + vpad daemon required). Safe with live sessions: it only
# opens and closes its own terminal.
RT="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
exec podman run --rm --network=host -v "$(cd "$(dirname "$0")" && pwd):/s:ro" -v "$RT:$RT" -e "VPAD_SOCK=$RT/vpad.sock" -e "KB_HOLD=${KB_HOLD:-1.3}" docker.io/library/node:lts node /s/test-keyboard.mjs
