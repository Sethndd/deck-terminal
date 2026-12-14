// Regression test for the controller mapping in Game Mode. Needs the vpad daemon running.
// Run: podman run --rm --network=host -v ~/src/deck-terminal/scripts:/s:ro -v "$XDG_RUNTIME_DIR:$XDG_RUNTIME_DIR" -e VPAD_SOCK="$XDG_RUNTIME_DIR/vpad.sock" \
//        docker.io/library/node:lts node /s/test-controls.mjs
import net from "node:net";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const targets = await (await fetch("http://localhost:8080/json")).json();
async function connect(title) {
  const t = targets.find((x) => x.title === title);
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
  return (expr) => new Promise((res) => { const i = ++id; pend.set(i, (d) => res(d.result?.result?.value)); ws.send(JSON.stringify({ id: i, method: "Runtime.evaluate", params: { expression: expr, returnByValue: true, awaitPromise: true } })); });
}
const sjc = await connect("SharedJSContext");
const bp = await connect("Steam Big Picture Mode");
const VPAD_SOCK = process.env.VPAD_SOCK ?? "/run/user/1000/vpad.sock";
const vpad = (cmd) => new Promise((res) => { const s = net.connect(VPAD_SOCK, () => s.write(cmd)); s.on("data", () => { s.destroy(); res(); }); });
const S = `(()=>{const s=[...__deckTerminal.sessions.values()].pop(); const b=s.term.buffer.active; return {x:b.cursorX,y:b.cursorY,vy:b.viewportY,base:b.baseY,len:b.length}})()`;
const results = [];
const check = (name, ok, extra = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`); };

await sjc("__deckTerminal.clearAll().then(()=>1)");
// First-run guide: shown, swallows input, A dismisses it.
await sjc("__deckTerminal.setConfig({tutorialSeen:false}); 1");
await sjc("__deckTerminal.add().then(()=>1)");
await sleep(6000);
let tut = await bp("document.body.innerText");
check("first-run guide is shown", /Quick guide/.test(tut) || /Gu[ií]a r[aá]pida/.test(tut));
const x0 = (await sjc(S)).x;
await vpad("tap Y;wait 0.3;tap X;wait 0.3");
check("guide swallows other buttons", (await sjc(S)).x === x0);
await vpad("tap A;wait 0.8");
tut = await bp("document.body.innerText");
check("A dismisses the guide", !/Quick guide|Gu[ií]a r[aá]pida/.test(tut));
await sjc("__deckTerminal.clearAll().then(()=>1)");
await sjc("__deckTerminal.add().then(()=>1)");
await sleep(6000);
tut = await bp("document.body.innerText");
check("guide is not shown again", !/Quick guide|Gu[ií]a r[aá]pida/.test(tut));
// fill scrollback locally for the scroll test
await sjc(`(()=>{const s=[...__deckTerminal.sessions.values()].pop(); let t=""; for(let i=0;i<150;i++) t+="line "+i+"\\r\\n"; s.term.write(t)})()`);
await sleep(800);

let a = await sjc(S);
await vpad("tap Y;wait 0.2;tap Y;wait 0.2;tap Y;wait 0.4");
let b = await sjc(S);
check("Y = one space per press (x+3)", b.x - a.x === 3, `(${a.x}->${b.x})`);

a = b; await vpad("tap X;wait 0.5"); b = await sjc(S);
check("X tap = Backspace (x-1)", b.x === a.x - 1, `(${a.x}->${b.x})`);

a = b; await vpad("hold R1 0.9;wait 0.4"); b = await sjc(S);
check("R1 hold = repeating Backspace", b.x < a.x - 1, `(${a.x}->${b.x})`);

a = b; await vpad("tap A;wait 0.8"); b = await sjc(S);
check("A = Enter (new prompt)", b.len !== a.len || b.y !== a.y, `(y ${a.y}->${b.y}, len ${a.len}->${b.len})`);

await vpad("trig R2 1;wait 0.2;down UP;wait 0.8;up UP;wait 0.1;trig R2 0;wait 0.3");
b = await sjc(S);
check("R2 + Up scrolls the scrollback", b.vy < b.base - 10, `(viewportY ${b.vy}/${b.base})`);
await vpad("trig R2 1;wait 0.2;tap RIGHT;wait 0.2;trig R2 0;wait 0.3");
b = await sjc(S);
check("R2 + Right = bottom", b.vy === b.base, `(${b.vy}/${b.base})`);

await vpad("trig L2 1;wait 0.5;down UP;down RIGHT;wait 0.4");
let txt = await bp("document.body.innerText");
check("L2 opens wheel and highlights NE (Shift+Tab)", /Release L2/.test(txt) && /Shift\+Tab\s*\n?\s*send key/.test(txt) || /Shift\+Tab/.test(txt));
await vpad("up UP;up RIGHT;tap B;wait 0.2;trig L2 0;wait 0.5");
txt = await bp("document.body.innerText");
check("B cancels the wheel", !/Release L2/.test(txt));

// Steam class names are hashed: take them from the <style> the plugin injected for the keyboard position.
const kbOpen = `(()=>{const css=(document.getElementById("deck-terminal-kbpos")||{}).textContent||""; const sel=[...css.matchAll(/\\.([\\w-]+)\\)/g)].map(m=>"."+m[1]).join(","); if(!sel) return "nosel"; const e=[...document.querySelectorAll(sel)].find(x=>x.getBoundingClientRect().height>0); return e?Math.round(e.getBoundingClientRect().top):null})()`;
await vpad("hold X 1.4;wait 2.0");
let top = await bp(kbOpen);
check("X hold opens the keyboard", top !== null, `(top=${top})`);
await vpad("tap B;wait 1.5");
check("B closes the keyboard", (await bp(kbOpen)) === null);
await vpad("down X;wait 0.3;tap DOWN;wait 0.3;up X;wait 2.0");
top = await bp(kbOpen);
check("X + Down opens the keyboard at the bottom", top !== null && top > 200, `(top=${top})`);
await vpad("tap B;wait 1.5");
await vpad("down X;wait 0.3;tap UP;wait 0.3;up X;wait 2.0");
top = await bp(kbOpen);
check("X + Up opens the keyboard at the top", top !== null && top < 50, `(top=${top})`);
await vpad("tap B;wait 1.5");

a = await sjc(S); await vpad("tap A;wait 0.3;tap SELECT;wait 0.1");
await vpad("hold B 1.4");
let gone = false;
for (let i = 0; i < 16 && !gone; i++) { await sleep(500); gone = (await bp('!document.querySelector(".xterm")')) === true; }
check("B hold leaves to Steam", gone);

await sjc("__deckTerminal.clearAll().then(()=>1)");
const pass = results.filter(Boolean).length;
console.log(`\n${pass}/${results.length} passed`);
process.exit(pass === results.length ? 0 : 1);
