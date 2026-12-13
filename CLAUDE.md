# Deck Terminal — project notes for Claude

Decky Loader plugin: a controller-first, full-screen terminal for Steam Deck Game Mode
(main use: Claude Code from the couch). Source of truth: `docs/SPEC.md` (the controls section is
superseded by the "Controls redesign" below).

## Language and conventions
- Chat with Seth in Mexican Spanish (neutral); everything on disk (code, comments, docs) in English.
- Host is SteamOS (read-only root). Never touch /usr or /etc. `sudo` needs Seth's approval each time.
  Restarting `plugin_loader` needs sudo and kills all running terminals.
- Commit locally at each verified milestone with a descriptive message. No remote, no push, never
  force-push. Git identity is repo-local: `Seth Díaz <33437473+Sethndd@users.noreply.github.com>` (GitHub noreply address,
  so commits link to the account without exposing the real email). Remote: private repo `Sethndd/deck-terminal` (SSH).
- Never use hashed Steam class names directly: resolve through `classMap` from `@decky/ui`.
- Do not copy code from the old fork (`~/src/decky-terminal`); it is reference only.

## Decisions
- Name: Deck Terminal, plugin id `deck-terminal`, route `/deck-terminal/terminals/:id`.
- One "Add Terminal" button; the default command is configurable (default: login shell).
- Bundle a Nerd Font (OFL) via `@font-face`; verify its license text from the package itself.
- License: MIT (assumed, confirm before any public release). Third parties: xterm.js (MIT),
  ptyprocess (ISC, vendored in `py_modules/` with its LICENSE). Keep THIRD_PARTY_LICENSES updated.
- Controls redesign: **L2 held + left stick = radial quick-command wheel** (release L2 runs the
  entry, centered stick cancels, X inserts without Enter). **R2 held + right stick = scroll** (sticks do not reach the page: implemented as R2 + D-pad).
  Fallback if stick axes do not reach the page: trigger + D-pad. Wheel config is a simple list
  editor in Settings (`quickCommands` in config.json). Future: R2 + stick switches terminals.
- Other mappings as in SPEC: D-pad arrows, A Enter, B tap Esc / hold 1 s exit, X Steam keyboard
  (top of screen), Y Space held, L1 Tab, R1 Backspace.

## Build and deploy
- No node on the host. Build:
  `podman run --rm -v ~/src/deck-terminal:/src:Z -w /src docker.io/library/node:lts sh -c "npx --yes pnpm@latest build"`
- Install dir: `~/homebrew/plugins/deck-terminal` (root-owned parent; first install needs sudo).
- Frontend-only change: back up `dist/index.js`, copy the new one, switch Desktop Mode and back to
  Game Mode. Backend (Python) change: `sudo systemctl restart plugin_loader` (ask Seth first).
- Logs: `journalctl -u plugin_loader`.

## Debugging in Game Mode
- CDP at `http://localhost:8080/json`; target "Steam Big Picture Mode" / `SharedJSContext`. Run
  `Runtime.evaluate` via a small node script in `podman run --rm --network=host -v <dir>:/s:ro
  docker.io/library/node:lts node /s/x.js`. Only exists while in Game Mode.
- Full-screen capture: `gamescopectl screenshot /abs/path.png`.
- Steam UI sources: `~/.local/share/Steam/steamui/*.js`, `css/*.css`.

## Steam facts (verified, see SPEC section 7)
- Plugin page wrapper keeps a `transform` for ~10-20 s, trapping z-index; Steam top/bottom bars
  (z 6000/7000) stay on top. Portal into `.BasicUI.GamepadMode` gave a black screen (undiagnosed).
- Gamepad focus is separate from DOM focus: Focusable + autoFocus + `navRef.TakeFocus()`.
- Keep DOM focus on the hidden input while Steam's keyboard is open, or it closes.
- Suppress the global FocusRing (`noFocusRing` + runtime-resolved CSS).

## Status
- [x] M1 backend + full-screen page (verified in Game Mode)
- [x] M2 on-screen keyboard (X tap/hold/chord, floating); physical keyboard untested
- [~] M3 controller mapping, B exit, hint, R2 + D-pad scroll (done); stick axes unavailable
- [~] M4 quick-command wheel (L2 + D-pad/left stick, 3 default pages; no Settings editor yet)
- [x] M5 visual mapping editor (route /deck-terminal/buttons; explicit focus graph; tap/hold bindings)
- [~] M6 polish and settings (Settings window, i18n, bundled icon font, first-run guide done; README and translating action names pending)

See `docs/HANDOFF.md` for the current state, known bugs and next steps.
