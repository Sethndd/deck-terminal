// Evaluate a JS expression in Steam's Game Mode UI over CDP. Run inside the node container:
//   podman run --rm --network=host -v ~/src/deck-terminal/scripts:/s:ro docker.io/library/node:lts node /s/cdp.mjs '<expr>'
// Target: "Steam Big Picture Mode" (exists only in Game Mode); falls back to SharedJSContext.
const expr = process.argv[2];
const list = await (await fetch("http://localhost:8080/json")).json();
// Optional 2nd arg: exact target title (e.g. SharedJSContext).
const want = process.argv[3];
const target = want
  ? list.find((t) => t.title === want)
  : list.find((t) => t.title === "Steam Big Picture Mode") || list.find((t) => t.title === "SharedJSContext");
if (!target) { console.error("No CDP target. Titles:", list.map((t) => t.title)); process.exit(2); }
console.error("target:", target.title);
const ws = new WebSocket(target.webSocketDebuggerUrl);
ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate",
  params: { expression: expr, returnByValue: true, awaitPromise: true } }));
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id === 1) { console.log(JSON.stringify(d.result?.result?.value ?? d.result, null, 2)); ws.close(); }
};
setTimeout(() => process.exit(3), 10000);
