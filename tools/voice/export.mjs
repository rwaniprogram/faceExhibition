// Writes exhibit/voice/lines.json (id -> sentence) from exhibit/script.js, for make.py.
//   node tools/voice/export.mjs && python tools/voice/make.py
import { writeFileSync } from "node:fs";
import { allLines } from "../../exhibit/script.js";
const lines = allLines();
writeFileSync(new URL("../../exhibit/voice/lines.json", import.meta.url), JSON.stringify(lines, null, 1) + "\n");
console.log(Object.keys(lines).length, "lines");
