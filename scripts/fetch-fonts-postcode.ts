// Downloads the Noto Sans SC slices (and Inter / JetBrains Mono) that the
// Postcode film's on-screen text needs into public/fonts/, skipping files
// that are already there. The text lives in src/postcode/content.ts; timeline.ts
// collects it. Re-run after editing the text:  npm run fonts:postcode

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { getInfo as getInterInfo } from "@remotion/google-fonts/Inter";
import { getInfo as getMonoInfo } from "@remotion/google-fonts/JetBrainsMono";
import { getInfo as getSansInfo } from "@remotion/google-fonts/NotoSansSC";
import { INTER_DIR, localFontPath, MONO_DIR, NOTO_DIR, notoSubsetsCjkFirst } from "../src/intro/font-subsets.ts";
import { ALL_TEXT_PC } from "../src/postcode/timeline.ts";

const inter = getInterInfo();
const mono = getMonoInfo();
const sans = getSansInfo();
const files = (info: { fonts: unknown }) => (info.fonts as { normal: Record<string, Record<string, string>> }).normal["400"];

const subsets = notoSubsetsCjkFirst(ALL_TEXT_PC, sans.unicodeRanges as Record<string, string>, inter.unicodeRanges.latin);
const jobs = [
  ...subsets.map((s) => ({ dir: NOTO_DIR, url: files(sans)[s] })),
  { dir: INTER_DIR, url: files(inter).latin },
  { dir: MONO_DIR, url: files(mono).latin },
];

let fetched = 0;
for (const { dir, url } of jobs) {
  const out = join("public", localFontPath(dir, url));
  if (existsSync(out)) continue;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  mkdirSync(dirname(out), { recursive: true });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(out, buf);
  fetched++;
  console.log(`${out}  ${buf.length} bytes`);
}
console.log(`Postcode: Noto Sans SC ${subsets.length} slices (${fetched} files downloaded now): ${subsets.join(" ")}`);
