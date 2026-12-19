// Logic checks for the redesign work: action table, guide sections, overlay positions, wheel ordering.
// Run: podman run --rm -v "$PWD":/src:Z -w /src docker.io/library/node:lts npx --yes tsx tests/redesign.test.ts
import { ACTIONS, ACTION_BY_ID, actionLabel, actionShort } from "../src/actions";
import { DEFAULT_BINDINGS, doubleTapEscButton, resolveBindings } from "../src/bindings";
import { Btn } from "../src/input/buttons";
import { t, Key } from "../src/i18n";
import { WheelDef, canTurnOffWheel, chordBytes, defaultWheels, entryOutput, expandKeyTokens, hasKeyTokens, entryTypeKey, keyTokenGroups, moveSlot, moveWheel, newWheel, parseKeyToken, partitionWheels, payloadFor } from "../src/quickCommands";
import { Launcher, launcherLabel, moveLauncher, newLauncher, removeLauncher, sanitizeLaunchers, updateLauncher } from "../src/launchers";
import { shortCommand, terminalLabel } from "../src/terminal/labels";
import { applyOrder, moveId } from "../src/terminal/orderLogic";
import { tutorialLines, tutorialSections } from "../src/tutorial";
import { positionStyle } from "../src/ui/OverlayCard";

let fail = 0;
const check = (name: string, cond: boolean, detail = "") => {
  if (!cond) fail++;
  console.log(cond ? "ok  " : "FAIL", name, cond ? "" : detail);
};
const json = (v: unknown) => JSON.stringify(v);

// ---- action table --------------------------------------------------------------------------------------
const ids = ACTIONS.map((a) => a.id);
check("action ids are unique", new Set(ids).size === ids.length, json(ids.filter((id, i) => ids.indexOf(id) !== i)));

const KNOWN_GROUPS = ["Basic", "Editing", "Keys", "Function", "Navigation", "Scroll", "Tools", "Special"];
for (const a of ACTIONS) check(`group of ${a.id} is known`, KNOWN_GROUPS.includes(a.group), a.group);
for (const g of KNOWN_GROUPS) {
  const label = t(`group.${g}` as Key);
  check(`group label ${g}`, typeof label === "string" && label.length > 0 && !label.includes("{"), label);
}
for (const a of ACTIONS) {
  check(`label of ${a.id}`, typeof a.label === "string" && a.label.length > 0);
  if (a.seq !== undefined) check(`${a.id} sends bytes`, a.seq.length > 0);
  if (a.mode === "modifier") check(`${a.id} (modifier) has no byte sequence`, a.seq === undefined);
}

const BYTES: Record<string, string> = {
  ctrl_a: "\x01", ctrl_e: "\x05", ctrl_k: "\x0b", ctrl_u: "\x15", ctrl_w: "\x17", ctrl_r: "\x12", ctrl_z: "\x1a",
  alt_b: "\x1bb", alt_f: "\x1bf", alt_d: "\x1bd", alt_enter: "\x1b\r", insert: "\x1b[2~", delete: "\x1b[3~",
  f1: "\x1bOP", f2: "\x1bOQ", f3: "\x1bOR", f4: "\x1bOS", f5: "\x1b[15~", f6: "\x1b[17~", f7: "\x1b[18~", f8: "\x1b[19~",
  f9: "\x1b[20~", f10: "\x1b[21~", f11: "\x1b[23~", f12: "\x1b[24~",
};
for (const [id, want] of Object.entries(BYTES)) check(`bytes of ${id}`, ACTION_BY_ID[id]?.seq === want, json(ACTION_BY_ID[id]?.seq) + " want " + json(want));

// The action table and the wheel chord builder must agree on the same keys.
const SAME: Array<[string, { key: string; ctrl?: boolean; alt?: boolean }]> = [
  ["ctrl_a", { key: "a", ctrl: true }], ["ctrl_z", { key: "z", ctrl: true }], ["alt_b", { key: "b", alt: true }],
  ["f1", { key: "F1" }], ["f5", { key: "F5" }], ["f12", { key: "F12" }], ["delete", { key: "Delete" }], ["insert", { key: "Insert" }],
];
for (const [id, chord] of SAME) check(`action ${id} = chord builder`, ACTION_BY_ID[id]?.seq === chordBytes(chord), json(chordBytes(chord)));

