// A mail-sorting room at night: navy steel, cream envelopes, an amber read-out,
// a red jam lamp, a mint "sorted" light. The map colours run along the postcode
// order 01 → 98 (teal in the north, amber in the south, coral in the east).
export const C = {
  bg: "#0a1120",
  bg2: "#101a30",
  steel: "#1b2740",
  steelHi: "#2a3a5c",
  line: "rgba(255,255,255,0.12)",
  ink: "#f4f0e6",
  sub: "#a7b2c9",
  faint: "#62708d",

  paper: "#f2ead8",
  paperShade: "#d8cdb5",
  paperInk: "#28303f",

  amber: "#ffb547",
  red: "#ff4a3d",
  mint: "#3fe0b5",
  sky: "#5fb8ff",

  land: "#1f2c47",
  landHi: "#2c3d61",
  sea: "#08101e",
  border: "rgba(255,255,255,0.22)",
  sepia: "#3b3226",
  sepiaHi: "#6b5a40",
} as const;

// Colour of the n-th step of the route (0 = Perlis … last = Sarawak).
export const routeColor = (i: number, n: number) => {
  const u = n <= 1 ? 0 : i / (n - 1);
  const hue = u < 0.82 ? 180 - (u / 0.82) * 140 : 40 - ((u - 0.82) / 0.18) * 30;
  return hslHex(hue, 0.72, 0.58);
};
// hex, so anim.mix() can blend it
const hslHex = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
};
