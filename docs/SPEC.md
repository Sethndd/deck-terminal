> **Status (2026-12-14): historical brief.** Kept for context; the shipped behaviour is described in `README.md`, `CLAUDE.md`
> and `docs/STEAM_FACTS.md`. Superseded since it was written: quick commands are named wheels on L2 (not a palette), the
> mapping editor is the Steam Deck drawing inside Settings > Buttons (tap and hold bindings per button), terminals are tabs
> reordered from the panel, and the UI has an EN/ES layer. Milestone M1-M6 order below is no longer the plan.

> **To the Claude session receiving this:** this is the complete brief for a new project. Chat with
> the owner in their preferred language; write everything on disk in English. Start by reading the
> device state (Decky running, `podman` available, no node on the host), then ask the owner the open
> items of section 13 in ONE short message, then propose milestones before writing code. Suggested
> order: **M1** backend + full-screen terminal page that opens focused with the prompt visible and the
> Steam bars covered immediately (section 7 is the hard part); **M2** on-screen keyboard at the top
> with a rock-solid hidden-input path, plus physical keyboard; **M3** controller mapping, B tap/hold
> exit and the exit hint; **M4** quick commands palette; **M5** visual mapping editor; **M6** polish
> and settings. Prove each milestone in Game Mode with CDP and `gamescopectl screenshot` (section 10)
> before moving on; the owner tests by switching Desktop Mode and back. Do not guess Steam UI
> behavior: sections 7 and 10 list what is already verified.

# Spec: a controller-first full-screen terminal for Steam Deck Game Mode (Decky plugin)

Working title: **Deck Terminal** (name not final, see Open decisions).
This document is the full brief for a NEW project. Build it from scratch in a new repo
(suggested: `~/src/<name>`). It replaces a fork of Decky Terminal that we abandoned: do not copy
its frontend or backend (see section 9 for why). The owner explicitly wants something shaped to
his needs, not a patched third-party project.

## 1. Goal

A Decky Loader plugin that gives a real, comfortable terminal in Steam Deck **Game Mode**,
usable with the **controller only** (no keyboard, no touchscreen typing), full screen, with a
clean UI. The primary use case is running **Claude Code** (an interactive TUI) from the couch,
but it must be a proper general terminal (zsh, ssh, vim-class programs), not a toy.

The owner is a developer who uses terminals daily. "Functional terminal" is the bar:
correct sizing, colors, scrollback, key handling, no flicker, no stuck keys, no stolen focus.
Two needs come first after the basics: **frequently used commands within reach** (see 3.1) and
the option to **use a physical keyboard whenever one is available** (see section 6).
He may release the plugin publicly one day, so first-run behavior must be self-explanatory
(see the exit hint).

## 2. Environment (verified on the target device)

- Steam Deck, SteamOS 3.9.8 (Arch based, immutable root, read-only /usr; do not touch /usr or /etc).
- Decky Loader running as `plugin_loader.service`. Plugins in `~/homebrew/plugins/<name>`
  (folder owned by root; `dist/` may be writable by `deck`). Settings in
  `~/homebrew/settings/<name>/config.json`. Logs: `journalctl -u plugin_loader`.
- Screen 1280x800. Steam's Game Mode UI (CEF) viewport is about 1067x667 CSS px (scale 1.2).
- No `node`/`pnpm` on the host. Build in a container:
  `podman run --rm -v <proj>:/src:Z -w /src docker.io/library/node:lts sh -c "npx --yes pnpm@latest build"`.
- Default shell is zsh with powerlevel10k (needs a Nerd Font to render icons; see Open decisions).
- Host rules: user-level changes only; `sudo` needs the owner's approval each time (restarting
  `plugin_loader` needs sudo and kills all running terminals); never commit unless asked.
- UI strings and all files on disk are in English.

## 3. User experience, end to end

1. Open the Decky quick access menu, then the plugin panel. Panel has an **Add Terminal**
   button, a settings cog, and a list of active terminals (open / close each).
2. **Add Terminal opens the new terminal immediately**, full screen, already focused. Opening an
   existing terminal from the list also lands focused. The user never has to D-pad to "select"
   the terminal, and A must never hit Steam's search bar first.
