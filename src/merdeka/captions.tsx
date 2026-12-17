import React, { createContext, useContext } from "react";
import { clamp, whip } from "../postcode/anim.ts";
import { type Cap, type Lang, TEXT } from "./content.ts";
import { SERIF } from "./fonts";
import { C } from "./style.ts";

// Subtitles, fifth version. JIN: not three languages on one picture; the language is a parameter
// (Chinese large + English small this time, Malay later); two lines a card at most, large enough
// to read on a phone. The composition's `lang` prop reaches every scene through LangContext.

export const LangContext = createContext<Lang>("zh");
export const useLang = () => useContext(LangContext);

/** Every card of the film (anything with zh and en lines). */
const allCaps = (v: unknown): Cap[] => (v && typeof v === "object" ? ("zh" in v && "en" in v ? [v as Cap] : Object.values(v).flatMap(allCaps)) : []);
/** The cards that have no line in `lang` yet: a render in that language stops on them. */
export const missingIn = (lang: Lang) => allCaps(TEXT).filter((c) => !c[lang]);
/** The main line of a card in `lang`. */
export const mainOf = (c: Cap, lang: Lang) => {
  const v = c[lang];
  if (!v) {
    const list = missingIn(lang)
      .map((m) => `  · ${m.en}`)
      .join("\n");
    throw new Error(`No ${lang} subtitles yet for:\n${list}\nWrite them in src/merdeka/content.ts (the "${lang}" field) and run npm run fonts:merdeka.`);
  }
  return v;
};

// rough widths in em, to fit a line into the frame (CJK and full-width marks 1 em; digits and
// Latin about half)
const emsOf = (t: string, latin = 0.5) => {
  let w = 0;
  for (const ch of t) {
    const cp = ch.codePointAt(0) ?? 0;
    if (ch === " ") w += 0.28;
    else if (cp >= 0x2e80 || (cp >= 0x2010 && cp <= 0x201f) || ch === "…") w += cp >= 0x2e80 ? 1 : 0.9;
    else if (/[A-Z]/.test(ch)) w += 0.66;
    else w += latin;
  }
  return w;
};
/** The largest size up to `max` at which the line fits `width` px. */
export const fitSize = (t: string, max: number, width = 960) => Math.min(max, Math.floor(width / emsOf(t)));

// a tight dark outline under the soft shadow, for lines over bright pictures
const STRONG = "0 0 2px rgba(0,0,0,0.95), 0 1px 4px rgba(0,0,0,0.9), 0 2px 14px rgba(0,0,0,0.85)";

/** The two lines of a card: the main language large, English small under it. */
export const CapLines: React.FC<{ cap: Cap; big?: number; small?: number; gold?: boolean; width?: number; gap?: number; align?: "center" | "left" | "right"; strong?: boolean }> = ({ cap, big = 56, small = 32, gold = false, width = 960, gap = 14, align = "center", strong = false }) => {
  const lang = useLang();
  const main = mainOf(cap, lang);
  const bs = fitSize(main, big, width);
  const ss = fitSize(cap.en, small, width);
  return (
    <div style={{ textAlign: align, fontFamily: SERIF }}>
      <div
        style={{
          fontSize: bs,
          fontWeight: 800,
          lineHeight: 1.18,
          whiteSpace: "nowrap",
          ...(gold
            ? { paddingBottom: "0.2em", marginBottom: "-0.2em", background: `linear-gradient(180deg, ${C.goldHi} 12%, ${C.gold} 45%, ${C.goldLo} 82%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: `drop-shadow(0 0 ${bs * 0.16}px rgba(255,200,110,0.45))` }
            : { color: C.cream, textShadow: strong ? STRONG : "0 2px 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.9)" }),
        }}
      >
        {main}
      </div>
      <div style={{ fontSize: ss, fontWeight: 600, lineHeight: 1.2, marginTop: gap, whiteSpace: "nowrap", color: strong ? "rgba(244,241,234,0.96)" : "rgba(244,241,234,0.82)", textShadow: strong ? STRONG : "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)" }}>{cap.en}</div>
    </div>
  );
};

/** A card that lands on frame `from` (a cut) and is gone on frame `to` (the next cut it leaves on),
 *  fading over the 3 frames before it: sixth version, JIN: the words and the picture must change
 *  together. Centred at y, over a dark band that stays dark across a whole line, with outlined text
 *  (the cards also sit over bright pictures, where a fainter band left the English hard to read). */
export const CapCard: React.FC<{ cap: Cap; s: number; from: number; to: number; y?: number; big?: number; small?: number; gold?: boolean; band?: number }> = ({ cap, s, from, to, y = 1300, big, small, gold, band = 0.85 }) => {
  if (s < from - 0.75 || s >= to) return null;
  const k = whip(s - from, 0.25, 9);
  const out = clamp((s - (to - 3)) / 3);
  const a = clamp(k * 1.2) * (1 - out);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: y - 90, height: 300, opacity: a * band, background: "radial-gradient(ellipse 66% 48% at 50% 50%, rgba(3,5,10,0.94) 0%, rgba(3,5,10,0.78) 45%, rgba(3,5,10,0) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: y, opacity: a, transform: `translateY(${(1 - k) * 22}px)` }}>
        <CapLines cap={cap} big={big} small={small} gold={gold} strong />
      </div>
    </>
  );
};
