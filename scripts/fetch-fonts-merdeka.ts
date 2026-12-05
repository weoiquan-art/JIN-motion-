// Downloads the Noto Serif SC slices the Merdeka film's text needs into public/fonts/
// (Latin and digits from the serif's own "latin" slice: the film is set in one serif, like
// the 43.03 reference). Skips files that are already there. Re-run after editing
// src/merdeka/content.ts:  npm run fonts:merdeka

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { getInfo as getSerifInfo } from "@remotion/google-fonts/NotoSerifSC";
import { localFontPath, SERIF_DIR } from "../src/intro/font-subsets.ts";
import { ALL_TEXT_MK } from "../src/merdeka/content.ts";
import { serifSubsetsFor } from "../src/merdeka/font-subsets.ts";

const serif = getSerifInfo();
const files = (serif.fonts as unknown as { normal: Record<string, Record<string, string>> }).normal["400"];
const subsets = serifSubsetsFor(ALL_TEXT_MK, serif.unicodeRanges as Record<string, string>);
let fetched = 0;
for (const s of subsets) {
  const url = files[s];
  const out = join("public", localFontPath(SERIF_DIR, url));
  if (existsSync(out)) continue;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  mkdirSync(dirname(out), { recursive: true });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(out, buf);
  fetched++;
  console.log(`${out}  ${buf.length} bytes`);
}
console.log(`Merdeka: Noto Serif SC ${subsets.length} slices (${fetched} downloaded now): ${subsets.join(" ")}`);
