/** Pure helpers for how a terminal is named in the Quick Access panel; no Steam or backend imports. */

/**
 * A short name for a command: the program of its last step, without its path or a leading `exec`, so that
 * `cd ~/src/app && /usr/bin/claude --resume` reads "claude". Empty when there is no command.
 */
export function shortCommand(command: string): string {
  const steps = command.split(/&&|\|\||;/).map((s) => s.trim()).filter(Boolean);
  const words = (steps[steps.length - 1] ?? "").split(/\s+/).filter(Boolean);
  if (words[0] === "exec") words.shift();
  const program = words[0] ?? "";
  return program.slice(program.lastIndexOf("/") + 1);
}

/**
 * What the panel shows for a terminal: its title, or when it has none the short command (or `shellName`) plus the first
 * four characters of its id so that several look different. A long command never makes a tall row.
 */
export function terminalLabel(t: { id: string; title: string; command: string }, shellName: string): string {
  return t.title || `${shortCommand(t.command) || shellName} ${t.id.slice(0, 4)}`;
}