3. The terminal is **full screen**: it covers Steam's top bar (clock, battery, avatar) and the
   bottom button-hint bar. This must be true from the first frame, not after 10-20 seconds
   (see section 7, a real bug we hit). Claude Code's status line on the bottom row must be fully
   visible. Insets are configurable (default 0/0).
4. The shell prompt must appear on open every time (the old fork often showed nothing until a
   resize). Size the pty correctly after the page finishes animating in.
5. **Exit**: tap B = send Escape (on release). **Hold B for 1 second = leave to Steam**
   (nothing is sent to the terminal). Steam+B is not possible (Steam consumes Steam-button chords).
6. **Exit hint** (a small pill drawn over the terminal): shown about 5 s after opening, shown again
   for about 3.5 s after a short B tap, and while B is held it reads "Keep holding B to exit..."
   with a progress bar filling over 1 s. Otherwise text: "Hold B for 1 second to exit" plus
   a smaller line "A quick tap of B sends Escape". **Position is configurable**: top-right
   (default), top-left, bottom-left, bottom-right, bottom-center, hidden. It must not cover the
   prompt by default. It may draw over the on-screen keyboard for its few seconds.
7. Terminals persist when you leave the page; coming back replays the buffer.

### 3.1 Quick commands (palette)

A controller-friendly list of saved commands, so the user rarely has to type.

- Opens with one button (proposal: **Menu/Start**, subject to the button verification in section 4;
  fallback L3 or R3) as an overlay above the terminal, over the keyboard layer rules of section 6.
  D-pad up/down moves, **A** inserts the entry and runs it, **X** inserts it without pressing Enter
  (so it can be edited with the keyboard first), **B** closes. Optional groups/headers.
- Two entry kinds: **text** (label, text, `submit` flag that appends Enter) and **keys** (a named key
  or sequence, for example Shift+Tab, Ctrl+C, Ctrl+D, Ctrl+L, Esc Esc, Home, End, PgUp, PgDn).
  Text is sent as typed input (bracketed paste only when the entry is multi-line and the app enabled it).
- Ship a sensible default set, all editable: Claude Code (`claude`, `claude --continue`,
  `claude --resume`, `/clear`, `/compact`, `/resume`, `/model`, `/help`, `/voice`) and shell
  (`ls -la`, `cd ~`, `git status`, `git diff`), plus the keys above.
- Add / edit / reorder / delete from the plugin settings (usable with the on-screen keyboard), and
  stored in `config.json` as a documented array so it can also be edited by file over SSH.
- The palette never steals focus permanently: closing it returns control to the terminal.

## 4. Controls

Default mapping (all editable). Button ids are the `GamepadButton` enum from `@decky/ui`
(OK=1 A, CANCEL=2 B, SECONDARY=3 X, OPTIONS=4 Y, L1=5, R1=6, L2=7, R2=8, D-pad 9-12,
SELECT=13 View, START=14 Menu, L3=15, R3=16, rear grips 23-26).

| Button | Default action |
|---|---|
| D-pad | Arrow keys, auto-repeat while held |
| A | Enter |
| B | tap = Escape on release, hold 1 s = back to Steam |
| X | Open Steam on-screen keyboard |
| Y | Space, held (repeats; up to 10 min) so Claude Code `/voice` push-to-talk works |
| L1 | Tab |
| R1 | Backspace, auto-repeat |
| L2 / R2 | Scroll scrollback up / down (3 lines per step, repeat) |
| View, Menu, L3, R3, rear grips (L4/L5/R4/R5) | Steam default / unbound until verified |

Available actions: nothing (swallow), Steam default (pass through), Enter, Escape, Backspace,
Space, arrows, Tab, Shift+Tab, Ctrl+C, scroll up/down, on-screen keyboard, "Escape (hold 1 s:
back to Steam)". Add more later (Ctrl+D, Ctrl+L, Home/End, PgUp/PgDn, custom byte sequence).
Auto-repeat: delay 400 ms, interval 33 ms, both configurable. Always stop repeats on blur,
page hide or unmount, and cap each hold (stuck-key safety net).

Unverified (must be tested early with a button-debug log): whether L2/R2, View, Menu, L3, R3
and the rear grips actually reach the page's `onButtonDown/Up`. Left-stick scroll was judged
unreliable because Steam treats the stick as D-pad in this context; re-check with
`navigator.getGamepads()` axes before giving up. Provide a "Log button presses" debug toggle.

