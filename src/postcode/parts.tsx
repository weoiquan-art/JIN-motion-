import React from "react";
import { clamp, pop, whip } from "./anim.ts";
import { EN, ZH } from "./fonts";
import { C } from "./theme.ts";

// ------------------------------------------------------------------ 7-segment read-out
// Segments a–g of a digit in a 1 × 2 box (x right, y down).
const SEG: Record<string, [number, number, number, number]> = {
  a: [0.12, 0, 0.88, 0],
  b: [1, 0.08, 1, 0.92],
  c: [1, 1.08, 1, 1.92],
  d: [0.12, 2, 0.88, 2],
  e: [0, 1.08, 0, 1.92],
  f: [0, 0.08, 0, 0.92],
  g: [0.12, 1, 0.88, 1],
};
const DIGIT: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgedc",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
  "-": "g",
  "_": "d",
  " ": "",
};

// A row of 7-segment digits. `lit(i)` gives 0..1 brightness per digit and
// `color(i)` its colour, so a read-out can highlight the first two digits.
export const Led: React.FC<{
  x: number;
  y: number;
  text: string;
  h: number;
  lit?: (i: number) => number;
  color?: (i: number) => string;
  gap?: number;
}> = ({ x, y, text, h, lit = () => 1, color = () => C.amber, gap = 0.55 }) => {
  const w = h * 0.5;
  const sw = h * 0.11;
  const step = w + h * gap * 0.5;
  const total = step * text.length - h * gap * 0.5;
  return (
    <g transform={`translate(${x - total / 2} ${y - h / 2})`}>
      {[...text].map((ch, i) => {
        const on = DIGIT[ch] ?? "";
        const k = clamp(lit(i));
        const col = color(i);
        return (
          <g key={i} transform={`translate(${i * step} 0) skewX(-6)`}>
            {Object.entries(SEG).map(([name, [x1, y1, x2, y2]]) => {
              const active = on.includes(name);
              return (
                <line
                  key={name}
                  x1={x1 * w}
                  y1={(y1 * h) / 2}
                  x2={x2 * w}
                  y2={(y2 * h) / 2}
                  stroke={active ? col : "rgba(255,255,255,0.06)"}
                  strokeWidth={sw}
                  strokeLinecap="round"
                  opacity={active ? 0.15 + 0.85 * k : 1}
                  style={active && k > 0.5 ? { filter: `drop-shadow(0 0 ${h * 0.08}px ${col})` } : undefined}
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
};

// ------------------------------------------------------------------ envelope
// An envelope (HTML) with a big printed postcode. `hi` highlights the first two
// digits; `blank` draws empty slots instead of digits.
export const Envelope: React.FC<{
  x: number;
  y: number;
  w?: number;
  code: string;
  town?: string;
  hi?: number; // 0..1 highlight of the first two digits
  hiColor?: string;
  rot?: number;
  scale?: number;
  opacity?: number;
  blank?: boolean;
  cursor?: boolean;
  children?: React.ReactNode;
}> = ({ x, y, w = 560, code, town, hi = 0, hiColor = C.amber, rot = 0, scale = 1, opacity = 1, blank = false, cursor = false, children }) => {
  const h = w * 0.58;
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        transform: `rotate(${rot}deg) scale(${scale})`,
        opacity,
        borderRadius: w * 0.03,
        background: `linear-gradient(170deg, ${C.paper}, ${C.paperShade})`,
        boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
        overflow: "hidden",
      }}
    >
      {/* flap */}
      <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={`M 0 0 L ${w / 2} ${h * 0.42} L ${w} 0`} fill="none" stroke="rgba(40,48,63,0.18)" strokeWidth={3} />
      </svg>
      {/* stamp square */}
      <div style={{ position: "absolute", right: w * 0.05, top: w * 0.05, width: w * 0.13, height: w * 0.16, border: `3px dashed rgba(40,48,63,0.35)`, borderRadius: 4 }} />
      {/* address lines */}
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: w * 0.1, top: h * (0.42 + i * 0.1), width: w * (0.5 - i * 0.12), height: h * 0.035, background: "rgba(40,48,63,0.22)", borderRadius: 4 }} />
      ))}
      {/* postcode */}
      <div style={{ position: "absolute", left: w * 0.1, top: h * 0.62, fontFamily: EN, fontWeight: 800, fontSize: w * 0.15, letterSpacing: w * 0.012, color: C.paperInk, whiteSpace: "nowrap", lineHeight: 1 }}>
        {[...code].map((ch, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              minWidth: w * 0.1,
              textAlign: "center",
              borderBottom: blank ? `${w * 0.008}px solid ${C.paperInk}` : undefined,
              marginRight: blank ? w * 0.012 : 0,
              color: i < 2 && hi > 0 ? mixCss(C.paperInk, hiColor, hi) : C.paperInk,
              background: i < 2 && hi > 0 ? `rgba(255,181,71,${0.28 * hi})` : undefined,
              borderRadius: 6,
            }}
          >
            {blank && i < 2 ? (
              cursor && i === 0 ? (
                <span style={{ display: "inline-block", width: w * 0.035, height: w * 0.13, background: C.amber, verticalAlign: "middle" }} />
              ) : (
                " "
              )
            ) : (
              ch
            )}
          </span>
        ))}
        {town ? <span style={{ fontSize: w * 0.06, fontWeight: 700, marginLeft: w * 0.03, letterSpacing: 0 }}>{town}</span> : null}
      </div>
      {children}
    </div>
  );
};
const mixCss = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a);
  const y = p(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t))).join(",")})`;
};

// A rubber stamp that slams down on frame `at`.
export const Stamp: React.FC<{ at: number; s: number; zh: string; en: string; color?: string; x: number; y: number; rot?: number; size?: number }> = ({
  at,
  s,
  zh,
  en,
  color = C.red,
  x,
  y,
  rot = -8,
  size = 40,
}) => {
  const t = s - at;
  if (t < -0.75) return null;
  const k = 1.6 - 0.6 * whip(t, 0.2, 7);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${k})`,
        opacity: pop(t, 3),
        border: `${size * 0.12}px solid ${color}`,
        borderRadius: size * 0.25,
        padding: `${size * 0.2}px ${size * 0.45}px`,
        color,
        textAlign: "center",
        whiteSpace: "nowrap",
        background: "rgba(255,255,255,0.04)",
      }}
    >
      <div style={{ fontFamily: ZH, fontSize: size, fontWeight: 900, letterSpacing: size * 0.08 }}>{zh}</div>
      <div style={{ fontFamily: EN, fontSize: size * 0.42, fontWeight: 800, letterSpacing: size * 0.04 }}>{en}</div>
    </div>
  );
};

