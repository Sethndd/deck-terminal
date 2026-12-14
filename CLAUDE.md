# Deck Terminal — project notes for Claude

Decky Loader plugin: a controller-first, full-screen terminal for Steam Deck Game Mode (main use:
Claude Code from the couch). Original brief: `docs/SPEC.md` (partly superseded, see "Decisions").
Current state, verified facts and backlog: `docs/HANDOFF.md` (read it right after this file).

## Language and conventions
- Chat with Seth in Mexican Spanish (neutral register, no slang); everything on disk (code, comments,
  docs, commit messages) in English. UI strings go through `t()` in `src/i18n.ts` (EN source + ES).
- Host is SteamOS (read-only root). Never touch /usr or /etc. `sudo` needs Seth's approval each time and
  Claude cannot type passwords: give him the command. Restarting `plugin_loader` needs sudo and kills all
  running terminals.
- Git: commit locally at each verified milestone. Identity is repo-local:
  `Seth Díaz <33437473+Sethndd@users.noreply.github.com>` (GitHub noreply: links to his account without
  exposing his real email). Remote `origin` = private repo `Sethndd/deck-terminal` (SSH, `gh` is logged in).
  Push only when Seth asks; never force-push; never rewrite pushed history. End commit messages with the
  Co-Authored-By / Claude-Session trailers from the session's attribution reminder.
- Never use hashed Steam class names directly: resolve through `classMap` / `resolveClasses()`.
- Do not copy code from the old fork (`~/src/decky-terminal`); it is reference only.
- Never publish secrets; `.gitignore` excludes `node_modules/`, `dist/`, `*.map`.

## Architecture (where things live)
- `main.py` — backend: PTY sessions over vendored `py_modules/ptyprocess`, `loop.add_reader`, 512 KB raw ring
  buffer, OSC title, config file (`~/homebrew/settings/deck-terminal/config.json`, deep-merge `append_config`).
  Env gets `XDG_RUNTIME_DIR`/`DBUS_SESSION_BUS_ADDRESS`/`PULSE_SERVER` (needed for Claude Code voice).
- `src/index.tsx` — plugin entry, QAM panel, routes (`/deck-terminal/terminals/:id`, `/settings`, `/buttons`),
  `__deckTerminal` debug handle (`add`, `clearAll`, `setConfig`, `sessions`, `trace`, `debug`).
- `src/terminal/` — `store.ts` (xterm instances kept alive per id), `TerminalPage.tsx` (full-screen page),
  `KeyboardBridge.tsx` (Steam keyboard + physical keys), `Wheel.tsx`, `ExitHint.tsx`, `Tutorial.tsx`,
  `scroll.ts` (buffer-aware scrolling), `tabs.ts` + `TabStrip.tsx` (switch/close terminals, Settings tab).
- `src/input/` — `controller.ts` (data-driven: tap/hold bindings, wheel, scroll mode, keyboard chord, raw
  D-pad channel), `keys.ts` (DOM key -> bytes), `buttons.ts` (button ids).
- `src/actions.ts` (action registry), `src/bindings.ts` (defaults + resolve + glyph tokens),
  `src/quickCommands.ts` (wheel entries), `src/config.ts` (typed config, `setConfigValue`, `subscribeConfig`),
  `src/themes.ts`, `src/tutorial.ts`, `src/ui/Glyph.tsx` (Deck glyphs in text via `[L2]` `[UP]` tokens).
- `src/settings/` — Settings window (SidebarNavigation): Terminal, Buttons, Quick commands, Help;
  `ButtonsEditor.tsx` is the full-screen Steam-style layout editor.
- `src/steam/` — `chrome.ts` (stacking override, injected CSS, class lookup), `keyboard.ts` (keyboard placement).
- `assets/DeckTerminalSymbols.woff2` — bundled icon fallback font (licenses in `THIRD_PARTY_LICENSES`).

## Build, install, test
- No node on the host. Build: `podman run --rm -v ~/src/deck-terminal:/src:Z -w /src docker.io/library/node:lts sh -c "npx --yes pnpm@latest build"`
  (typecheck: `npx --yes tsc --noEmit -p .` in the same container).
- Install: `scripts/install.sh` (copies dist, main.py, ptyprocess to `~/homebrew/plugins/deck-terminal`; Decky re-owns the
  top folder to root, but `dist/` and the files stay writable). Frontend change: reload the Steam UI with
  `scripts/cdp.sh 'setTimeout(()=>location.reload(),100)' SharedJSContext` (no mode switch needed).
  Backend (`main.py`) change: needs `sudo systemctl restart plugin_loader` (ask Seth).