## 5. Button mapping editor (visual, Steam-style)

The mapping screen must look like Steam's own controller layout editor, not a plain list:

- Full-screen page. A **drawing of the Steam Deck in the centre** (original SVG drawn from
  scratch; do not use Valve artwork), with **callouts on the left and right joined to each
  physical button by leader lines** (elbow lines). Left column: L2, L1, View, D-pad x4, L3, L4,
  L5. Right column: R2, R1, Menu, Y, X, B, A, R3, R4, R5. Order callouts by vertical position so
  lines do not cross.
- Each callout shows the button and its current action ("A : Enter", "B : Esc / hold: back").
- Controller-only navigation: D-pad moves between callouts (up/down inside a column,
  left/right between columns). The focused callout, its line and its physical button turn
  Steam focus-blue; the rest dim. **A** opens an action picker (Steam context menu with all
  actions, current one marked). **Y** resets that button to default. **B** goes back.
- Buttons not yet verified to reach the page: dashed outline and a "(?)" marker.
- Persist as `keybinds: { <buttonId>: <actionId> }` in config; missing entries use defaults.
  "Reset to defaults" must write every button explicitly if the config store deep-merges.

## 6. On-screen keyboard (top priority)

The user will sometimes have no other input device, so this must be rock solid and visible.

- X opens **Steam's built-in virtual keyboard**. It is bound to a hidden `TextField` (use its raw
  `m_elInput`). **Keep DOM focus on that hidden input while the keyboard is open.** If focus moves
  to xterm's textarea, Steam closes the keyboard (this was the "flashes then disappears" bug).
- Forward the hidden input to the pty: `keydown` for Enter, Backspace, Tab, Escape, arrows
  (preventDefault, send the escape sequence); `input` events (`insertText`,
  `insertCompositionText`, `insertLineBreak`, `deleteContentBackward`) for text. De-duplicate when
  both keydown and input fire for the same key (about 150 ms window). Keep a one-character
  sentinel (zero-width space) in the input so Backspace always has something to delete. Log events in debug mode.
- **The keyboard must open at the TOP of the screen**, above the terminal, so the prompt at
  the bottom stays visible. By default Steam draws it in a flex column at the bottom, which covers
  the prompt. Verified working fix: while the terminal page is mounted, inject CSS
  `div:has(> .<VirtualKeyboardContainer>) { position: fixed !important; top: <inset_top>px;
  left: 0; right: 0; margin: 0; z-index: 7500 !important }`. Class names are hashed and change
  between Steam builds: **resolve them at runtime** with `classMap` from `@decky/ui`
  (module that has both `VirtualKeyboardContainer` and `OpenUpwards`; there are two copies in
  Steam's bundles, collect all). The keyboard is in the page DOM (not a separate window).
- Keyboard layer must be above the terminal. Steam hides its bottom hint bar while the keyboard is open; fine.
- Paste key on Steam's keyboard should work (send as bracketed paste if the app enabled it).

### 6.1 Physical keyboard (USB or Bluetooth)

When a real keyboard is attached it must just work, with no need to press X first, and it must
coexist with the on-screen keyboard and the controller buttons.

- Complete key coverage, not just text: Ctrl+letter (control characters), Alt+key (ESC prefix),
  Shift+Tab, F1-F12, Home/End/PgUp/PgDn/Insert/Delete, arrows with modifiers (xterm sequences),
  Esc, Enter, Tab, Backspace, Space, Ctrl+Shift+C/V or a documented copy/paste shortcut.
  Respect application cursor-key mode (DECCKM) and bracketed paste, which xterm.js tracks.
- Single input path: decide whether physical keys go through the hidden input (needs a full key
  translation table) or through xterm's own key handler (needs DOM focus on xterm, which conflicts
  with keeping the hidden input focused for the on-screen keyboard). Whichever is chosen, test
  both together: type on a physical keyboard while the on-screen keyboard is open and after it closes.
- Controller button mapping stays active alongside the keyboard; a key pressed on the keyboard
  never triggers a controller action and vice versa.
- Known Steam behavior to check: Steam Input may remap or intercept keyboard keys in Game Mode;
  verify with the debug log that every key reaches the page.

## 7. Layering, focus and chrome (hard-won facts; do not rediscover)

Facts verified live on this Deck with Chrome DevTools Protocol (see section 10):

