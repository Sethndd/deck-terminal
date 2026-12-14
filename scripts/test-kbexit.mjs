// Repeats: open terminal, X+Up keyboard, B closes it, hold B. Prints pass/fail and the trace on failure.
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
const sjc = await connect("SharedJSContext"); const bp = await connect("Steam Big Picture Mode");
const VPAD_SOCK = process.env.VPAD_SOCK ?? "/run/user/1000/vpad.sock";
const vpad = (cmd) => new Promise((res) => { const s = net.connect(VPAD_SOCK, () => s.write(cmd)); s.on("data", () => { s.destroy(); res(); }); });
const N = Number(process.argv[2] || 5), gap = Number(process.argv[3] || 1.5);
let ok = 0;
for (let i = 1; i <= N; i++) {
  await sjc("__deckTerminal.clearAll().then(()=>1)"); await sjc("__deckTerminal.trace=[]; __deckTerminal.add().then(()=>1)"); await sleep(5000);
  await vpad(`down X;wait 0.3;tap UP;wait 0.3;up X;wait 2.0;tap B;wait ${gap}`);
  await vpad("hold B 1.4");
  let gone = false; for (let k = 0; k < 16 && !gone; k++) { await sleep(500); gone = (await bp('!document.querySelector(".xterm")')) === true; }
  console.log(`try ${i}: ${gone ? "left" : "STUCK"}`); if (gone) ok++;
  else { console.log("trace:", JSON.stringify(await sjc("__deckTerminal.trace.slice(-14)"))); console.log("active:", await bp("document.activeElement.tagName+'.'+document.activeElement.className.toString().slice(0,50)")); await vpad("tap B;wait 1;hold B 1.4;wait 2"); }
}
await sjc("__deckTerminal.clearAll().then(()=>1)");
console.log(`${ok}/${N}`);
