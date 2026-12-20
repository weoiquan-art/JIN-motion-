import React from "react";
import { clamp, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { Person, TUNKU } from "../person";
import { B } from "../timeline.ts";
import { sub, warFace } from "./close";
import { Glow, Lin, Palm, Rad, type Shot } from "./kit";

// 1941 (Wikipedia, "Japanese occupation of Malaya"): on 8 December Japan lands at Kota Bharu and
// pushes down the peninsula through Kedah; Penang is bombed on 11 December. He is in Kedah.
// Sixth version, one shot (the fifth version's telephone, road, father, office, rice and door are
// gone): searchlights snap to a new angle on every beat over a kampung at night, planes crossing,
// fires on the horizon; he stands in the yard looking up. Seventh version (8 beats, 12 before): on
// beat 62 the picture goes black for the last two beats, the card alone (the mix muffles the song
// there, timeline.ts MUSIC). The picture is staging.
//   56 searchlights

const HORIZON = 1180;
const GROUND = 1290;
const LIGHTS = [
  { x: 90, seed: 3 },
  { x: 380, seed: 11 },
  { x: 760, seed: 19 },
  { x: 1010, seed: 29 },
];
/** A beam's angle (degrees from straight up) on beat k, snapping to the next on the beat. */
const beamAngle = (seed: number, lb: number) => {
  const k = Math.floor(lb);
  const ang = (j: number) => 44 * (hash(seed + j * 7.13) - 0.5) * 2 + (seed % 2 ? 8 : -8);
  const f = easeOut(clamp((lb - k) / 0.3));
  return lerp(ang(k - 1), ang(k), f);
};
const Plane: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})`}>
    <path d="M -40 0 C -30 -5 30 -5 44 -1 L 48 0 L 44 2 C 30 5 -30 5 -40 0 Z" fill="#05070c" />
    <path d="M -4 -1 L -16 -30 L -6 -30 L 12 -1 Z M -4 1 L -16 26 L -6 26 L 12 1 Z" fill="#05070c" />
    <path d="M -38 -1 L -46 -12 L -40 -12 L -32 -1 Z" fill="#05070c" />
  </g>
);
const House: React.FC<{ x: number; k: number }> = ({ x, k }) => (
  <g transform={`translate(${x} ${GROUND}) scale(${k})`}>
    <rect x={-120} y={-150} width={240} height={110} fill="#04060b" />
    <path d="M -150 -140 L 0 -250 L 150 -140 Z" fill="#04060b" />
    {[-100, -40, 40, 100].map((px) => (
      <rect key={px} x={px - 5} y={-44} width={10} height={44} fill="#04060b" />
    ))}
    <rect x={-40} y={-120} width={36} height={50} fill="#ffb35c" opacity={0.25} />
  </g>
);

// eighth version: wide (56) → his face in the fire of the bomb (58) → closer, the next bomb (60) → wide,
// the last bomb (61) → black (62)
const searchlights: Shot = (t) => {
  if (t.b >= B.fire && t.b < B.fire2) return warFace(sub(t, B.fire - B.war, B.fire2 - B.fire), 0);
  if (t.b >= B.fire2 && t.b < B.night) return warFace(sub(t, B.fire2 - B.war, B.night - B.fire2), 1);
  return searchlightsWide(t);
};
const searchlightsWide: Shot = (t) => {
  if (t.lb >= 6) return <rect x={0} y={0} width={1080} height={1920} fill="#000" />;
  // the fires on the horizon flare on beats 2, 4 and 5 (the bombs in the mix)
  const flare = [2, 4, 5].reduce((acc, k) => Math.max(acc, t.lb >= k ? Math.exp(-(t.lb - k) * 2.4) : 0), 0);
  // the picture shakes a little with each flare
  const shake = 6 * flare * Math.sin(t.s * 2.1);
  return (
    <g>
      <defs>
        <Lin
          id="wr-sky"
          stops={[
            [0, "#03050b"],
            [0.7, "#0b1226"],
            [1, "#2a1c22"],
          ]}
        />
        <linearGradient id="wr-beam" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={-2300}>
          <stop offset={0} stopColor="#f3f1e4" stopOpacity={0.75} />
          <stop offset={0.5} stopColor="#cfd8ea" stopOpacity={0.22} />
          <stop offset={1} stopColor="#cfd8ea" stopOpacity={0} />
        </linearGradient>
        <Rad id="wr-fire" color="#ff7a2f" mid={0.3} />
        <Rad id="wr-src" color="#fff6dc" mid={0.25} />
      </defs>
      <g transform={`translate(${shake.toFixed(1)} 0)`}>
        <rect x={-40} y={-40} width={1160} height={HORIZON + 60} fill="url(#wr-sky)" />
        {/* stars, faint */}
        {Array.from({ length: 40 }).map((_, i) => (
          <circle key={i} cx={hash(i * 3.1) * 1080} cy={hash(i * 5.7) * 900} r={1.2 + hash(i) * 1.4} fill="#dfe6f5" opacity={0.25 + 0.3 * hash(i * 9.2)} />
        ))}
        {/* the fires beyond the trees */}
        <Glow id="wr-fire" x={260} y={HORIZON} rx={520} ry={220} opacity={0.35 + 0.65 * flare} />
        <Glow id="wr-fire" x={880} y={HORIZON + 20} rx={380} ry={160} opacity={0.25 + 0.5 * flare} />
        {/* the beams, from below the horizon */}
        <g style={{ mixBlendMode: "screen" }}>
          {LIGHTS.map((l) => (
            <g key={l.x} transform={`translate(${l.x} ${HORIZON + 40}) rotate(${beamAngle(l.seed, t.lb).toFixed(2)})`}>
              <path d="M -9 0 L -120 -2300 L 120 -2300 L 9 0 Z" fill="url(#wr-beam)" />
            </g>
          ))}
        </g>
        {/* two planes crossing high up */}
        <Plane x={lerp(-120, 1220, t.lb / 6)} y={430} k={1.1} />
        <Plane x={lerp(-260, 1100, t.lb / 6)} y={560} k={0.8} />
        {/* the treeline and the kampung */}
        <path d={`M -40 ${HORIZON + 30} ${Array.from({ length: 24 })
          .map((_, i) => `L ${-40 + i * 50} ${HORIZON - 20 - 50 * hash(i * 2.3)}`)
          .join(" ")} L 1160 ${HORIZON + 30} Z`} fill="#05070d" />
        {LIGHTS.map((l) => (
          <Glow key={l.x} id="wr-src" x={l.x} y={HORIZON + 40} rx={60} />
        ))}
        {[-30, 160, 980, 1100].map((x, i) => (
          <Palm key={x} x={x} y={GROUND + 10} h={520 + 90 * hash(i * 4.1)} lean={i < 2 ? 22 : -22} seed={i + 61} fill="#03050a" sway={t.s / 130} />
        ))}
        <House x={850} k={1.15} />
        <rect x={-40} y={GROUND} width={1160} height={700} fill="#03050a" />
        {/* him in the yard, looking up */}
        <Person {...TUNKU} x={470} y={GROUND - 104 * 2.3} s={2.3} face={1} hat="songkok" dress="baju" head={-30} lean={-4} armN={{ a: 6, b: 10 }} armF={{ a: -4, b: 8 }} light={[0.3, -1]} rimW={3.6} />
      </g>
      {/* a flash of the whole sky with each flare */}
      <rect x={0} y={0} width={1080} height={1920} fill="#ffb070" opacity={0.12 * flare * clamp(inv(0, 0.1, t.lb))} />
    </g>
  );
};

export const WAR: Record<string, Shot> = { searchlights };