- Steam's Game Mode root is `.BasicUI.GamepadMode` (position absolute, z-index 5). Inside it,
  top bar is a 40 px element at z-index 6000, bottom hint bar is 42 px at z-index 7000, both
  absolutely positioned. The virtual keyboard container is `position: relative; z-index: 6000`
  in the main column.
- **Bug that cost us the most time**: a plugin route renders inside a page wrapper that animates
  in (opacity 0 to 1, scale 0.95 to 1) and then **keeps `transform: matrix(1,0,0,1,0,0)` for
  roughly 10-20 seconds**. A transform creates a stacking context, so a terminal with z-index 7100
  is trapped inside it and Steam's top/bottom bars stay drawn on top until Steam clears the
  transform. Required result: bars gone immediately. Options to evaluate:
  (a) render the terminal with a React portal into `.BasicUI.GamepadMode` (same stacking context
  as the bars and keyboard). **We tried exactly this and Game Mode showed a black screen**; cause not
  diagnosed (check CEF console via CDP for exceptions, whether `createPortal` from
  `react-dom` resolves to `SP_REACTDOM`, whether xterm's `open()` and the fit addon
  still ran, whether the route page left an empty container that Steam then hid, and whether the
  Focusable nav tree lost the node). (b) clear/override the wrapper's transform or animation from
  the page while mounted (inline `transform: none`, `animation: none` on the offending ancestor,
  restored on unmount). (c) another supported route/fullscreen mechanism in Decky. Pick whatever
  works and survives Steam updates; do not depend on hashed class names.
- Gamepad focus is Steam's own navigation tree, **separate from DOM focus**. To take it on open:
  inner `Focusable` with `autoFocus`, `preferredFocus`, `focusableIfEmpty` and a `navRef`, then
  call `navRef.current.TakeFocus()` (also again at 0/300/1000 ms while the page animates in).
  Do not steal DOM focus from the hidden keyboard input while the keyboard is open.
- Steam draws a **global focus ring** (white 1.7 px rounded outline with a pulsing
  `focusring_growOutline` animation, element class key `FocusRing`) around the focused node. It
  flickers when the keyboard opens and overlaps the UI. Suppress it: `noFocusRing` on every
  Focusable in the page, plus runtime-resolved CSS `.${FocusRing} { display: none !important }`
  while the page is mounted.
- Button events: `onButtonDown/onButtonUp` on a Focusable receive `evt.detail.button`; call
  `preventDefault()` and `stopPropagation()` for mapped buttons; ignore `is_repeat` and do our own
  repeat timers. "Steam default" actions must not be swallowed.
- Terminal sizing: use xterm FitAddon on a ResizeObserver, re-fit after the entrance animation,
  push rows/cols to the pty, and force a SIGWINCH nudge (cols-1 then cols) if nothing is drawn
  after about 1 s.
- Hiding Steam's chrome must not break the Steam button, Quick Access menu or power menu (those
  are separate surfaces).

## 8. Settings (plugin page, reachable from the panel cog)

Font family and size (default DejaVu Sans Mono 14), repeat delay/interval, exit-hint position
(including hidden), top/bottom insets, "Edit button layout" (opens the editor), "Log button
presses" debug toggle, "Reset to defaults". Default shell/command (see Open decisions).
**Quick commands editor** (list with add/edit/reorder/delete, section 3.1).
Everything controller-navigable. Config via the backend `get_config`/`append_config` (deep merge).

## 9. Architecture suggestion

- **Frontend**: TypeScript, React (Decky externals), `@decky/ui`, `@decky/api`, `@decky/rollup`,
  `@xterm/xterm` + fit addon (try the WebGL or canvas renderer for Claude Code's heavy redraws; fall
  back to DOM). Keep input mapping in one small module (button table, action table, defaults).
- **Frontend state**: keep each xterm instance alive in a module-level store keyed by terminal id; the
  route page only attaches and detaches its DOM element. Then leaving and re-entering needs no replay and
  keeps scrollback exactly. Replay the backend ring buffer only after a Steam UI reload.
