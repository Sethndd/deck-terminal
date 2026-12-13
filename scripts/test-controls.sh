#!/usr/bin/env bash
# Runs the controller regression test (Game Mode + vpad daemon required).
exec podman run --rm --network=host -v "$(cd "$(dirname "$0")" && pwd):/s:ro" -v /run/user/1000:/run/user/1000 docker.io/library/node:lts node /s/test-controls.mjs
