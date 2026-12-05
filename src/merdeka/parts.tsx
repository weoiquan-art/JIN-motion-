import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, hash, whip } from "../postcode/anim.ts";
import { SERIF } from "./fonts";
import { C } from "./style.ts";

// Film grain: PenangBridge's four 512 px grain tiles, a new one and a new offset every frame.
export const Grain: React.FC<{ frame: number; amount?: number }> = ({ frame, amount = 0.11 }) => {
  const f = Math.floor(frame);
  const ox = Math.floor(hash(f * 1.31) * 512);
  const oy = Math.floor(hash(f * 2.17 + 4) * 512);
  return (
    <AbsoluteFill style={{ overflow: "hidden", mixBlendMode: "overlay", opacity: amount }}>
      <div style={{ position: "absolute", left: -ox, top: -oy, width: 1536, height: 2560 }}>
        {Array.from({ length: 15 }).map((_, i) => (
          <Img key={i} src={staticFile(`penang/fx/grain-${f % 4}.png`)} style={{ position: "absolute", left: (i % 3) * 512, top: Math.floor(i / 3) * 512, width: 512, height: 512 }} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.85 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 62% at 50% 46%, rgba(5,8,17,0) 45%, rgba(5,8,17,${strength}) 100%)` }} />
);

// Serif text: gold (gradient fill, a soft glow) or cream.
export const Serif: React.FC<{
  children: React.ReactNode;
  size: number;
  gold?: boolean;
  weight?: number;
  spacing?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, size, gold = false, weight = 800, spacing = 0, color = C.cream, style }) => (
  <div
    style={{
      fontFamily: SERIF,
      fontSize: size,
      fontWeight: weight,
      letterSpacing: spacing,
      lineHeight: 1.12,
      whiteSpace: "nowrap",
      ...(gold
        ? {
            // the gradient is painted only inside the box: pad it below so descenders (g, y) are
            // not cut off (the negative margin keeps the layout as it was)
            paddingBottom: "0.25em",
            marginBottom: "-0.25em",
            background: `linear-gradient(180deg, ${C.goldHi} 12%, ${C.gold} 45%, ${C.goldLo} 82%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: `drop-shadow(0 0 ${size * 0.18}px rgba(255,200,110,0.45))`,
          }
        : { color, textShadow: "0 2px 18px rgba(0,0,0,0.6)" }),
      ...style,
    }}
  >
    {children}
  </div>
);

// A line of text that lands on its frame (fastest on that frame) and leaves over a few frames.
export const Land: React.FC<{
  s: number;
  from: number;
  to?: number;
  x: number;
  y: number;
  align?: "center" | "left" | "right";
  rise?: number;
  scaleFrom?: number;
  children: React.ReactNode;
}> = ({ s, from, to = Infinity, x, y, align = "center", rise = 26, scaleFrom = 1.12, children }) => {
  if (s < from - 0.75 || s > to + 6) return null;
  const k = whip(s - from, 0.25, 9);
  const out = s > to ? clamp((s - to) / 6) : 0;
  const tx = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(${tx}, ${(1 - k) * rise}px) scale(${scaleFrom + (1 - scaleFrom) * k})`,
        transformOrigin: align === "center" ? "50% 50%" : align === "right" ? "100% 50%" : "0% 50%",
        opacity: clamp(k * 1.2) * (1 - out),
        textAlign: align,
      }}
    >
      {children}
    </div>
  );
};

// Dust floating up in a light cone (deterministic): `n` motes inside the box, drifting with
// the frame, twinkling a little.
export const Dust: React.FC<{ s: number; x: number; y: number; w: number; h: number; n?: number; opacity?: number; seed?: number }> = ({
  s,
  x,
  y,
  w,
  h,
  n = 70,
  opacity = 1,
  seed = 1,
}) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "screen", opacity }}>
    {Array.from({ length: n }).map((_, i) => {
      const r = hash(i * 7.3 + seed);
      const px = x + hash(i * 3.1 + seed * 11) * w + Math.sin(s * 0.03 + i) * 8;
      const py = y + h - ((hash(i * 5.7 + seed * 3) * h + s * (0.6 + r * 1.2)) % h);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(s * 0.07 + i * 1.7));
      const size = 1.2 + r * 2.8;
      return <circle key={i} cx={px} cy={py} r={size} fill={r > 0.7 ? C.goldHi : C.cream} opacity={0.55 * tw} />;
    })}
  </svg>
);