// ---- guide sections --------------------------------------------------------------------------------------
const defaults = resolveBindings({});
const titles = tutorialSections(defaults).map((s) => s.title);
check("guide sections in order", json(titles) === json(["help.sec.wheel", "help.sec.keyboard", "help.sec.terminals", "help.sec.more"]), json(titles));
check("flat guide = sections flattened", json(tutorialLines(defaults)) === json(tutorialSections(defaults).flatMap((s) => s.lines)));
for (const s of tutorialSections(defaults)) check(`section title ${s.title} translated`, !t(s.title).includes("."), t(s.title));

const remapped = resolveBindings({ [Btn.B]: { tap: "escape", hold: "none" }, [Btn.Y]: { tap: "space", hold: "exit" } });
const terminals = tutorialSections(remapped).find((s) => s.title === "help.sec.terminals");
check("guide follows a remapped exit button", !!terminals?.lines.some((l) => l.includes("[Y]")) && !terminals?.lines.some((l) => l.includes("[B]: leave") || l.startsWith("Hold [B]")), json(terminals));

const noWheel = resolveBindings({ [Btn.L2]: { tap: "none", hold: "none" } });
check("no wheel section without a wheel button", !tutorialSections(noWheel).some((s) => s.title === "help.sec.wheel"));
check("R1 is Shift, held alone it deletes word by word", DEFAULT_BINDINGS[Btn.R1]?.tap === "shift" && DEFAULT_BINDINGS[Btn.R1]?.hold === "ctrl_w", json(DEFAULT_BINDINGS[Btn.R1]));
check("Menu pastes on tap and copies on hold", DEFAULT_BINDINGS[Btn.MENU]?.tap === "paste" && DEFAULT_BINDINGS[Btn.MENU]?.hold === "copy", json(DEFAULT_BINDINGS[Btn.MENU]));
check("every default binding names a known action", Object.values(DEFAULT_BINDINGS).every((b) => [b.tap, b.hold].every((a) => !a || ACTION_BY_ID[a])));
check("short labels keep the button drawing from overflowing", actionShort("ctrl_w") === "Delete word" && actionShort("copy") === t("act.copy.short") && actionShort("enter") === actionLabel("enter"), json([actionShort("ctrl_w"), actionShort("copy")]));
check("Backspace repeats at the key-repeat rate", ACTION_BY_ID["backspace"]?.repeat === true && ACTION_BY_ID["backspace"]?.repeatInterval === undefined);
check("Ctrl+W repeats, but slower than characters", ACTION_BY_ID["ctrl_w"]?.repeat === true && (ACTION_BY_ID["ctrl_w"]?.repeatInterval ?? 0) >= 100);
check("guide says R1 deletes word by word", tutorialSections(defaults).flatMap((s) => s.lines).some((l) => l.includes("[R1]") && l.includes("word by word")));
check("guide mentions paste and copy buttons", tutorialSections(defaults).flatMap((s) => s.lines).some((l) => l.includes("[MENU]") && l.includes("paste")) && tutorialSections(defaults).flatMap((s) => s.lines).some((l) => l.includes("[MENU]") && l.includes("copy")));
check("default bindings still have an exit hold", Object.values(DEFAULT_BINDINGS).some((b) => b.hold === "exit"));

