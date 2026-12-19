# Deck Terminal — project notes for Claude

Decky Loader plugin: a controller-first, full-screen terminal for Steam Deck Game Mode (main use:
Claude Code from the couch). Original brief: `docs/SPEC.md` (partly superseded, see "Decisions").
Pending work: `docs/BACKLOG.md`. Verified Steam/Decky behaviour (input ids, scroll, tabs, debug tips): `docs/STEAM_FACTS.md`;
read it before touching input, scrolling or page stacking.

## Conventions
- Everything on disk (code, comments, docs, commit messages) is in English. UI strings go through `t()` in
  `src/i18n.ts` (EN source + ES).
- Host is SteamOS (read-only root, replaced on every system update). Do not modify `/usr` or `/etc`. Restarting
  `plugin_loader` needs sudo and kills all running terminals: ask the user to run it.
- Git: work on `develop` (never commit to `main`; it changes only through the release pull request, see
  `docs/RELEASING.md`). Commit locally at each verified milestone, never force-push, never rewrite pushed history. Push only
  when the maintainer asks. Remote `origin` = `Sethndd/deck-terminal`.
- Never use hashed Steam class names directly: resolve through `classMap` / `resolveClasses()`. Since Decky 4.0 that is not
  enough (modules are missing from `classMap`): for Steam internals prefer structure (React fiber props) or literal,
  unhashed class names, and add a check to `scripts/test-keyboard.sh`. See `docs/STEAM_FACTS.md`.
- Do not copy code from the original Decky Terminal plugin; it was inspiration only.
- Never commit secrets; `.gitignore` excludes `node_modules/`, `dist/`, `*.map`.
- Personal or machine-specific instructions (identity, language, workflow) belong in `CLAUDE.local.md`
  (gitignored, not part of the project).

## Architecture (where things live)
- `main.py` — backend: PTY sessions over vendored `py_modules/ptyprocess`, `loop.add_reader`, 512 KB raw ring
  buffer, OSC title, config file (`~/homebrew/settings/deck-terminal/config.json`, deep-merge `append_config`).
  Env gets `XDG_RUNTIME_DIR`/`DBUS_SESSION_BUS_ADDRESS`/`PULSE_SERVER` (needed for Claude Code voice).
- `src/index.tsx` — plugin entry, QAM panel (Add/Settings card, terminal list: Y + D-pad reorders, a restart button on exited
  terminals), routes (`/deck-terminal/terminals/:id`, `/settings`),
  `__deckTerminal` debug handle (`add`, `close` (soft), `destroy` (immediate), `list`, `closed`, `clearAll`, `setConfig`, `openSettings`, `sessions`, `trace`, `debug`).
