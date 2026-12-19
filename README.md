# Deck Terminal

A controller-first, full-screen terminal for the Steam Deck's **Game Mode**, built as a
[Decky Loader](https://decky.xyz) plugin. Open a shell from the Quick Access menu, drive it with the buttons (or Steam's
on-screen keyboard) and go back to your game, without a keyboard or touchscreen. Its main use is running command-line tools
from the couch, and it works as a general terminal: shell, `less`, ssh.

## Screenshots

| Terminal | Quick-command wheel (hold L2) |
|---|---|
| ![A shell running full-screen in Game Mode](docs/screenshots/terminal.png) | ![The quick-command wheel over a terminal](docs/screenshots/wheel.png) |
| **Settings** | **Buttons** |
| ![Deck Terminal settings](docs/screenshots/settings.png) | ![Every button mapped on the Steam Deck layout](docs/screenshots/buttons.png) |
| **Quick Access panel** | **Quick commands (wheels)** |
| ![The Deck Terminal panel in Decky's Quick Access menu](docs/screenshots/panel.png) | ![Reorder and switch wheels on or off](docs/screenshots/quick-commands.png) |

Claude Code running in Deck Terminal, with the status line from [claude-code-statusline](https://github.com/Sethndd/claude-code-statusline)
(more in [docs/CLAUDE_CODE.md](docs/CLAUDE_CODE.md)):

![Claude Code running in Deck Terminal, with its status line at the bottom](docs/screenshots/claude-code.png)

## Features

- Full-screen terminal on top of Steam's UI, powered by [xterm.js](https://xtermjs.org). Several terminals can stay
  open; leaving and re-entering keeps scrollback.
- Every controller button is a configurable binding (tap and optional hold), edited from one long list in Settings, with
  56 bindable actions (plus "do nothing" and "let Steam handle it"): Enter/Esc/Tab, arrows, Shift as a held modifier, line editing
  (Ctrl+A/E/K/U/W/R/Z, Alt+B/F/D), Insert/Delete, F1-F12, scroll, tab switching, copy and paste and more. A hold action that
  repeats (Backspace, Delete, arrows, delete word) keeps going until you let go; Shift on R1 can have one too (held alone it
  deletes word by word).
- **Quick-command wheels** (hold L2): pick one of 8 slots with the D-pad or left stick, release to run it. Wheels are named, can be turned on or off, reordered and duplicated (L1/R1 flip between the ones that are on), and the default for pressing Enter after a text command is a setting. Reorder them from the list with the D-pad (Y) or by dragging on the touchscreen; the entries inside a wheel move the same way. Each entry shows its type (Text, Keys) under its label, which a setting can hide. A text entry can hold keys in braces, such as `git status{enter}` or `{ctrl+z}` (with "Press Enter after it" on, a trailing `{enter}` sends two Enters: set that entry's Enter to "never"). Ships with three: Claude Code, Shell and Keys.
- **Switch terminals like desktops** (R2 + L1/R1): Settings (optional) on the far left, then your terminals in the order you arranged them (Y + D-pad in the Quick Access panel; new ones go last). Pressing R1 past the last one opens a new terminal (optional). A small strip shows where you are; it appears as soon as you press R2, with the L1 and R1 glyphs at its ends as a reminder. R2 + X closes the current terminal, but it is only destroyed after 10 seconds (a setting, 3 to 60): R2 + B (or the "Restore" row in the Quick Access panel) brings it back with its scrollback and its process.
- **System clipboard:** select text with the Steam button + right trackpad and R2 and it is copied when you let go. Programs that copy on their own through the terminal's OSC 52 sequence reach the same clipboard. Menu pastes, holding Menu copies, and a toast confirms each copy.
- **Scrolling that works in full-screen apps** (R2 + D-pad), including Claude Code and `less`.
- **Quick Access panel:** add a terminal, open Settings, and manage the open ones: reorder (Y), restart an exited one, close.
- **Launchers:** named commands (for example `claude`, or `cd ~/src/app && claude`) that you define in Settings → Terminal. Once there is one, a ≡ button appears next to *Add Terminal* in the panel and opens a menu with them; choosing one opens a terminal running that command.
- Steam's on-screen keyboard, floating at the top or bottom, never resizes the terminal. Physical keyboards are translated too.
- Settings: fonts, size, themes, cursor, scrollback, input timing, where the on-screen hints sit, button layout, quick commands and a Help page that follows your current bindings. English and Spanish UI.

## Default controls

| Button | Action |
| --- | --- |
| A | Enter |
| B | Double tap: Esc (one tap does nothing; a setting turns this off). Hold: leave the terminal |
| X | Tap: Backspace. Hold: open the Steam keyboard (X + D-pad Up/Down picks top/bottom) |
| Y | Space |
| L1 | Tab |
| R1 | Hold it with another button for Shift combos (D-pad = Shift+arrows, L1 = Shift+Tab). Hold it alone: deletes word by word (Ctrl+W) until released |
| L2 (hold) | Quick-command wheel (D-pad or left stick picks, release runs, X does the opposite of the Enter setting once (insert without running by default), L1/R1 change wheel, B cancels) |
| R2 (hold) + D-pad | Up/Down scroll, Left/Right jump to top/bottom |
| R2 (hold) + L1 / R1 | Previous / next terminal (Settings is the first tab, optional) |
| R2 (hold) + X | Close the terminal on screen; for 10 s (setting) it can be brought back |
| R2 (hold) + B | Restore the terminal closed last |
| D-pad | Arrow keys |
| View | Ctrl+C |
| Menu | Tap: paste the clipboard. Hold: copy the selected text (a toast confirms it) |

All of these can be changed in the plugin's Settings, under Buttons.

## Requirements

- Steam Deck (or another Steam Big Picture device) with [Decky Loader](https://decky.xyz) installed.
- To build from source: a container runtime (Podman or Docker) or Node.js with pnpm.

## Install from a release ZIP

1. Download `deck-terminal-vX.Y.Z.zip` from the repository's Releases page (it can stay in `~/Downloads`).
2. In Decky's settings use **Manual Plugin Install** (see the
   [Decky wiki](https://wiki.deckbrew.xyz/en/user-guide/settings)).
3. Either pick the downloaded ZIP with the file browser it opens, or paste the release asset's URL instead.

Reinstalling restarts the plugin's backend and closes every open terminal.

Deck Terminal is not in the official Decky plugin store: the store does not accept plugins written mostly with
generative AI, and this one was built with Claude Code (see *Author*).

## Install from source

```sh
git clone https://github.com/Sethndd/deck-terminal.git
cd deck-terminal
# Build (no local Node needed):
podman run --rm -v "$PWD":/src:Z -w /src docker.io/library/node:lts sh -c "npx --yes pnpm@latest install && npx --yes pnpm@latest build"
# One-time setup of the plugin folder (needs sudo, Decky owns the plugins directory):
sudo mkdir -p ~/homebrew/plugins/deck-terminal && sudo chown -R "$USER": ~/homebrew/plugins/deck-terminal
scripts/install.sh
sudo systemctl restart plugin_loader   # closes any running terminal
```

Then open the Quick Access Menu, find **Deck Terminal** and press *Add Terminal*.

Uninstall: `sudo rm -rf ~/homebrew/plugins/deck-terminal && sudo systemctl restart plugin_loader`.

## Using it with Claude Code

How the author uses Deck Terminal with Claude Code on the Steam Deck, the voice setup, copying text out of it, the Claude Code
settings used on the Deck and the companion status line are in [docs/CLAUDE_CODE.md](docs/CLAUDE_CODE.md).

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). `CLAUDE.md` (architecture, build/test loop, verified Steam/Decky facts) and
`docs/BACKLOG.md` (pending work) and `docs/STEAM_FACTS.md` (verified Steam/Decky behaviour) document the project. `docs/SPEC.md` is the original brief and is partly superseded.

## Author

Made by Seth Díaz, a backend engineer from Mexico who builds things to scratch his own itch and learns by
breaking and fixing them. More at [sethcode.com](https://sethcode.com) · [GitHub](https://github.com/Sethndd).
Deck Terminal was developed 100% on a Steam Deck, with Claude Code as the coding assistant and the author directing
the design and testing every change on the device. It started in Desktop Mode; once the plugin was usable, development
moved to Game Mode and the plugin was used to develop itself, running Claude Code inside Deck Terminal.

## Credits and licenses

Deck Terminal is released under the [MIT License](LICENSE). It bundles or builds on:

- [xterm.js](https://github.com/xtermjs/xterm.js) (MIT) and its fit and Unicode 11 addons.
- [ptyprocess](https://github.com/pexpect/ptyprocess) (ISC), vendored for the PTY backend.
- A subset of [Nerd Fonts](https://github.com/ryanoasis/nerd-fonts) symbols (MIT; includes Font Awesome Free icons, CC BY 4.0).
- Type stubs from the Decky plugin template (BSD-3-Clause, Steam Deck Homebrew).
- [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) and the original
  [Decky Terminal](https://github.com/Alex4386/decky-terminal) plugin were inspirations; no code from the latter is reused.

Full notices: [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Deck Terminal is an independent project. It is not affiliated with or endorsed by Valve, Anthropic or the Decky
Loader project. "Steam" and "Steam Deck" are trademarks of Valve Corporation; "Claude" and "Claude Code" are
trademarks of Anthropic, PBC.