- **Backend (write fresh around ptyprocess, about 250 lines)**: Python 3 in the Decky plugin process, new `decky`
  API (not the deprecated `decky_plugin`). Build the PTY layer on
  **`ptyprocess`** (ISC license, pure Python, the pty layer under pexpect): vendor it into
  `py_modules/` together with its LICENSE file and use `PtyProcess.spawn(argv, cwd=, env=,
  dimensions=(rows, cols))`, `.fd`, `.setwinsize(rows, cols)`, `.isalive()`, `.terminate()`. Do not use its
  blocking `read()`; register `.fd` with the event loop instead. If it proves unusable under Decky's
  Python, fall back to `pty.openpty()` + `subprocess.Popen(..., start_new_session=True)` and
  `TIOCSCTTY`, and then **close the slave fd in the parent after spawning** so the master sees EOF when
  the child exits. Read with
  `loop.add_reader(master_fd, ...)` (no polling loops, no blocking `os.read` in a thread). Use an
  **incremental UTF-8 decoder** per terminal. Write stdin with the same non-blocking approach.
  Resize with `TIOCSWINSZ` on the master only (the kernel sends SIGWINCH to the foreground group;
  never inject `ESC[8;r;ct` into the child's stdin). Treat `EIO` and a zero-length read as EOF, emit a
  `terminal_exit#<id>` event with the exit code, show "[process exited]" and offer restart.
  Environment: `TERM=xterm-256color`, `COLORTERM=truecolor`, UTF-8 `LANG`, remove
  `LD_LIBRARY_PATH` (Steam's runtime pollutes child programs; the old project did this and it was right), `HOME` as cwd.
  Per-terminal **raw byte ring buffer of at least 256 KB, no "clear optimization"**, replayed on subscribe
  (a replay cut at a clear sequence or mid escape sequence corrupts a TUI like Claude Code; consider
  replaying through xterm and marking the replay boundary). Parse the window title from OSC 0/2
  (`ESC ] 0 ; ... BEL|ST`). RPC surface (suggested names): `get_terminals`, `create_terminal(id, cmd?)`,
  `remove_terminal`, `send_terminal_input`, `resize_terminal`, `subscribe_terminal`,
  `unsubscribe_terminal`, `get_buffer`, `get_config`, `append_config` (deep merge).
- **Why not reuse the previous project's backend** (reviewed line by line): `await
  process.send_signal(...)` (not a coroutine, raises `TypeError`, and the line after it would write a
  resize escape into the shell's stdin); per-chunk `.decode()` loses output when a multi-byte UTF-8
  character is split across reads; the OSC title search uses `b"\x21]"` (that is `!]`, not
  `ESC ]`), so titles never update; the slave fd is kept open in the parent, so process exit shows as an
  `OSError: [Errno 5]` traceback in the log; 38 KB replay buffer trimmed at the last clear; 10 ms
  polling loops for input and output; deprecated Decky API. Nothing is worth keeping except the
  RPC idea and the `LD_LIBRARY_PATH` removal. Its frontend is also not wanted.
  (Reference only: `~/src/decky-terminal`, original backed up in
  `~/src/backup/decky-terminal-original-2026-12-12.tgz`. BSD-3-Clause, so nothing here is a licensing
  concern as long as no code is copied.)
- The creating UI can generate the terminal id client side (`crypto.randomUUID()`) and navigate
  straight to `/<plugin>/terminals/<id>` after `create_terminal(id)`.
- Do not use hashed Steam class names directly anywhere; resolve through `classMap`/`findClassModule`.

### Third-party components and attribution

No existing Decky plugin is a suitable base (the only terminal plugin is the abandoned one; a web
search found no alternatives). Build on these proven components and credit them:

- **xterm.js** (`@xterm/xterm`, plus `@xterm/addon-fit`, and optionally `addon-webgl`,
  `addon-serialize`): MIT, the terminal emulator used by VS Code. Keep copyright notices.
- **ptyprocess** (Pexpect project): ISC. Vendor with its LICENSE.
- Verify each license text from the package itself (`package.json` / LICENSE file) when adding it; the
  licenses above come from package registry metadata and web search, not from reading the files.
- Ship a `THIRD_PARTY_LICENSES` (or `NOTICE`) file and a "Credits" section in the README.
  Mention Decky Loader and the original Decky Terminal project as inspiration (no code reused).
- Choose the plugin's own license after confirming compatibility with the above (MIT or BSD are fine).

## 10. Dev workflow and debugging tools (all verified here)

- Frontend-only change: rebuild, copy `dist/index.js` over the installed one (keep a timestamped
  backup first), then switch **Desktop Mode and back to Game Mode** (restarts Steam's UI, which
  re-injects the frontend). No Decky restart needed. Backend (Python) change or new plugin:
  `sudo systemctl restart plugin_loader` (owner approval; closes all terminals).
- CDP: Decky exposes Steam's CEF debugger at `http://localhost:8080/json`. The Game Mode UI target is
  titled **"Steam Big Picture Mode"**; `SharedJSContext` is the JS context. Run
  `Runtime.evaluate` over its `webSocketDebuggerUrl` using a tiny script executed in
  `podman run --rm --network=host -v <dir>:/s:ro docker.io/library/node:lts node /s/x.js` (node
  has a global `WebSocket`). Use it to inspect computed styles, stacking contexts, focus
  (`document.activeElement`), `document.elementsFromPoint(x,y)`, and injected CSS experiments
  (reversible, lost on UI reload).
