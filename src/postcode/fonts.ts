import { loadFont } from "@remotion/fonts";
import { getInfo as getInterInfo } from "@remotion/google-fonts/Inter";
import { getInfo as getMonoInfo } from "@remotion/google-fonts/JetBrainsMono";
import { getInfo as getSansInfo } from "@remotion/google-fonts/NotoSansSC";
import { staticFile } from "remotion";
import { INTER_DIR, localFontPath, MONO_DIR, NOTO_DIR, notoSubsetsCjkFirst, withoutAscii } from "../intro/font-subsets";
import { ALL_TEXT_PC } from "./timeline";

// Chinese: Noto Sans SC slices for the film's text only (`npm run fonts:postcode`).
// Latin letters and digits: Inter. Code: JetBrains Mono. The CJK face is
// registered without ASCII, so digits always come from Inter.
export const SANS = "NotoSansSC-PC";
export const INTER = "Inter-PC";
export const MONO_FACE = "JetBrainsMono-PC";

const inter = getInterInfo();
const mono = getMonoInfo();
const sans = getSansInfo();
const files = (info: { fonts: unknown }) => (info.fonts as { normal: Record<string, Record<string, string>> }).normal["400"];
const ranges = sans.unicodeRanges as Record<string, string>;

for (const subset of notoSubsetsCjkFirst(ALL_TEXT_PC, ranges, inter.unicodeRanges.latin)) {
  const range = withoutAscii(ranges[subset]);
  if (!range) continue;
  loadFont({ family: SANS, url: staticFile(localFontPath(NOTO_DIR, files(sans)[subset])), weight: "100 900", unicodeRange: range });
}
loadFont({ family: INTER, url: staticFile(localFontPath(INTER_DIR, files(inter).latin)), weight: "100 900", unicodeRange: inter.unicodeRanges.latin });
loadFont({ family: MONO_FACE, url: staticFile(localFontPath(MONO_DIR, files(mono).latin)), weight: "100 800", unicodeRange: mono.unicodeRanges.latin });

export const ZH = `"${SANS}", "${INTER}", sans-serif`;
export const EN = `"${INTER}", "${SANS}", sans-serif`;
export const MONO = `"${MONO_FACE}", "${SANS}", monospace`;