// ---- overlay positions -----------------------------------------------------------------------------------
const corner = (p: "top-left" | "top-right" | "bottom-left" | "bottom-right", want: Record<string, number>) => {
  const s = positionStyle(p) as Record<string, unknown>;
  check(`position ${p}`, Object.entries(want).every(([k, v]) => s[k] === v) && s.transform === undefined, json(s));
};
corner("top-left", { top: 12, left: 12 });
corner("top-right", { top: 12, right: 12 });
corner("bottom-left", { bottom: 12, left: 12 });
corner("bottom-right", { bottom: 12, right: 12 });
const tc = positionStyle("top-center") as Record<string, unknown>;
check("position top-center", tc.top === 12 && tc.left === "50%" && tc.transform === "translateX(-50%)", json(tc));
const bc = positionStyle("bottom-center") as Record<string, unknown>;
check("position bottom-center", bc.bottom === 12 && bc.left === "50%" && bc.transform === "translateX(-50%)", json(bc));
const ml = positionStyle("middle-left") as Record<string, unknown>;
check("position middle-left", ml.top === "50%" && ml.left === 12 && ml.transform === "translateY(-50%)", json(ml));
const mr = positionStyle("middle-right") as Record<string, unknown>;
check("position middle-right", mr.top === "50%" && mr.right === 12 && mr.transform === "translateY(-50%)", json(mr));

// ---- default wheels --------------------------------------------------------------------------------------
const dw = defaultWheels();
check("default wheels: claude, shell, keys, all slots filled", dw.map((x) => x.id).join(",") === "claude,shell,keys" && dw.every((x) => x.slots.every(Boolean)));
check("default wheels: claude slot 4 is /rc (remote control)", (dw[0].slots[3] as any)?.text === "/rc");
check("default wheels: Claude Code entries are labelled CC", ["CC|claude", "CC continue|claude --continue", "CC resume|claude --resume"].every((x, i) => { const e = dw[1].slots[i] as any; return `${e?.label}|${e?.text}` === x; }));
check("default wheels: claude slot 3 is /exit", JSON.stringify(dw[0].slots[2]) === JSON.stringify({ kind: "text", label: "/exit", text: "/exit" }));
check("default wheels: shell slot 7 is Shift+Tab", dw[1].slots[6]?.label === "Shift+Tab" && chordBytes(dw[1].slots[6] as any) === "\x1b[Z", json(dw[1].slots[6]));
check("default wheels: keys has Ctrl+C and Ctrl+V chords", [5, 7].every((i) => dw[2].slots[i]?.kind === "chord") && chordBytes(dw[2].slots[5] as any) === "\x03" && chordBytes(dw[2].slots[7] as any) === "\x16");

// ---- Esc double tap --------------------------------------------------------------------------------------
const db = resolveBindings({});
check("double-tap Esc applies to B by default", doubleTapEscButton(db, true) === Btn.B);
check("double-tap Esc is off when the setting is off", doubleTapEscButton(db, false) === undefined);
check("Esc on a button without the exit hold stays a single tap", doubleTapEscButton({ ...db, [Btn.B]: { tap: "exit" }, [Btn.Y]: { tap: "escape" } }, true) === undefined);
check("guide mentions the double tap only when on", tutorialLines(db, true).length === tutorialLines(db, false).length + 1);

// ---- entry types -----------------------------------------------------------------------------------------
check("entry type: plain text", entryTypeKey({ kind: "text", label: "a", text: "git status" }) === "wheel.type.text");
check("entry type: text with key tokens", entryTypeKey({ kind: "text", label: "a", text: "git status{enter}" }) === "wheel.type.textKeys");
check("entry type: braces that are not keys stay text", entryTypeKey({ kind: "text", label: "a", text: "echo {x}" }) === "wheel.type.text");
check("entry type: chord and preset keys", entryTypeKey({ kind: "chord", label: "a", key: "c", ctrl: true }) === "wheel.type.keys" && entryTypeKey({ kind: "keys", label: "a", keys: "pgup" }) === "wheel.type.keys");

// ---- slot moves ------------------------------------------------------------------------------------------
const sl = ["a", "b", "c", "d"];
check("moveSlot one step down swaps neighbours", moveSlot(sl, 0, 1).join("") === "bacd");
check("moveSlot one step up swaps neighbours", moveSlot(sl, 3, 2).join("") === "abdc");
check("moveSlot several steps shifts the rest", moveSlot(sl, 0, 3).join("") === "bcda" && moveSlot(sl, 3, 0).join("") === "dabc");
check("moveSlot keeps empty slots in place", moveSlot(["a", null, "c"], 0, 2).join(",") === ",c,a");
check("moveSlot ignores no-op and out-of-range moves", moveSlot(sl, 1, 1) === sl && moveSlot(sl, 0, 4) === sl && moveSlot(sl, 0, -1) === sl);

