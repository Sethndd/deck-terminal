#!/usr/bin/env bash
# Build a release ZIP that Decky can install via "Manual Plugin Install" (URL to a .zip).
# Layout follows the Decky plugin template: a single top-level folder with dist/, plugin.json, package.json,
# main.py, LICENSE and the vendored Python modules. Run the build first (see CLAUDE.md); output goes to release/.
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SRC"
[ -f dist/index.js ] || { echo "dist/index.js is missing: build the plugin first (see CLAUDE.md)." >&2; exit 1; }
if [ -n "$(find src -newer dist/index.js -type f -print -quit)" ]; then
  echo "WARNING: src/ has files newer than dist/index.js; rebuild before releasing." >&2
fi
python3 -I - "$SRC" <<'PY'
import json, os, sys, zipfile
src = sys.argv[1]
meta = json.load(open(os.path.join(src, "package.json")))
folder = meta["name"]
out_dir = os.path.join(src, "release")
os.makedirs(out_dir, exist_ok=True)
out = os.path.join(out_dir, f"{folder}-v{meta['version']}.zip")
files = ["dist/index.js", "plugin.json", "package.json", "main.py", "LICENSE", "THIRD_PARTY_LICENSES", "README.md", "assets/NERD_FONTS_LICENSE"]
for root, dirs, names in os.walk(os.path.join(src, "py_modules")):
    dirs[:] = [d for d in dirs if d != "__pycache__"]
    files += [os.path.relpath(os.path.join(root, n), src) for n in names if not n.endswith(".pyc")]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(files):
        z.write(os.path.join(src, f), f"{folder}/{f}")
print(f"Wrote {out} ({len(files)} files)")
PY
