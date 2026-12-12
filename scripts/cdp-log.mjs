// Print console messages and exceptions from a CDP target for N seconds.
// Usage (in node container): node /s/cdp-log.mjs <seconds> [target title]
const secs = Number(process.argv[2] || 10);
const want = process.argv[3] || "Steam Big Picture Mode";
const list = await (await fetch("http://localhost:8080/json")).json();
const target = list.find((t) => t.title === want);
if (!target) { console.error("no target", want); process.exit(2); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
ws.onopen = () => { ws.send(JSON.stringify({ id: 1, method: "Runtime.enable" })); ws.send(JSON.stringify({ id: 2, method: "Log.enable" })); };
const fmt = (a) => (a.value !== undefined ? a.value : a.description ?? a.type);
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.method === "Runtime.consoleAPICalled") console.log(`[${d.params.type}]`, d.params.args.map(fmt).join(" ").slice(0, 400));
  else if (d.method === "Runtime.exceptionThrown") { const e = d.params.exceptionDetails; console.log("[EXCEPTION]", (e.exception?.description || e.text).slice(0, 800)); }
  else if (d.method === "Log.entryAdded") console.log(`[log:${d.params.entry.level}]`, d.params.entry.text.slice(0, 300), d.params.entry.url || "");
};
setTimeout(() => process.exit(0), secs * 1000);