// ---- wheel ordering --------------------------------------------------------------------------------------
const w = (name: string, enabled: boolean): WheelDef => ({ ...newWheel(name), id: name, enabled });
const names = (l: WheelDef[]) => l.map((x) => x.id).join(",");
check("partition keeps on-wheels first, stable", names(partitionWheels([w("A", true), w("B", false), w("C", true), w("D", false)])) === "A,C,B,D");
check("partition of all-on is unchanged", names(partitionWheels([w("A", true), w("B", true)])) === "A,B");

const allOn = [w("A", true), w("B", true), w("C", true)];
check("can turn off one of several", canTurnOffWheel(allOn, "B"));
check("cannot turn off the last one", !canTurnOffWheel([w("A", true), w("B", false)], "A"));
check("can turn off when another is on", canTurnOffWheel([w("A", true), w("B", true), w("C", false)], "A"));

check("move down inside the on block", names(moveWheel(allOn, "A", 1)) === "B,A,C");
check("move up inside the on block", names(moveWheel(allOn, "C", 0)) === "C,A,B");
const mixed = [w("A", true), w("B", true), w("C", false)];
check("cannot cross the on/off boundary", moveWheel(mixed, "B", 2) === mixed);
check("out of range is ignored", moveWheel(allOn, "A", 3) === allOn && moveWheel(allOn, "A", -1) === allOn);
check("same position is ignored", moveWheel(allOn, "B", 1) === allOn);
check("unknown id is ignored", moveWheel(allOn, "Z", 0) === allOn);
check("move does not mutate the input", names(allOn) === "A,B,C" && (moveWheel(allOn, "A", 2), names(allOn)) === "A,B,C");

// ---- keys inside text entries ------------------------------------------------------------------------------
const P = (s: string) => json(parseKeyToken(s));
check("token enter", P("enter") === json({ key: "Enter" }), P("enter"));
check("token ctrl+z", P("ctrl+z") === json({ key: "z", ctrl: true }), P("ctrl+z"));
check("token is case-insensitive", P("Ctrl+Alt+Shift+Up") === json({ key: "ArrowUp", ctrl: true, alt: true, shift: true }), P("Ctrl+Alt+Shift+Up"));
check("token f5", P("f5") === json({ key: "F5" }), P("f5"));
check("token f12", P("F12") === json({ key: "F12" }));
check("token ctrl+1 (digit with modifier)", P("ctrl+1") === json({ key: "1", ctrl: true }));
for (const bad of ["f13", "f0", "1", "a", "foo", "ctrl+foo", "meta+a", ".Names", "", "ctrl+", "print $1", "ctrl+ctrl+"]) check(`not a token: ${JSON.stringify(bad)}`, parseKeyToken(bad) === undefined, P(bad));

const X = (s: string) => expandKeyTokens(s);
check("expand command + enter", X("git status{enter}") === "git status\r");
check("expand ctrl+z", X("{ctrl+z}") === "\x1a");
check("expand esc then vim command", X("{esc}:wq{enter}") === "\x1b:wq\r");
check("expand repeated keys", X("x{up}{up}") === "x\x1b[A\x1b[A");
check("expand F5", X("{F5}") === "\x1b[15~");
check("plain text unchanged", X("ls -la") === "ls -la");
check("awk braces unchanged", X("awk '{print $1}'") === "awk '{print $1}'");
check("go template braces unchanged", X("docker ps --format '{{.Names}}'") === "docker ps --format '{{.Names}}'");
check("brace expansion unchanged", X("echo {a,b}") === "echo {a,b}");
check("lone digit braces unchanged", X("sed 's/x/{1}/'") === "sed 's/x/{1}/'");
check("unclosed brace unchanged", X("{enter") === "{enter");
check("hasKeyTokens true", hasKeyTokens("a{enter}") && hasKeyTokens("{ctrl+c}"));
check("hasKeyTokens false", !hasKeyTokens("awk '{print}'") && !hasKeyTokens("{{.X}}") && !hasKeyTokens("plain"));