- Full-screen capture including overlays like the keyboard: `gamescopectl screenshot /abs/path.png`
  (needs an absolute path; works from a normal shell). CDP `Page.captureScreenshot` only sees the
  page.
- Steam's UI sources for reading: `~/.local/share/Steam/steamui/*.js` and `css/*.css`
  (class names are hashed; export keys like `VirtualKeyboardContainer`, `FocusRing`,
  `OpenUpwards` are stable).
- Beware: the session that builds this may itself run inside the plugin's terminal in Game Mode;
  restarting Decky or switching modes closes it. Resume with `claude --resume`.

## 11. Acceptance checklist (test in Game Mode)

1. Add Terminal opens a full-screen terminal, focused, prompt visible, no D-pad step, no Steam
   search focus, no focus-ring glow (also not while the keyboard is open).
2. Steam's top and bottom bars are not visible at any moment after entering (test 5 times,
   including right after re-entering from the panel).
3. Bottom row (Claude Code status line) fully visible.
4. `cat -v`: A gives `^M`, tap B gives `^[`, L1 gives `^I`, R1 gives `^?` and repeats on hold,
   D-pad gives arrows and repeats, hold Y types spaces, L2/R2 scroll.
5. Hold B 1 s leaves to Steam with no `^[` printed; the exit hint shows on open, after a tap, and
   during a hold with a progress bar; its position setting works.
6. X opens the keyboard at the top, stays open while typing letters, digits, Enter, Backspace, Tab,
   arrows; the prompt at the bottom stays visible; closing it returns control to the buttons.
7. Inside `claude`: typing, `/voice` hold on Y, Escape to interrupt, scrolling the transcript.
8. Resize correctness: `tput cols; tput lines` matches the visible grid; no gaps at the edges.
9. Mapping editor: lines end on the correct physical buttons, focus highlight follows the D-pad,
   A picks an action, changes persist across a UI reload.
10. Quick commands: the palette opens with its button, A runs an entry, X inserts without running,
    key entries (Shift+Tab, Ctrl+C, Esc Esc) behave, edits persist.
11. Physical keyboard: typing, Ctrl+C/D/L, Tab completion, arrows, Home/End, PgUp/PgDn, F-keys and
    Alt combos work with and without the on-screen keyboard open.
12. Closing a terminal does not log a traceback; creating/removing several terminals works;
    the plugin survives a Steam UI restart with terminals still alive.

## 12. Out of scope (for now)

Touchscreen/trackpad mouse emulation, SSH profile manager, tabs/split panes, themes beyond a
single dark theme with a font setting, publishing to the Decky store (but keep the repo ready:
README with screenshots, license, versioning).

## 13. Decisions

Decided by the owner: new project from scratch; backend is a fresh write (section 9); main use is
Claude Code but it is a general terminal; quick commands and physical keyboard support are required.

Still to confirm with the owner before or while building:
1. Final plugin name and repo path.
2. Palette button (default proposal: Menu/Start) and whether quick commands live in the same page
   as the terminal overlay only, or also in the Decky panel.
3. Default command per new terminal: login shell only, or also a ready "Claude Code" entry that runs `claude`.
4. Fonts: bundle a Nerd Font (powerlevel10k icons) or rely on what is installed.
5. Public release and license choice (any permissive license is compatible with xterm.js and ptyprocess).
