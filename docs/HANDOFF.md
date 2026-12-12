# Deck Terminal — handoff (2026-12-12)


### What this is
Decky Loader plugin: controller-first full-screen terminal for Steam Deck Game Mode (main use:
Claude Code from the couch). Repo: `~/src/deck-terminal` (git, branch `main`, local only).
Spec: `docs/SPEC.md`. Project rules and decisions: `CLAUDE.md` (read it first).

### Commits so far
- `b2d1f52` Step 0: repo skeleton, CLAUDE.md, spec
- `0269573` M1: PTY backend (`main.py` + vendored `py_modules/ptyprocess`), xterm store, terminal page, panel
- (CDP helper) `scripts/cdp.mjs`
- `121c705` M2: Steam keyboard bridge (top-pinned), physical keyboard translation, exit hint, X/View/Menu

### What is installed
- `~/homebrew/plugins/deck-terminal` (Decky loads it: "Loaded Deck Terminal (v0.1.0)").
- Frontend-only update: `scripts/install.sh` (no sudo; dist/ is writable), then reload Steam UI.
- Backend (`main.py`) update: `scripts/install.sh` may fail to copy main.py if root-owned; then
  `sudo cp` + `sudo systemctl restart plugin_loader` (Seth types the password; closes terminals).
- Uninstall: `sudo rm -rf ~/homebrew/plugins/deck-terminal && sudo systemctl restart plugin_loader`.
- The old fork `deck-controller-terminal` is still installed, untouched.

### Verified so far
- Backend smoke test passes on the host: `python3 tests/backend_smoke.py` (title, resize, UTF-8, exit code, config merge).
- Build: `podman run --rm -v ~/src/deck-terminal:/src:Z -w /src docker.io/library/node:lts sh -c "npx --yes pnpm@latest build"`; `tsc` clean.

### Known bugs (from Seth's first Game Mode test)
1. Terminal opens but content is pushed far down; nothing visible. Not diagnosed yet.
2. Voice does not work. Claude Code `voice.mode` is "tap" (one tap starts, another stops and
   sends; confirmed by Seth). Y currently sends repeating spaces while held: must be one Space per
   press. Also likely missing `XDG_RUNTIME_DIR=/run/user/1000` (PipeWire) in the child env, because
   plugin_loader runs as root with a minimal env (`main.py` `_build_env`).
3. Keyboard (X), B hold exit, hint: not yet confirmed in Game Mode.

### Dev setup (verified by Seth)
- Claude runs from Seth's Windows PC over SSH inside tmux, so mode switches do not kill it.
- SteamOS sets logind `KillUserProcesses=True`: a tmux started inside SSH dies on disconnect.
  Start it outside the SSH session scope:
  `systemd-run --user --scope --unit=tmux-dev tmux new -d -s dev` then `tmux attach -t dev`.
  If the unit already exists, just `tmux attach -t dev`. Dies only if the Deck has no deck session
  at all (shutdown/reboot). Verified by Seth: survives SSH disconnect AND the switch to Game Mode.
- Resume: `cd ~/src/deck-terminal && claude --resume`.

### Debug tools
- Screenshot of Game Mode: `gamescopectl screenshot /abs/path.png`.
- CDP (Game Mode only): `podman run --rm --network=host -v ~/src/deck-terminal/scripts:/s:ro docker.io/library/node:lts node /s/cdp.mjs '<js expr>'`.
- `/dev/uinput` has an ACL granting deck rw: a virtual gamepad needs no sudo (to be built).


## Next steps
1. `scripts/vpad.py`: virtual gamepad over raw uinput ioctls (press/hold/tap buttons, sticks,
   triggers). Verify Steam reacts (screenshot). Fallback: CDP-dispatched events.
2. Find a Steam UI reload that needs no mode switch (CDP reload of SharedJSContext); verify.
3. Diagnose the offset with CDP: root `getBoundingClientRect`, ancestors' computed styles,
   whether `uncoverStacking` (`src/steam/chrome.ts`) applied, layout impact of the hidden TextField
   and hint (`src/terminal/TerminalPage.tsx`, `KeyboardBridge.tsx`). Fix, verify by screenshot.
4. Y = single Space per press (`src/input/controller.ts`); add `XDG_RUNTIME_DIR` /
   `DBUS_SESSION_BUS_ADDRESS` defaults to `_build_env` in `main.py` (needs sudo restart).
5. Verify keyboard at top + typing, B hold exit, hint, `tput cols; tput lines`, bars covered on
   entry (5 tries). Seth tests voice by speaking. Commit when verified.

## Backlog (requested by Seth, not implemented yet)
- **Keyboard position toggle (top/bottom), on the fly.** Today the Steam keyboard is pinned to the
  top (`src/steam/keyboard.ts`) and the terminal shrinks below it (`kbTop` in `TerminalPage.tsx`).
  Wanted: a button/keystroke to flip it between top and bottom while it is open, and remember the
  last position (persist in config, e.g. `keyboardPosition: "top" | "bottom"`) so the next open uses
  it. Bottom mode = remove the top-pin CSS and instead shrink the terminal from the bottom
  (inset by the keyboard height) so the prompt row stays visible above it.
- Quick-command wheel (L2 + left stick), R2 + right stick scroll, future terminal switching: see CLAUDE.md.
- Nerd Font bundling (p10k icons render as boxes), settings page, visual mapping editor.
- **Floating keyboard (Seth, follow-up to the position toggle):** the keyboard must float over the
  terminal and must NOT resize the terminal container (no `kbTop` shrink, no pty resize when it
  opens/closes). This replaces the interim "terminal shrinks below the keyboard" behavior added in
  `TerminalPage.tsx` (kbTop effect); remove it when implementing. Pairs with the top/bottom toggle.
- **X button redesign (Seth's proposal, supersedes "X toggles keyboard"):** X tap = Backspace;
  X held 1 s = open Steam keyboard at the last used position; X held + D-pad Up/Down = open it at
  top/bottom immediately and remember that position (persist `keyboardPosition`). While X is held the
  D-pad must not send arrows. Delays (X hold, B hold, repeat delay/interval) must be configurable in
  Settings (`xHoldMs`, `bHoldMs`). Implement together with the floating keyboard (no terminal resize).
  Code: `src/input/controller.ts` (X case, add hold timer like B), `KeyboardBridge.tsx` (position arg),
  `src/steam/keyboard.ts` (top/bottom CSS).