const txt = (text: string, submit?: boolean) => ({ kind: "text" as const, label: "x", text, ...(submit === undefined ? {} : { submit }) });
check("payload with tokens, no submit", payloadFor(txt("a{tab}", false), false, true) === "a\t");
check("payload with tokens, submit", payloadFor(txt("a{tab}", true), false, false) === "a\t\r");
check("payload follows the global default", payloadFor(txt("ls"), false, true) === "ls\r" && payloadFor(txt("ls"), false, false) === "ls");
check("payload X flips the default once", payloadFor(txt("ls"), true, true) === "ls");

// ---- the editor's "insert a key" list ----------------------------------------------------------------------
const groups = keyTokenGroups();
check("insert-key groups", groups.length === 4 && json(groups.map((g) => g.title)) === json(["group.Keys", "group.Function", "cmd.insert.ctrl", "cmd.insert.alt"]), json(groups.map((g) => g.title)));
for (const g of groups) check(`group title ${g.title} translated`, !t(g.title).includes("."), t(g.title));
const allTokens = groups.flatMap((g) => g.items);
check("insert-key tokens are unique", new Set(allTokens.map(([tok]) => tok)).size === allTokens.length);
let badTok = allTokens.filter(([tok]) => !hasKeyTokens(tok) || expandKeyTokens(tok) === tok || expandKeyTokens(tok).length === 0).map(([tok]) => tok);
check("every offered token is a valid key", badTok.length === 0, json(badTok));
check("labels are not empty", allTokens.every(([, label]) => label.length > 0));
const letters = "abcdefghijklmnopqrstuvwxyz".split("");
check("Ctrl+letter tokens send control characters", letters.every((l) => expandKeyTokens(`{ctrl+${l}}`) === String.fromCharCode(l.charCodeAt(0) - 96)));
check("Alt+letter tokens send ESC + letter", letters.every((l) => expandKeyTokens(`{alt+${l}}`) === "\x1b" + l));
check("F1-F12 tokens match the chord builder", Array.from({ length: 12 }, (_, i) => i + 1).every((n) => expandKeyTokens(`{f${n}}`) === chordBytes({ key: `F${n}` })));
check("token list has 16 + 12 + 26 + 26 entries", allTokens.length === 80, String(allTokens.length));

// ---- terminal order (panel reorder) ---------------------------------------------------------------------------
const tm = (...ids: string[]) => ids.map((id) => ({ id }));
const idsOf = (l: Array<{ id: string }>) => l.map((x) => x.id).join(",");
check("order: empty order keeps the backend order", idsOf(applyOrder(tm("a", "b", "c"), [])) === "a,b,c");
check("order: listed ids first, in the saved order", idsOf(applyOrder(tm("a", "b", "c"), ["c", "a"])) === "c,a,b");
check("order: full reversal", idsOf(applyOrder(tm("a", "b", "c"), ["c", "b", "a"])) === "c,b,a");
check("order: stale ids are ignored", idsOf(applyOrder(tm("a", "b"), ["x", "b", "y", "a"])) === "b,a");
check("order: a newer terminal goes last", idsOf(applyOrder(tm("a", "b", "n"), ["b", "a"])) === "b,a,n");
check("order: several new ones keep their relative order", idsOf(applyOrder(tm("n1", "a", "n2"), ["a"])) === "a,n1,n2");
check("order: does not mutate its input", (() => { const src = tm("a", "b", "c"); applyOrder(src, ["c"]); return idsOf(src) === "a,b,c"; })());
check("order: no terminals", applyOrder([], ["a"]).length === 0);

const ids3 = ["a", "b", "c"];
check("move down", moveId(ids3, "a", 1).join() === "b,a,c");
check("move up", moveId(ids3, "c", 0).join() === "c,a,b");
check("move to the end", moveId(ids3, "a", 2).join() === "b,c,a");
check("move: out of range returns the same array", moveId(ids3, "a", 3) === ids3 && moveId(ids3, "a", -1) === ids3);
check("move: same position returns the same array", moveId(ids3, "b", 1) === ids3);
check("move: unknown id returns the same array", moveId(ids3, "z", 0) === ids3);
check("move does not mutate the input", ids3.join() === "a,b,c");

