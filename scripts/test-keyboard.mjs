// Smoke test for the two things a Steam/Decky update has broken before: the shell cursor and the Steam keyboard.
// Needs Game Mode + the vpad daemon. Opens ITS OWN terminal and closes it at the end; it never calls clearAll(),
// so live sessions survive (the UI does navigate to the test terminal while it runs).
// Run with scripts/test-keyboard.sh.
import net from "node:net";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const targets = await (await fetch("http://localhost:8080/json")).json();
async function connect(title) {
  const t = targets.find((x) => x.title === title);
  if (!t) throw new Error(`CDP target not found: ${title}`);
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
  return (expr) => new Promise((res) => {
    const i = ++id;
    pend.set(i, (d) => res(d.result?.result?.value));
    ws.send(JSON.stringify({ id: i, method: "Runtime.evaluate", params: { expression: expr, returnByValue: true, awaitPromise: true } }));
  });
}
const sjc = await connect("SharedJSContext");
const bp = await connect("Steam Big Picture Mode");
const VPAD_SOCK = process.env.VPAD_SOCK ?? "/run/user/1000/vpad.sock";
const vpad = (cmd) => new Promise((res) => { const s = net.connect(VPAD_SOCK, () => s.write(cmd)); s.on("data", () => { s.destroy(); res(); }); });
const results = [];
const check = (name, ok, extra = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`); };

const before = new Set(await sjc("[...__deckTerminal.sessions.keys()]"));
await sjc("__deckTerminal.add().then(()=>1)");
await sleep(5000);
const id = (await sjc("[...__deckTerminal.sessions.keys()]")).find((k) => !before.has(k));
if (!id) throw new Error("test terminal was not created");
const curX = `__deckTerminal.sessions.get(${JSON.stringify(id)}).term.buffer.active.cursorX`;

// Cursor: xterm draws none until it is initialized; a plain shell must show one.
check("shell cursor is drawn", await bp(`!!document.querySelector(".xterm-rows .xterm-cursor")`));

// Keyboard: hold X opens Steam's keyboard; it must float over the page and stay open past the old 3 s timeout.
const x0 = await sjc(curX);
// Diagnostics: the page drops pending holds when its window loses focus, so log blur/focus during the test.
await bp(`window.__dtWin=[]; for (const t of ["blur","focus"]) window.addEventListener(t,()=>window.__dtWin.push(t+"@"+Math.round(performance.now())))`);
await sjc("__deckTerminal.trace.push('--- test: hold X')");
await vpad(`hold X ${process.env.KB_HOLD ?? "1.3"}`); // KB_HOLD: seconds X is held (holdMs defaults to 1 s)
await sleep(1500);
// Kept for the failure report: what the page saw for X (button ids are Steam's: 1 A, 2 B, 3 X, 4 Y). On a good run the X
// release goes to Steam's keyboard, so only "down 3" is logged.
const tr = (await sjc("__deckTerminal.trace.slice(__deckTerminal.trace.lastIndexOf('--- test: hold X'))")) ?? [];
const kb = await bp(`(()=>{const e=document.querySelector("[data-dt-kb]"); const r=e?.getBoundingClientRect(); return {showing:!!document.querySelector(".VirtualKeyboardVisible"), tagged:!!e, h:r?Math.round(r.height):0, pos:e?getComputedStyle(e).position:null}})()`);
check("Steam reports the keyboard as showing", kb.showing);
check("keyboard element found and tagged", kb.tagged && kb.h > 0, JSON.stringify(kb));
check("keyboard floats over the page (position: fixed)", kb.pos === "fixed");
await sleep(4000);
check("keyboard still open after 5 s", await bp(`!!document.querySelector(".VirtualKeyboardVisible")`));
// Diagnostics: where is the gamepad focus (.gpfocus) before A, and did A reach the page (button id 1) or Steam's keyboard?
const gp = await bp(`[...document.querySelectorAll(".gpfocus")].map(e=>({inKb:!!e.closest("[data-dt-kb]"),tag:e.tagName,txt:(e.textContent||"").trim().slice(0,12)})).slice(0,6)`);
await sjc("__deckTerminal.trace.push('--- test: tap A')");
await vpad("tap A;wait 0.6");
const trA = (await sjc("__deckTerminal.trace.slice(__deckTerminal.trace.lastIndexOf('--- test: tap A'))")) ?? [];
check("a key typed on the Steam keyboard reaches the shell", (await sjc(curX)) === x0 + 1, `(x ${x0}->${await sjc(curX)})`);
await vpad("tap B;wait 1.2");
check("B closes the keyboard and untags it", await bp(`!document.querySelector(".VirtualKeyboardVisible") && !document.querySelector("[data-dt-kb]")`));

await sjc(`__deckTerminal.destroy(${JSON.stringify(id)}).then(()=>1)`);
const ok = results.every(Boolean);
if (!ok) {
  // Context for a failure. Two different failures were seen once each and never reproduced (keyboard did not open; keyboard
  // showed but A did not reach it): this report is what is needed to tell which one it is.
  console.log("page events after hold X:", JSON.stringify(tr.slice(1)));
  console.log("window blur/focus:", JSON.stringify(await bp("window.__dtWin")));
  console.log("gamepad focus before A:", JSON.stringify(gp), "| page events after A:", JSON.stringify(trA.slice(1)));
  console.log("recent trace:", JSON.stringify((await sjc("__deckTerminal.trace.slice(-8)")) ?? []));
  console.log("guide visible:", await bp(`/Quick guide|Gu[ií]a r[aá]pida/.test(document.body.innerText)`));
}
console.log(ok ? "ALL PASSED" : "FAILED");
process.exit(ok ? 0 : 1);
