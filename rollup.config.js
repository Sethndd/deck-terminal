import deckyPlugin from "@decky/rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import importCss from "rollup-plugin-import-css";
import { readFileSync } from "node:fs";

// Inline .woff2 files as data URLs (the plugin ships as a single JS file).
const inlineWoff2 = () => ({
  name: "inline-woff2",
  load(id) {
    if (!id.endsWith(".woff2")) return null;
    return `export default "data:font/woff2;base64,${readFileSync(id).toString("base64")}";`;
  },
});

export default deckyPlugin({
  plugins: [
    nodeResolve({ browser: true, preferBuiltins: false }),
    // CSS is imported as a string and injected by the code (see src/steam/style.ts).
    importCss({ modules: false }),
    inlineWoff2(),
  ],
});