- `src/terminal/` — `store.ts` (xterm instances kept alive per id), `TerminalPage.tsx` (full-screen page),
  `KeyboardBridge.tsx` (Steam keyboard + physical keys), `Wheel.tsx` (the wheel drawing; `wheelShowType` adds the entry type under each label), `ExitHint.tsx`, `Tutorial.tsx`,
  `scroll.ts` (buffer-aware scrolling), `tabs.ts` + `TabStrip.tsx` (switch/close terminals, Settings tab, `getOrderedTerminals()`),
  `orderLogic.ts` (pure helpers for the user's terminal order, config `terminalOrder`).
- `src/input/` — `controller.ts` (data-driven: tap/hold bindings, wheel, scroll mode, keyboard chord, raw
  D-pad channel), `keys.ts` (DOM key -> bytes), `buttons.ts` (button ids).
- `src/actions.ts` (action registry), `src/bindings.ts` (defaults + resolve + glyph tokens),
  `src/quickCommands.ts` (wheels: named sets of 8 slots, on/off + order, default wheels, Enter logic), `src/config.ts` (typed config, `setConfigValue`, `subscribeConfig`),
  `src/themes.ts`, `src/tutorial.ts` (the guide, grouped in sections).
- `src/ui/` — shared UI: `tokens.ts` (colors, sizes, layers), `Text.tsx`, `OverlayCard.tsx` (overlay positions), `Switch.tsx`,
  `icons.tsx`, `Glyph.tsx` (Deck glyphs in text via `[L2]` `[UP]` tokens).
- `src/settings/` — Settings window (SidebarNavigation): Terminal, Buttons, Quick commands, Help;
  `ButtonsSettings.tsx` is the Steam Deck drawing with every button's action around it, editable (A edits, Menu resets), scaled
  to the pane; `CommandsSettings.tsx` holds the wheel list (one-body rows: switch, touch handle, Y reorder, X on/off) and a
  detail view per wheel (slots editor: Y reorder, touch handle; the entry editor's label follows its content; name/duplicate/delete).
- `src/steam/` — `chrome.ts` (stacking override, injected CSS, class lookup), `keyboard.ts` (keyboard placement).
- `assets/DeckTerminalSymbols.woff2` — bundled icon fallback font (licenses in `THIRD_PARTY_LICENSES`).

## Build, install, test
- No node on the host. Build: `podman run --rm -v ~/src/deck-terminal:/src:Z -w /src docker.io/library/node:lts sh -c "npx --yes pnpm@latest build"`
  (typecheck: `npx --yes tsc --noEmit -p .` in the same container).
- Install: `scripts/install.sh` (copies dist, main.py, ptyprocess to `~/homebrew/plugins/deck-terminal`; Decky re-owns the
  top folder to root, but `dist/` and the files stay writable). Frontend change: reload the Steam UI with
  `scripts/cdp.sh 'setTimeout(()=>location.reload(),100)' SharedJSContext` (no mode switch needed).
  Backend (`main.py`) change: needs `sudo systemctl restart plugin_loader` (ask the user).
- Tests: `scripts/test-controls.sh` (17 checks, needs Game Mode + vpad; it calls `clearAll()`: do NOT run it while a real session is open), `python3 tests/backend_smoke.py`
  (host, fake `decky`), `scripts/test-kbexit.mjs`, `scripts/test-bstress.sh`, `scripts/test-keyboard.sh` (cursor + Steam keyboard; safe with live sessions, vpad needed; run after Steam/Decky updates).
  Chord bytes (host, in the node container): `podman run --rm -v ~/src/deck-terminal:/src:Z -w /src docker.io/library/node:lts npx --yes tsx tests/chords.test.ts`.
  Action table, guide sections, overlay positions and wheel ordering (same way, no Deck needed): `... npx --yes tsx tests/redesign.test.ts`.
- Logs: `journalctl -u plugin_loader`.

## Working loop in Game Mode
Tools for driving and inspecting the plugin on a real Deck (SteamOS, Game Mode running):
- Eyes: `scripts/shot.sh /abs/path.png` (sets `WAYLAND_DISPLAY=gamescope-0`). Inspect: `scripts/cdp.sh '<js>' [SharedJSContext]`
  (target default "Steam Big Picture Mode"; plugin code and its console logs live in `SharedJSContext`).
- Hands: `nohup setsid python3 scripts/vpad.py serve &` once, then `scripts/vpad.py tap A`, `hold B 1.3`,
  `seq "down X;wait 0.3;tap UP;up X"`, `trig L2 1`, `stick L 1 0`. Steam sees it as an Xbox 360 pad and it wakes the
  screensaver. The socket is `$XDG_RUNTIME_DIR/vpad.sock`. Keep the daemon off between sessions
  (only the one you started; a stale socket can be deleted).
  Steam's own virtual pad (`28de:11ff`, held by `steam`) is not ours: leave it.
- Open Quick Access with the pad: `scripts/vpad.py seq "down MODE;wait 0.4;tap A;wait 0.3;up MODE"` (Guide+A), then D-pad to the plug tab. Never send A while a terminal page with a live session is focused; switch to the Settings tab first.
- Stop the pad with `pkill -f "[v]pad.py serve"` (the bracket keeps pkill from matching its own shell command).
- Open a terminal without touching the UI: `scripts/cdp.sh @scripts/open-terminal.js SharedJSContext`.
- NEVER call the Decky API `connect()` from CDP: it hijacks the plugin's event routing (terminals stop updating).
- zsh gotcha: do not name shell variables `LINES`/`COLUMNS`.
- Developing over SSH: start tmux outside the SSH scope or logind (`KillUserProcesses=yes`) kills it on disconnect:
  `systemd-run --user --scope --unit=tmux-dev tmux new -d -s dev`, then `tmux attach -t dev`.

## Steam / Decky facts (verified)
- Plugin JS runs in `SharedJSContext`; the page renders in the "Steam Big Picture Mode" window = another
  `document`/`window`. Inject CSS, add listeners, ResizeObserver, timers and `open()` xterm using the
  element's own `ownerDocument.defaultView`, never the global `document`/`window`.
- Our fixed page is covered by Steam's route wrapper `transform`/`animation`; `uncoverStacking()` overrides
  them while mounted. It MUST be released before leaving (`releaseChromeRef`), otherwise Steam never unmounts the
  page on exit (route changes but the page stays on screen). Exit also hides the page after 1.8 s as a last resort.
- Gamepad focus != DOM focus. Keep the hidden keyboard `TextField` mounted only while the keyboard is open
  (otherwise Steam focuses it and our buttons stop). Detect keyboard close by Steam's `VirtualKeyboardVisible` class going away
  (B closes it without blurring the field).
- Focusable `onButtonDown` drops the 2nd direction of a D-pad chord; the raw channel
  `SteamClient.Input.RegisterForControllerInputMessages` reports every input (ids in `docs/STEAM_FACTS.md`).
- xterm counts emoji as one cell (Unicode 6) while TUIs such as Claude Code lay them out as two: each terminal loads the Unicode 11
  addon and activates it (`store.ts`), otherwise status lines with emoji drift and leave garbage when redrawn.
- Left stick = D-pad events (cardinals only). Right stick and rear grips never reach plugins.
- Steam's window is 1067 x 667 CSS px (1280 x 800 on screen, devicePixelRatio 1.2): measure and lay out in CSS px, not screen px.
  CSS `zoom` is ignored; scale with `transform` inside a box of the scaled size.
- Steam's spatial nav only moves along one axis in absolute layouts. The old full-screen button editor needed an explicit
  focus graph for that; it was replaced by a plain list (see `docs/BACKLOG.md` history in `git log`).

## Decisions
- Name Deck Terminal, id `deck-terminal`, MIT license (confirm before a public release).
- One "Add Terminal" button; default command configurable (empty = login shell).
- Controls are bindings (`bindings` in config; tap + optional hold per button; hold time global `holdMs`).
  Defaults: A Enter; B double-tap Esc (`escDoubleTap`, on by default: one tap does nothing, two within 450 ms send Esc; off = single tap) / hold exit; X tap Backspace / hold keyboard (X held + D-pad Up/Down = top/bottom,
  remembered in `keyboardPosition`); Y Space (single, Claude Code voice is tap mode); L1 Tab; R1 = Shift (modifier), held alone for the hold time it repeats Ctrl+W (delete word, every 150 ms); Menu tap paste / hold copy (toast);
  L2 hold = quick-command wheel (D-pad/left stick picks, release sends, X does the opposite of the Enter setting once, L1/R1 flip wheels, B cancels; wheels live in config `wheels`, Enter default in `quickCommandsSubmit`);
  R2 hold + D-pad = scroll (Left/Right = top/bottom), R2 + L1/R1 = switch terminal, R2 + X = close it (soft: destroyed after `closeUndoSeconds`, default 10 s; the toast lasts as long), R2 + B = restore the last closed; View Ctrl+C; D-pad arrows. A hold action that repeats by nature (`repeat` in `actions.ts`) starts after `repeatDelay` and repeats until release; a Shift button's hold runs only when held alone.
- The keyboard floats over the terminal and never resizes it.
- Font: user-installed `MesloLGS NF` first, DejaVu Sans Mono, then the bundled symbols subset.
