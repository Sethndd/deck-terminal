import deckyPlugin from "@decky/rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import importCss from "rollup-plugin-import-css";

export default deckyPlugin({
  plugins: [
    nodeResolve({ browser: true, preferBuiltins: false }),
    // CSS is imported as a string and injected by the code (see src/steam/style.ts).
    importCss({ modules: false }),
  ],
});
