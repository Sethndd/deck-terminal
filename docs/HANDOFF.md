# Deck Terminal — handoff (updated 2026-12-12)

Read `CLAUDE.md` first (conventions, architecture map, dev loop, hard-won Steam facts). This file is the
state of the work and what is left.

## State
- Repo `~/src/deck-terminal` (branch `main`), pushed to the private GitHub repo `Sethndd/deck-terminal`
  (first push 2026-12-12). History was rewritten once, before that push, to use the GitHub noreply identity.
- Installed in `~/homebrew/plugins/deck-terminal` and identical to the latest build (`dist/index.js`).
  Decky loads it as "Deck Terminal v0.1.0". The old fork `deck-controller-terminal` is still installed, untouched.
- Uninstall: `sudo rm -rf ~/homebrew/plugins/deck-terminal && sudo systemctl restart plugin_loader`.
- The virtual-pad daemon (`scripts/vpad.py serve`) is OFF (stopped 2026-12-12 at Seth's request). Start it again when
  development resumes: `nohup setsid python3 scripts/vpad.py serve > /dev/null 2>&1 &`.
- `~/homebrew/settings/deck-terminal/config.json` holds Seth's settings plus leftovers from tests
  (explicit default `bindings` for Y and L1, `tutorialSeen: false` so the guide shows on his next open).
  The backend deep-merges dicts, so removed keys never disappear; write explicit values (see `resetBinding`).

## Done (all verified in Game Mode with screenshots + `scripts/test-controls.sh`, 17/17)
- Backend PTY (ptyprocess), 512 KB replay buffer, title, resize, exit codes, voice-ready env (smoke test on host).
- Full-screen terminal page covering Steam's bars, persistent xterm per terminal, correct sizing.
- Steam on-screen keyboard (floating, top/bottom, remembered), physical keyboard translation (untested on hardware).
- Data-driven controller: tap/hold bindings per button, global hold time, repeat, R2 + D-pad scroll,
  L2 quick-command wheel (8 slots, pages, insert-only), X chord for keyboard position, B hold exit + hint.
- Settings window (Decky panel > Settings): Terminal (fonts, size, theme, cursor, scrollback, behavior, layout; applied
  live), Buttons (full-screen Steam-style layout editor: `/deck-terminal/buttons`), Quick commands (wheel preview +
  editor), Help (current controls + replay of the first-run guide). EN/ES strings.
- First-run quick guide with Deck glyphs; bundled icon font subset (Nerd Fonts Symbols, licenses in
  `THIRD_PARTY_LICENSES`); `assets/` regeneration via `scripts/subset-symbols.mjs`.

## Verified input facts (virtual Xbox-360-style pad)
- Reach `onButtonDown/Up`: A B X Y, L1 R1, L2 (7) R2 (8), L3 (15) R3 (16), View (13) Menu (14), D-pad.
  Left stick = D-pad events (cardinals); right stick and rear grips L4/L5/R4/R5 do not arrive. `navigator.getGamepads()` is empty.
- Raw channel `SteamClient.Input.RegisterForControllerInputMessages((controller, sourceId, pressed) => ...)`:
  A0 B1 X2 Y3, D-pad Up/Down/Left/Right 20/21/22/23, L3 25, L2 28, R2 29, L1 30, R1 31, View 35, Menu 36, R3 41.
  It reports D-pad chords (diagonals), which Focusable events do not. A virtual stick diagonal at 0.8/0.8 produced no
  event (1.0 on one axis does): real-Deck stick diagonals for the wheel are unverified.
  `RegisterForControllerAnalogInputMessages` only streams source 47 (gyro-like), never sticks.

- Scrolling in full-screen apps: Claude Code runs in the xterm *alternate* buffer (no scrollback) with mouse tracking
  `any`, so `scrollLines` does nothing there. `src/terminal/scroll.ts` sends synthetic wheel events to `.xterm-screen`
  in the alternate buffer (xterm encodes them as mouse reports / arrow keys); the page must be mounted, otherwise the
  coordinates come out as NaN. Verified 2026-12-14: R2 + Up scrolls the chat, R2 + Right returns to the bottom.
  "Top" in the alternate buffer is a 300-line wheel burst (heuristic).

- Tabs (2026-12-14): `src/terminal/tabs.ts`. R2 held + L1/R1 = previous/next tab (also bindable as actions `tab_prev`/`tab_next`).
  Order = optional Settings tab (config `settingsTab`, default on) then terminals in backend creation order; no wrap-around. R1 on the last tab opens a new terminal
  (config `newTerminalOnRight`, default on, "+" in the strip; `addTerminal()` in tabs.ts is shared with the panel button).
  On the Settings page the chord comes from the raw channel (`useSettingsTab.ts`, R2 29, L1 30, R1 31). Leaving the terminal page
  for Settings releases the stacking override first. `closeTerminal(id)` (panel ✕, `__deckTerminal.close`) moves to the previous
  terminal (else next, else leaves to Steam) before destroying the session: closing the active one used to leave a black screen.
  R2 can stay held while switching several tabs: the plugin-wide raw state (`src/input/raw.ts`, started in `index.tsx`) is the ground truth and
  `controller.syncHeld()` re-applies scroll mode after each page remount. Verified with the virtual pad (terminal <-> terminal <-> Settings, close active). NOT run: `scripts/test-controls.sh` (it calls
  `clearAll()`, which kills every open terminal including a live Claude Code session).

- Scroll fix #2 (2026-12-14): after a Steam UI reload xterm is rebuilt from the last 512 KB of the backend ring buffer, which can
  miss the app's "enter alternate screen" sequence: xterm then reads `buffer.active.type === "normal"` (no scrollback) while Claude Code
  still draws full-screen with mouse tracking on. `scroll.ts` therefore sends wheel events whenever `mouseTrackingMode !== "none"`.
  Known root cause left open: the replay does not restore terminal modes (alt screen); idea: have the backend remember the last
  `?1049h/l` (and mouse modes) and prepend them to the replay. Dev gotcha: after a UI reload `__deckTerminal.sessions` is empty
  until a page opens a terminal; never navigate by `sessions.keys().pop()` (it created a ghost `undefined` session once).

## Backlog / ideas (none started unless noted)
1. **Public release.** README, attributions (`THIRD_PARTY_LICENSES`) and package metadata are done (2026-12-14). Left: screenshots
   in the README, confirm the MIT license, `plugin.json` image, versioning, Decky store layout, then make the repo public.
2. **Translate action names** (`src/actions.ts` labels, wheel overlay text, ExitHint, steam-keyboard strings) to ES via `t()`.
3. **Verify on hardware / not yet tested:** physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), exit hint pill visually, wheel diagonals with a real stick,
   bars covered on every entry (5 tries), `tput cols; tput lines` vs visible grid.
