#!/usr/bin/env bash
# Stress scenarios around leaving the terminal with a B hold. Needs vpad daemon + Game Mode.
D="$(cd "$(dirname "$0")" && pwd)"
run() { # name, wait-before-seq, vpad seq
  "$D/cdp.sh" @"$D/open-terminal.js" SharedJSContext >/dev/null 2>&1
  sleep "$2"
  "$D/vpad.py" seq "$3" >/dev/null
  res="STUCK"
  for t in $(seq 1 12); do sleep 0.5
    [ "$("$D/cdp.sh" '!document.querySelector(".xterm")' 2>/dev/null | tail -1)" = "true" ] && { res="left"; break; }
  done
  echo "$1: $res"
  if [ "$res" = STUCK ]; then "$D/vpad.py" seq "tap B;wait 1" >/dev/null; "$D/vpad.py" seq "hold B 1.3;wait 2" >/dev/null; fi
}
for i in 1 2 3 4; do run "kbd open, B closes, hold B at once #$i" 4 "hold X 1.3;wait 2;tap B;wait 0.1;hold B 1.3"; done
exit 0
