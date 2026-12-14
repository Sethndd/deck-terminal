#!/usr/bin/env bash
# Runs the controller regression test (Game Mode + vpad daemon required).
RT="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
exec podman run --rm --network=host -v "$(cd "$(dirname "$0")" && pwd):/s:ro" -v "$RT:$RT" -e "VPAD_SOCK=$RT/vpad.sock" docker.io/library/node:lts node /s/test-controls.mjs
