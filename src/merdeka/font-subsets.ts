// Which Noto Serif SC slices a text needs (no imports: the font script runs it in Node).
// Throws on a character no slice covers, so nothing falls back to a system font silently.

const inRanges = (ranges: string, cp: number) =>
  ranges.split(",").some((part) => {
    const [a, b] = part.trim().replace(/^U\+/i, "").split("-");
    const lo = parseInt(a, 16);
    const hi = parseInt(b ?? a, 16);
    return cp >= lo && cp <= hi;
  });

export const serifSubsetsFor = (text: string, ranges: Record<string, string>): string[] => {
  const out = new Set<string>();
  for (const ch of new Set(text)) {
    if (ch.trim() === "") continue;
    const cp = ch.codePointAt(0) as number;
    // prefer the "latin" slice for ASCII and Latin-1, then the numbered CJK slices
    const order = Object.keys(ranges).sort((x, y) => (x === "latin" ? -1 : y === "latin" ? 1 : 0));
    const hit = order.find((k) => inRanges(ranges[k], cp));
    if (!hit) throw new Error(`Character "${ch}" (U+${cp.toString(16)}) is not in Noto Serif SC`);
    out.add(hit);
  }
  return [...out].sort();
};
