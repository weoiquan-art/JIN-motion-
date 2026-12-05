import { loadFont } from "@remotion/fonts";
import { getInfo as getSerifInfo } from "@remotion/google-fonts/NotoSerifSC";
import { staticFile } from "remotion";
import { localFontPath, SERIF_DIR } from "../intro/font-subsets";
import { ALL_TEXT_MK } from "./content.ts";
import { serifSubsetsFor } from "./font-subsets.ts";

// One serif for everything (Noto Serif SC, its own Latin slice for MERDEKA and the
// numbers), from public/fonts (npm run fonts:merdeka). A missing file stops the render.
export const SERIF_FACE = "NotoSerifSC-MK";
const serif = getSerifInfo();
const ranges = serif.unicodeRanges as Record<string, string>;
const files = (serif.fonts as unknown as { normal: Record<string, Record<string, string>> }).normal["400"];
for (const s of serifSubsetsFor(ALL_TEXT_MK, ranges)) {
  loadFont({ family: SERIF_FACE, url: staticFile(localFontPath(SERIF_DIR, files[s])), weight: "200 900", unicodeRange: ranges[s] });
}
export const SERIF = `"${SERIF_FACE}", serif`;