- Tests: `scripts/test-controls.sh` (17 checks, needs Game Mode + vpad; it calls `clearAll()`: do NOT run it while a real session such as Claude Code is open), `python3 tests/backend_smoke.py`
  (host, fake `decky`), `scripts/test-kbexit.mjs`, `scripts/test-bstress.sh`.
- Logs: `journalctl -u plugin_loader`.

## Working loop in Game Mode (Claude runs from Seth's PC over SSH inside tmux)
- tmux must be started outside the SSH scope (logind `KillUserProcesses=True`):
  `systemd-run --user --scope --unit=tmux-dev tmux new -d -s dev`, then `tmux attach -t dev`; resume with `claude --resume`.
- Eyes: `scripts/shot.sh /abs/path.png` (sets `WAYLAND_DISPLAY=gamescope-0`). Inspect: `scripts/cdp.sh '<js>' [SharedJSContext]`
  (target default "Steam Big Picture Mode"; plugin code and its console logs live in `SharedJSContext`).
- Hands: `nohup setsid python3 scripts/vpad.py serve &` once, then `scripts/vpad.py tap A`, `hold B 1.3`,
  `seq "down X;wait 0.3;tap UP;up X"`, `trig L2 1`, `stick L 1 0`. Steam sees it as an Xbox 360 pad and it wakes the
  screensaver. Stop the daemon when done (`pkill -f "vpad.py serve"`, only the one we started).
- Seth's rule: the virtual pad stays OFF between development sessions. Start it when resuming development and
  stop it when done (it is a uinput device only while the daemon runs; a stale `/run/user/1000/vpad.sock` can be deleted).
  Steam's own virtual pad (`28de:11ff`, held by `steam`) is not ours: leave it.
- Open a terminal without touching the UI: `scripts/cdp.sh @scripts/open-terminal.js SharedJSContext`.
- NEVER call the Decky API `connect()` from CDP: it hijacks the plugin's event routing (terminals stop updating).
- zsh gotcha: do not name shell variables `LINES`/`COLUMNS`.

## Steam / Decky facts (verified)
- Plugin JS runs in `SharedJSContext`; the page renders in the "Steam Big Picture Mode" window = another
  `document`/`window`. Inject CSS, add listeners, ResizeObserver, timers and `open()` xterm using the
  element's own `ownerDocument.defaultView`, never the global `document`/`window`.
- Our fixed page is covered by Steam's route wrapper `transform`/`animation`; `uncoverStacking()` overrides
  them while mounted. It MUST be released before leaving (`releaseChromeRef`), otherwise Steam never unmounts the
  page on exit (route changes but the page stays on screen). Exit also hides the page after 1.8 s as a last resort.
- Gamepad focus != DOM focus. Keep the hidden keyboard `TextField` mounted only while the keyboard is open
  (otherwise Steam focuses it and our buttons stop). Detect keyboard close by the container disappearing
  (B closes it without blurring the field).
- Focusable `onButtonDown` drops the 2nd direction of a D-pad chord; the raw channel
  `SteamClient.Input.RegisterForControllerInputMessages` reports every input (ids in HANDOFF).
- Left stick = D-pad events (cardinals only). Right stick and rear grips never reach plugins.
- Steam's own layout screens use fixed coordinates for exact leader lines; Steam's spatial nav only moves along
  one axis in absolute layouts, so `ButtonsEditor` routes D-pad moves through an explicit focus graph.

## Decisions
- Name Deck Terminal, id `deck-terminal`, MIT license (confirm before a public release).
- One "Add Terminal" button; default command configurable (empty = login shell).
- Controls are bindings (`bindings` in config; tap + optional hold per button; hold time global `holdMs`).
  Defaults: A Enter; B tap Esc / hold exit; X tap Backspace / hold keyboard (X held + D-pad Up/Down = top/bottom,
  remembered in `keyboardPosition`); Y Space (single, Claude Code voice is tap mode); L1 Tab; R1 Backspace (repeat);
  L2 hold = quick-command wheel (D-pad/left stick picks, release runs, X insert-only, L1/R1 pages, B cancels);
  R2 hold + D-pad = scroll (Left/Right = top/bottom); View Ctrl+C; Menu Shift+Tab; D-pad arrows.
- The keyboard floats over the terminal and never resizes it.
- Font: user-installed `MesloLGS NF` first, DejaVu Sans Mono, then the bundled symbols subset.

## Status
M1 terminal, M2 keyboards, M3 controls, M4 wheel, M5 button editor, M6 settings/i18n/font/tutorial: done and
verified in Game Mode (17/17 controller tests). Open items live in `docs/HANDOFF.md` (backlog).