// ---- how an entry is sent (multi-line paste) -----------------------------------------------------------------
const out = (c: Parameters<typeof entryOutput>[0], flip = false, def = true) => json(entryOutput(c, flip, def));
check("multi-line + Enter: paste, then a separate Enter", out(txt("echo a\necho b")) === json([{ paste: "echo a\necho b" }, { send: "\r" }]), out(txt("echo a\necho b")));
check("multi-line without Enter: paste only", out(txt("echo a\necho b", false)) === json([{ paste: "echo a\necho b" }]));
check("multi-line: X flips the Enter once", out(txt("echo a\necho b"), true) === json([{ paste: "echo a\necho b" }]));
check("single line: raw bytes with Enter", out(txt("ls")) === json([{ send: "ls\r" }]));
check("single line without Enter", out(txt("ls", false)) === json([{ send: "ls" }]));
check("tokens + newline are not pasted", out(txt("a\n{tab}")) === json([{ send: "a\n\t\r" }]), out(txt("a\n{tab}")));
check("key entry sends bytes", out({ kind: "keys", label: "x", keys: "ctrl+c" } as never) === json([{ send: "\x03" }]));
check("chord entry sends bytes", out({ kind: "chord", label: "x", key: "z", ctrl: true }) === json([{ send: "\x1a" }]));
check("empty text sends nothing without Enter", out(txt("", false)) === json([]));

// ---- launchers (panel menu next to "Add Terminal") ---------------------------------------------------------------
const L = (id: string, name: string, command = ""): Launcher => ({ id, name, command });
const abc = [L("a", "A"), L("b", "B"), L("c", "C")];
const lnames = (l: Launcher[]) => l.map((x) => x.name).join("");
check("launcher moves down", lnames(moveLauncher(abc, "a", 1)) === "BAC");
check("launcher moves up", lnames(moveLauncher(abc, "c", -1)) === "ACB");
check("launcher cannot leave the list", moveLauncher(abc, "a", -1) === abc && moveLauncher(abc, "c", 1) === abc && moveLauncher(abc, "zz", 1) === abc);
check("moving does not mutate", lnames(abc) === "ABC");
check("launcher update patches only that one", json(updateLauncher(abc, "b", { command: "x" }).map((x) => x.command)) === json(["", "x", ""]));
check("launcher removal", lnames(removeLauncher(abc, "b")) === "AC");
check("label: name, else command, else fallback", launcherLabel(L("a", " Claude ", "claude"), "?") === "Claude" && launcherLabel(L("a", "", "htop"), "?") === "htop" && launcherLabel(L("a", " ", " "), "?") === "?");
check("new launchers get distinct ids", newLauncher().id !== newLauncher().id);
check("stored junk is dropped", json(sanitizeLaunchers("x")) === "[]" && sanitizeLaunchers([null, 3, { name: "n", command: 5 }]).length === 1 && sanitizeLaunchers([{ id: "k", name: "n" }])[0].command === "");

// ---- panel labels ------------------------------------------------------------------------------------------
check("short command: plain program", shortCommand("claude") === "claude" && shortCommand("  htop -d 5 ") === "htop");
check("short command: path and exec are dropped", shortCommand("/usr/bin/claude --resume") === "claude" && shortCommand("exec cat") === "cat");
check("short command: the last step wins", shortCommand("cd ~/src/app && claude") === "claude" && shortCommand("a; b || c") === "c");
check("short command: empty", shortCommand("") === "" && shortCommand("  ") === "");
const tl = (title: string, command: string) => terminalLabel({ id: "8e58b2cd-0000", title, command }, "Shell");
check("label: the title wins", tl("my title", "claude") === "my title");
check("label: no title shows the short command and the id", tl("", "cd ~/src/app && claude --resume abc") === "claude 8e58");
check("label: no title, no command", tl("", "") === "Shell 8e58");

console.log(fail ? `${fail} FAILED` : "ALL PASSED");
process.exit(fail ? 1 : 0);
