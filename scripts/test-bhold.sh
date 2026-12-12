#!/usr/bin/env bash
# Open a terminal and leave it with a 1.3 s hold of B, N times; print seconds until the page is gone.
# Needs: vpad daemon running (scripts/vpad.py serve) and Game Mode.
D="$(cd "$(dirname "$0")" && pwd)"; N="${1:-8}"; ok=0
for i in $(seq 1 "$N"); do
  "$D/cdp.sh" @"$D/open-terminal.js" SharedJSContext >/dev/null 2>&1
  sleep 4
  
  "$D/vpad.py" down B >/dev/null; sleep 1.3; "$D/vpad.py" up B >/dev/null
  res="no"
  for t in $(seq 1 16); do
    sleep 0.5
    gone=$("$D/cdp.sh" '!document.querySelector(".xterm")' 2>/dev/null | tail -1)
    if [ "$gone" = "true" ]; then res="yes"; ok=$((ok+1)); break; fi
  done
  echo "try $i: left after ${res}"
done
"$D/cdp.sh" '__deckTerminal.clearAll().then(()=>"cleaned")' SharedJSContext >/dev/null 2>&1
echo "left $ok/$N"