// Bilingual tag (zh above, en below).
export const Tag: React.FC<{
  x: number;
  y: number;
  zh: string;
  en: string;
  size?: number;
  color?: string;
  bg?: string;
  border?: string;
  opacity?: number;
  scale?: number;
  align?: "center" | "left";
}> = ({ x, y, zh, en, size = 36, color = C.ink, bg = "rgba(10,17,32,0.82)", border = "rgba(255,255,255,0.18)", opacity = 1, scale = 1, align = "center" }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(${align === "center" ? "-50%" : "0"}, -50%) scale(${scale})`,
      transformOrigin: align === "center" ? "50% 50%" : "0% 50%",
      opacity,
      background: bg,
      border: `2px solid ${border}`,
      borderRadius: size * 0.4,
      padding: `${size * 0.22}px ${size * 0.5}px`,
      whiteSpace: "nowrap",
      textAlign: align,
      lineHeight: 1.18,
    }}
  >
    <div style={{ fontFamily: ZH, fontSize: size, fontWeight: 800, color }}>{zh}</div>
    <div style={{ fontFamily: EN, fontSize: Math.round(size * 0.48), fontWeight: 600, color: C.sub, marginTop: 2 }}>{en}</div>
  </div>
);

// Pop-in helper for a thing that appears on frame `at`.
export const appear = (s: number, at: number, bounce = 1.2, dur = 8) => {
  const t = s - at;
  return { o: pop(t), k: t < -0.75 ? 0 : 0.6 + 0.4 * whip(t, bounce, dur) };
};