4. Terminal reordering in the panel (switching itself is done, see "Tabs").
5. Right-stick scroll or raw sticks: only if a Steam API exposes them (see raw channel notes).
6. Quick commands: richer entry types (multi-line, run in a new terminal), import/export; per-slot icons.
7. Settings polish: restore-all button, keyboard-open delay, per-terminal command presets (e.g. "Claude Code" shortcut button).
8. Backend restart/respawn button for an exited terminal in the panel (A restarts it inside the page today).
9. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).

## Debug cheatsheet
- Page state: `scripts/cdp.sh '(()=>{const s=[...__deckTerminal.sessions.values()].pop(); return {x:s.term.buffer.active.cursorX,rows:s.term.rows}})()' SharedJSContext`
- Recent button events: `__deckTerminal.trace` (ring buffer, SharedJSContext); verbose logs: `__deckTerminal.debug=true` + `scripts/cdp-log.mjs`.
- If the page ever covers Steam after leaving: the override release in `exit` failed; check `releaseChromeRef` and
  the 1.8 s hide fallback in `TerminalPage.tsx`.
- Failure-driven history worth remembering: styles injected in the wrong document (blank terminal), hidden TextField
  stealing gamepad focus, Steam consuming the B that closes the keyboard, `animation: none` stalling Steam's page unmount.
