// Checks for the OSC 52 payload decoder. Run: podman run --rm -v "$PWD":/src:Z -w /src docker.io/library/node:lts npx --yes tsx tests/osc52.test.ts
import { decodeOsc52 } from "../src/terminal/osc52";
let fail = 0;
const eq = (name: string, got: string | null, want: string | null) => {
  const ok = got === want;
  if (!ok) fail++;
  console.log(ok ? "ok  " : "FAIL", name, JSON.stringify(got), ok ? "" : "want " + JSON.stringify(want));
};
const b64 = (s: string) => Buffer.from(s, "utf-8").toString("base64");
eq("plain text", decodeOsc52("c;" + b64("hello")), "hello");
eq("empty target list", decodeOsc52(";" + b64("hello")), "hello");
eq("several targets", decodeOsc52("pc;" + b64("hello")), "hello");
eq("utf-8 and newline", decodeOsc52("c;" + b64("línea ñ ✓\nsegunda")), "línea ñ ✓\nsegunda");
eq("read request is never answered", decodeOsc52("c;?"), null);
eq("empty payload", decodeOsc52("c;"), null);
eq("no separator", decodeOsc52("garbage"), null);
eq("invalid base64", decodeOsc52("c;***"), null);
eq("invalid utf-8", decodeOsc52("c;" + Buffer.from([0xff, 0xfe]).toString("base64")), null);
console.log(fail ? `${fail} FAILED` : "ALL PASSED");
process.exit(fail ? 1 : 0);
