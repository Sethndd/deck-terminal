#!/usr/bin/env bash
# Usage: scripts/cdp.sh '<js expr>' [target title]   or   scripts/cdp.sh @file.js [target title]
# Runs scripts/cdp.mjs in a node container against Steam's CEF debugger (Game Mode only).
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
EXPR="$1"; TARGET="${2:-}"
if [[ "$EXPR" == @* ]]; then EXPR="$(cat "${EXPR#@}")"; fi
exec podman run --rm --network=host -v "$DIR:/s:ro" docker.io/library/node:lts node /s/cdp.mjs "$EXPR" ${TARGET:+"$TARGET"}
