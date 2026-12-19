# Using Claude Code with Deck Terminal

Deck Terminal is a general terminal, but it was built so that **Claude Code can be used from the couch, with the
controller only**, and it is developed that way: the author writes this plugin with Claude Code running inside Deck Terminal,
on the Steam Deck itself, directing the design and testing every change on the device. This page collects the Claude Code
specifics: how it is used, the voice setup, how copying works inside Claude Code, the Claude Code settings used on the Deck, and
the companion status line.

## How it is meant to be used

The intended split is roughly:

- **~90% of the time: talk to Claude Code.** Claude Code's voice input (`/voice`, tap mode) turns speech into
  instructions, so no keyboard is needed. Y is bound to Space, which is Claude Code's tap-to-talk key.
- **~10% of the time: keystrokes Claude cannot do for you.** Confirm or cancel a prompt (A, B, Ctrl+C on View),
  cycle modes (Shift+Tab: hold R1, press L1), move through menus (D-pad), scroll back through the chat (R2 + D-pad), or
  type something short with Steam's keyboard (hold X).
- **Quick commands fill the gaps.** The L2 wheels hold 8 slots each for the things you would otherwise
  type: slash commands, `claude --resume`, `/clear`, a favorite shell one-liner. Pick with the D-pad or stick,
  release to run it (or press X to insert it without running).

It still works as a general terminal (shell, `less`, `vim`, ssh), but those are secondary.

## Setting up voice input

Voice is a Claude Code feature, not part of this plugin; the plugin only passes the audio/session environment through
and binds Y to Space. To enable it, once, in the terminal running Claude Code:

1. Sign in with a Claude.ai account (`/login`). Per Claude Code's [voice dictation docs](https://code.claude.com/docs/en/voice-dictation),
   voice is not available when Claude Code uses an API key, Amazon Bedrock, Google Vertex AI or Microsoft Foundry, and an
   organization admin can disable it. The docs name no specific plan tier; check them if it does not show up for you.
2. Run `/voice tap`, or set it in `~/.claude/settings.json`: `"voice": { "enabled": true, "mode": "tap" }`.
   Tap mode needs a recent Claude Code (the docs mention v2.1.116 or later).
3. Press **Y** (Space) to start talking and **Y** again to stop. The key is the `voice:pushToTalk` binding and can be
   changed in `~/.claude/keybindings.json`.

Notes: the audio is streamed to Anthropic for transcription, and voice does not work in remote sessions such as SSH, so
run `claude` in Deck Terminal on the Deck itself.

## Copying text out of Claude Code

In fullscreen mode Claude Code selects text with the mouse on its own (it asks the terminal for mouse events) and, per its
[troubleshooting docs](https://code.claude.com/docs/en/troubleshooting), copies the selection by sending the terminal an OSC 52
sequence. Terminals built on xterm.js ignore that unless they handle it; Deck Terminal does and writes it to the Deck's system
clipboard, so:

- Hold **Steam**, move the cursor with the **right trackpad** and drag with **R2** over the text: it is copied as soon as you
  let go, and a short toast says so.
- **Menu** (tap) pastes the clipboard into any terminal; holding Menu copies a selection made by the terminal itself.
- The setting **Copy on select** (Settings, Terminal) turns both the mouse copy and the OSC 52 copy off. Programs can only
  write to the clipboard this way; a request to read it is never answered.

## Quick-command wheels

Hold **L2** for the wheels. The ones that ship are **Claude Code** (`/clear`, `/rewind`, `/exit`, `/rc`, `/resume`,
`/usage`, `/model`, `/help`), **Shell** (`CC`, `CC continue` and `CC resume` to start Claude Code, plus a few git and shell
one-liners) and **Keys**. They are meant to be edited in Settings, Quick commands.

## Keys that matter inside Claude Code

| Need | Buttons |
| --- | --- |
| Confirm / answer a prompt | A |
| Cancel | B, two quick taps (Esc) |
| Interrupt | View (Ctrl+C) |
| Cycle modes (Shift+Tab) | hold R1, press L1 |
| Move through menus | D-pad |
| Scroll back through the chat | R2 + D-pad |
| Delete a word | hold R1 alone |
| Type something short | hold X (Steam keyboard) |
| Talk (voice, tap mode) | Y |

## Other Claude Code settings for the Deck

Both go in your **user** files, `~/.claude/settings.json` and `~/.claude/CLAUDE.md`, not in a project.

### Remote Control at startup (recommended)

```json
"remoteControlAtStartup": true
```

Every terminal session then connects to Remote Control when it starts, so you can pick it up from another device (the Claude app
or claude.ai/code) while the Deck stays on the couch or on its charger. See Claude Code's
[Remote Control docs](https://code.claude.com/docs/en/remote-control). The setting is honored from user settings only: a `true` in
a project's `.claude/settings.json` is ignored, so a repository cannot turn it on for you.

### Notes for `CLAUDE.md` so Claude Code respects SteamOS

SteamOS keeps its system partition read-only and replaces it on every update, so changes made there silently disappear. A short
block in `~/.claude/CLAUDE.md` keeps Claude Code from making them:

```markdown
## SteamOS rules

- The root filesystem is read-only and is replaced on every system update. Prefer changes that live in the home directory
  (~/.local, ~/.config, dotfiles, user systemd units).
- Never run `steamos-readonly disable`, `pacman -S`, or edit files under /usr or /etc without asking first, and say that the
  change may be wiped by the next update.
- sudo needs my approval each time. Never handle or store my passwords.
- Prefer Flatpak or a user-level install over system packages.
- Known update casualties: sshd may need `sudo systemctl enable --now sshd`; Wi-Fi power save resets on reboot.
- When a change affects boot, networking or remote access, keep an escape route open and tell me how to undo it.
```

Adjust the last two bullets to your own machine and add your own update casualties as you find them.

## Status line

A small status line for Claude Code (project and branch, changed lines, context window, usage bar with the time to reset, model
and effort) that works on Linux, macOS and Windows lives in its own repository:
[claude-code-statusline](https://github.com/Sethndd/claude-code-statusline). It is meant to be installed by Claude Code itself:
give it the link and ask it to apply it, for example

```text
Read https://github.com/Sethndd/claude-code-statusline (INSTALL.md) and install this status line for me.
Back up my settings first and ask before replacing anything.
```
