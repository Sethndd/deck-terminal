# Steam / Decky facts

Verified behaviour of Steam's UI and Decky that the plugin depends on. Reference material, not a status report:
update an entry when a Steam update changes it. General Steam/Decky rules live in `CLAUDE.md`.

## Controller input (verified with a virtual Xbox-360-style pad)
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
  Order = optional Settings tab (config `settingsTab`, default on) then the terminals in the user's order (config `terminalOrder`, arranged in the panel with Y + D-pad; terminals not listed, e.g. new ones, go last in backend creation order; see `getOrderedTerminals` in tabs.ts); no wrap-around. R1 on the last tab opens a new terminal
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

## Settings UI behaviour (2026-12-14, redesign work)
- A row-level `Focusable` `onButtonDown` receives Y (`Btn.Y`) and the D-pad; calling `preventDefault` + `stopPropagation` on D-pad
  Up/Down there keeps the focus on the row (used by the wheel reorder mode). `onCancelButton` replaces B's default for the whole
  subtree, so pass it only while a mode is active (picked-up wheel); otherwise B no longer leaves the page.
- A focused node that changes position in its list (re-sorted rows) loses the gamepad focus (the footer drops "A SELECT"). Call
  `navRef.current.TakeFocus()` after the move; the wheel list and the panel list do.
- DialogButton `onClick` runs on A even when a parent handles the same press: bubbling goes child to parent, so a parent cannot
  pre-empt it. To make A mean something else in a mode, branch inside the child's `onClick`.
- Quick Access opens on Quick Settings (gear) after a Steam UI reload, and otherwise sometimes on the last tab used (the Decky list
  or this plugin's panel); the Decky list also reorders its entries. To reach the plugin with the pad: Guide+A, Down x4, Right, Down
  to the Deck Terminal entry, A. Every step is a toggle or slider somewhere else: take a screenshot before each A.
- Synthetic `PointerEvent`s dispatched with `scripts/cdp.sh` in the default target ("Steam Big Picture Mode", where the page
  lives) reach React handlers; `setPointerCapture` throws for a synthetic pointer id, so guard it.
- After a Steam UI reload the page lands on the library, not on the route that was open.

- Ghost terminal page (2026-12-14, fixed 2026-12-18): a history entry can outlive its terminal (after a UI reload, or after a
  terminal was closed). The page then mounted, created a frontend-only session (the backend had none), stayed black and covered
  the next route because its stacking override was not released. Now `TerminalPage` asks the backend on mount and, when the id
  is unknown, releases the override, leaves to the library with a history *replace* and drops the frontend session on unmount.
- Navigation history (2026-12-18): `Navigation.Navigate` always **pushes**. Switching tabs that way piled up
  `library, t1, t2, t1, t3...`, so "leave to Steam" (`NavigateBack`) landed on another terminal, the 600 ms fallback pushed the
  library on top, and Steam's own B in the library went back into a terminal route again: a loop. Fix (`tabs.ts` `navigate()`):
  between plugin routes use the router history's `replace`; only the first entry from Steam pushes, so one back always returns
  to Steam. The history is `SteamUIStore.WindowStore.GamepadUIMainWindowInstance.m_history` (`location.pathname`, `length`,
  `push`, `replace`, `goBack`); read them over CDP to debug navigation (`length` must not grow while switching tabs).
  The "still on the page" fallbacks check the route (`onPluginRoute()`), not `isConnected`: the page component is re-used
  across terminal ids.

## Steam keyboard and class names (2026-12-18, Decky Loader 4.0.0, Steam Deck Stable build 1797451042)
- Steam's CSS class names are hashed and the new client no longer exports them by name: Decky 4.0's `classMap` has no
  `VirtualKeyboardContainer` and no `FocusRing`. A class looked up by name can silently disappear on any update; the
  symptom here was a keyboard that opened *under* our fixed page and was force-closed by the 3 s "never appeared" timer.
- Finding the keyboard (`src/steam/keyboard.ts`): its root is a gamepad-nav element whose React fiber carries
  `navID: "virtual keyboard"` (within ~4 fiber levels of the host `div`). Steam wraps it in a div with a blur backdrop;
  that wrapper (same rect as the keyboard, at most 2 children) is what we move (`[data-dt-kb]` + `position: fixed`).
  The keyboard is mounted only while open, so it is re-tagged on every opening.
- "Is it open": Steam toggles the literal class `VirtualKeyboardVisible` (not hashed) on a container while its
  `VirtualKeyboardManager` reports the keyboard as showing. That element exists and is `display: none` / 0 px: it is NOT the keyboard.
- `scripts/test-keyboard.sh` checks all of this on a real Deck; run it after every Steam or Decky update.
- xterm draws no cursor until `coreService.isCursorInitialized` is true (DOM focus or the alternate screen). Our xterm is never
  DOM-focused, so a plain shell had no cursor while Claude Code (alternate screen) did. `store.ts` sets it on open (internal
  field, guarded; xterm is pinned to 5.5.0 by `pnpm-lock.yaml`) and `cursorInactiveStyle` follows `cursorStyle`. Blinking needed the same trick (fixed 2026-12-18): the DOM renderer only adds `xterm-cursor-blink` (and the `.xterm-focus` rows class its CSS needs) while `_coreBrowserService.isFocused` is true, so `showCursor` overrides that getter and calls `_renderService.handleFocus()`; the "Cursor blink" setting now works live.

## Debug cheatsheet
- Page state: `scripts/cdp.sh '(()=>{const s=[...__deckTerminal.sessions.values()].pop(); return {x:s.term.buffer.active.cursorX,rows:s.term.rows}})()' SharedJSContext`
- Recent button events: `__deckTerminal.trace` (ring buffer, SharedJSContext); verbose logs: `__deckTerminal.debug=true` + `scripts/cdp-log.mjs`.
- If the page ever covers Steam after leaving: the override release in `exit` failed; check `releaseChromeRef` and
  the 1.8 s hide fallback in `TerminalPage.tsx`.
- Failure-driven history worth remembering: styles injected in the wrong document (blank terminal), hidden TextField
  stealing gamepad focus, Steam consuming the B that closes the keyboard, `animation: none` stalling Steam's page unmount.
- Decky UI typings: `Focusable` supports `autoFocus`, `onCancelButton` and `onCancelActionDescription` at runtime but its typings omit them (cast to `any`); `DialogButton` has no `autoFocus`. After a view swap inside Settings, focus falls back to the sidebar unless the new view's container has `autoFocus`. B on a Settings sub-view leaves Settings unless the view handles `onCancelButton`.
- Steam's footer glyphs (A/B/MENU) follow the last controller that sent input: the virtual Xbox 360 pad switches them to Xbox style until a real Deck button is pressed.
- The plugin panel in Quick Access does not refresh its terminal list while it is open; leave and re-enter it.
