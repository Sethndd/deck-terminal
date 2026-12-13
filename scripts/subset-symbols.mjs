// Regenerates assets/DeckTerminalSymbols.woff2 from Nerd Fonts "Symbols Only" (MIT), keeping only permissive icon sets.
// 1) curl -L -o syms.zip https://github.com/ryanoasis/nerd-fonts/releases/latest/download/NerdFontsSymbolsOnly.zip
//    and unzip it into a folder (read its LICENSE and README to re-check icon-set licenses);
// 2) in a node container: npm i subset-font && node subset-symbols.mjs <dir with SymbolsNerdFontMono-Regular.ttf> <out dir>
import fs from "node:fs";
import subsetFont from "subset-font";
const [inDir, outDir] = process.argv.slice(2);
// Powerline, Powerline Extra/FA-ext, Seti, Devicons, Font Awesome, Octicons. NOT: Font Logos, Material Design, Codicons, OFL sets.
const ranges = [[0xe0a0, 0xe0a3], [0xe0b0, 0xe0d7], [0xe200, 0xe2a9], [0xe5fa, 0xe6b7], [0xe700, 0xe7c5], [0xf000, 0xf2e0], [0xf400, 0xf532]];
let text = "";
for (const [a, b] of ranges) for (let c = a; c <= b; c++) text += String.fromCodePoint(c);
const out = await subsetFont(fs.readFileSync(`${inDir}/SymbolsNerdFontMono-Regular.ttf`), text, { targetFormat: "woff2" });
fs.writeFileSync(`${outDir}/DeckTerminalSymbols.woff2`, out);
console.log("bytes:", out.length);
