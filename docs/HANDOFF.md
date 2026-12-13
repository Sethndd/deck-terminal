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

## Done since the first handoff
- Page lives in another document than the plugin JS (SharedJSContext): all styles/timers/listeners use
  the page's own document/window (fixed the blank/offset terminal).
- Steam keyboard: hidden field mounted only while open; close detected via the keyboard container;
  floats top/bottom without resizing the terminal; X tap = Backspace, X hold = open at last position,
  X + D-pad Up/Down = open top/bottom (remembered in `keyboardPosition`). Delays: `xHoldMs`, `bHoldMs`
  in config.json (no Settings UI yet).
- B hold exit hardened (restartable timer, page-window timers, fallback to /library/home).
- Voice works (backend sets XDG_RUNTIME_DIR / DBUS / PULSE_SERVER; Y = single Space).
- Test tooling: `scripts/vpad.py` (virtual pad; start with `nohup setsid python3 scripts/vpad.py serve &`),
  `scripts/cdp.sh`, `scripts/shot.sh`, `scripts/test-bhold.sh`, `__deckTerminal.{add,clearAll,sessions}`.
  Never call the Decky API `connect()` from CDP: it hijacks the plugin's event routing.

## Verified input facts (Game Mode, virtual pad)
- Reach the page's onButtonDown/Up: A B X Y, L1 R1, **L2 (7), R2 (8)**, **L3 (15), R3 (16)**, **View (13), Menu (14)**, D-pad.
- Left stick arrives as D-pad button events (no axis). Right stick did NOT arrive at all via these events;
  `navigator.getGamepads()` is empty. Raw sticks would need `SteamClient.Input` (untested).
- So the controls use trigger + D-pad chords: **R2 + D-pad** = scroll (Up/Down 3 lines with repeat,
  Left = top, Right = bottom; implemented). **L2 + D-pad** is reserved for the quick-command wheel (M4).
- Console logs from plugin code appear in the SharedJSContext target, not in the page target.

## Raw controller channel (verified with the virtual pad)
`SteamClient.Input.RegisterForControllerInputMessages((controller, sourceId, pressed) => ...)` reports every
physical input independently, unlike Focusable `onButtonDown` (which drops the 2nd direction of a D-pad
chord). Ids: A0 B1 X2 Y3, D-pad Up/Down/Left/Right 20/21/22/23, L3 25, L2 28, R2 29, L1 30, R1 31,
View 35, Menu 36, R3 41. Left stick = the same ids 20-23 (cardinals only; a diagonal at 0.8/0.8 produced
nothing, 1.0 on one axis works). Right stick: no events at all. `RegisterForControllerAnalogInputMessages`
only delivers source 47 (gyro-like, constant stream), not sticks.
Used by `controller.feedRaw` so the wheel gets D-pad diagonals (L2 + Up + Right = NE). Whether a real
Deck stick diagonal produces two ids depends on Steam's conversion: to be checked on hardware.

## Settings UI (new)
Route `/deck-terminal/settings` (panel button "Settings"): Steam-style `SidebarNavigation` with Terminal
(appearance + behavior + layout, applied live to open terminals), Buttons (placeholder, next) and
Quick commands (list per wheel page + modal editor: label/type/text/key, move, delete, reset).
Strings go through `t()` (`src/i18n.ts`, EN source + ES). Default font is `'MesloLGS NF', 'DejaVu Sans Mono'`:
Steam's browser sees user-installed fonts, so Nerd Font icons work on this Deck. For other Decks the plugin
bundles `assets/DeckTerminalSymbols.woff2` (279 KB): a subset of Nerd Fonts Symbols Only v3.5.1 limited to the
permissively licensed sets (Powerline, Octicons, Devicons, Seti, Font Awesome; attribution in
THIRD_PARTY_LICENSES). It is inlined by rollup (`inlineWoff2` in rollup.config.js), injected as an @font-face
into the page document and listed last in every font stack. The installed MesloLGS NF was NOT bundled (license
text not in the files). To regenerate the subset: run scripts/subset-symbols.mjs (instructions in its header).

## First-run guide
`tutorialSeen` (config) false -> `src/terminal/Tutorial.tsx` card over the terminal on open (text built from the
current bindings in `src/tutorial.ts`, glyphs via `src/ui/Glyph.tsx` tokens like `[L2]` `[UP]` `[DPAD]`); A dismisses
it and nothing else reaches the terminal meanwhile. Replay: Settings > Help. `TerminalPage` reads the current
terminal through `live` (a ref) because the page instance can be reused for another terminal id.

## Backlog
- **Localization** (Seth's idea): Decky has no plugin i18n. Plan: `src/i18n.ts` with `t(key)`, English as the
  source language and Spanish as the second one, language taken from Steam's UI language (the page URL has
  `LANGUAGE=english`). Use `t()` from the start in the Settings pages.
- M4 wheel: Settings list editor for `quickCommands` (add/edit/reorder/delete); currently edited in config.json.
- Wheel with a real stick: confirm diagonals on hardware; if not, consider 4-way stick + L1/R1 rings.
- (resolved) B hold sometimes did not leave: our `animation: none` override of Steam's page wrapper stalled
  Steam's exit transition, so the route changed but the page stayed mounted. `exit` now releases the
  override first and hides the page if it is still mounted after 1.8 s. Tests: `scripts/test-controls.sh`
  (13 checks), `scripts/test-kbexit.mjs`.
- M3 leftovers: scroll speed setting; optional right-stick/axis support via SteamClient.Input.
- M4: quick-command wheel (L2 + left stick). M5: visual mapping editor.
- M6: Settings page (xHoldMs, bHoldMs, repeat, hint position, font), Nerd Font bundling (p10k icons
  render as boxes), README/THIRD_PARTY_LICENSES.
- Verify: exit hint pill visually, physical keyboard, Claude Code inside the terminal, bars covered
  on every entry.
