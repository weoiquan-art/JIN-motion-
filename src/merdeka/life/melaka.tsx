import React from "react";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { FPB } from "../beat.ts";
import { Face } from "../face";
import { Person, TUNKU } from "../person";
import { camAt, Crowd, Glow, Hand, LowFade, PINCH_AT, Rad, type Shot, View } from "./kit";
import { Sea, Sky } from "./sets";

// 1956 (Wikipedia, "Tunku Abdul Rahman"; "1956 in Malaya"; "Malayan Declaration of Independence").
// The fare to London is short and people give their gold (see `donation`); on 8 February, his 53rd
// birthday, he signs the agreement in London. On 20 February 1956 (some accounts: the 21st, see the
// case notes), on a field in Melaka packed with people, he announces independence on 31 August
// 1957. Then the counter: 558 days to go. Sixth version, at the seventh version's beats:
//    96 donation   the song's voice comes in: hands drop gold into the box, a beat each; him behind, bowing his head
//   104 pen        the pen touches the paper, the camera still
//   112 hands      from behind him: the hands go up, a step a beat
//   116 face       his face, his mouth open on the word, his hand up
//   120 countdown  the field from far away; "还有 558 天" rolls down, the last three days on the song's fill

const DAY: [number, string][] = [
  [0, "#3f78b8"],
  [0.55, "#9cc0dc"],
  [1, "#f1e2b8"],
];

// ------------------------------------------------------------------ 108 the donation box
// Sixth version (JIN: "老百姓交出戒指就有那种共情的部分"): the fare to London was short and people
// gave their gold (Siti Rahmah Kassim's wedding bangle is the story told most: Going Places "The
// tale of the bangle"; Wikipedia "Siti Rahmah Kassim"; The Star 2022-08-25; all told years later,
// the years differ, so no year on screen). A hand a beat, from either side, drops a bangle, a ring,
// a watch into the box; he stands behind, out of focus, and bows his head on the last beat.
type Gift = "bangle" | "ring" | "watch";
// a hand a beat from alternate sides (dir: the way the fingers point); sleeves and skin are staging
const GIFTS: { k: number; dir: 1 | -1; what: Gift; y: number; skin: string; sleeve: string; cuff?: string }[] = [
  { k: 0, dir: 1, what: "bangle", y: 610, skin: "#a8724c", sleeve: "#5a2230", cuff: "#c9a25a" },
  { k: 1, dir: -1, what: "ring", y: 640, skin: "#8a5a3c", sleeve: "#1f4a4a" },
  { k: 2, dir: 1, what: "watch", y: 590, skin: "#c48e64", sleeve: "#2b303c", cuff: "#ece8dc" },
  { k: 3, dir: -1, what: "bangle", y: 620, skin: "#9b6646", sleeve: "#7a5a1e" },
  { k: 4, dir: 1, what: "ring", y: 650, skin: "#b57d55", sleeve: "#4a2a4a", cuff: "#c9a25a" },
  { k: 5, dir: -1, what: "bangle", y: 600, skin: "#8a5a3c", sleeve: "#22304d" },
  { k: 6, dir: 1, what: "ring", y: 630, skin: "#a8724c", sleeve: "#5a3a22" },
];
const SLOT = { x: 540, y: 826 };
const HAND_K = 1.5;
const HAND_ROT = 30;
// where the pinch sits relative to the wrist, for a hand pointing right
const PINCH_OFF = (() => {
  const r = (HAND_ROT * Math.PI) / 180;
  return [HAND_K * (PINCH_AT[0] * Math.cos(r) - PINCH_AT[1] * Math.sin(r)), HAND_K * (PINCH_AT[0] * Math.sin(r) + PINCH_AT[1] * Math.cos(r))];
})();
const GiftShape: React.FC<{ what: Gift; spin: number }> = ({ what, spin }) => {
  if (what === "bangle")
    return (
      <g transform={`rotate(${spin})`}>
        <ellipse cx={0} cy={0} rx={34} ry={13} fill="none" stroke="#f5cd73" strokeWidth={8} />
        <ellipse cx={-6} cy={-4} rx={26} ry={8} fill="none" stroke="#fff0bf" strokeWidth={2} opacity={0.7} />
      </g>
    );
  if (what === "ring")
    return (
      <g transform={`rotate(${spin})`}>
        <circle cx={0} cy={0} r={14} fill="none" stroke="#f5cd73" strokeWidth={5} />
        <circle cx={0} cy={-16} r={5.5} fill="#fff6dc" />
      </g>
    );
  return (
    <g transform={`rotate(${spin})`}>
      <rect x={-7} y={-40} width={14} height={80} rx={4} fill="#6b4a26" />
      <circle cx={0} cy={0} r={16} fill="#f5cd73" />
      <circle cx={0} cy={0} r={12} fill="#f6efdc" />
      <line x1={0} y1={0} x2={0} y2={-8} stroke="#3a2a14" strokeWidth={2} />
      <line x1={0} y1={0} x2={6} y2={3} stroke="#3a2a14" strokeWidth={2} />
    </g>
  );
};

const donation: Shot = (t) => {
  const bow = easeInOut(inv(7, 7.6, t.lb));
  const inBox = GIFTS.filter((g) => t.lb >= g.k + 0.5).length;
  return (
    <g>
      <defs>
        <Rad id="ml-lamp" color="#ffcf87" mid={0.35} />
        <Rad id="ml-glint" color="#fff1bf" mid={0.2} />
        <filter id="ml-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#160f0b" />
      <Glow id="ml-lamp" x={560} y={380} rx={720} ry={620} opacity={0.75} />
      <View cam={camAt(t.u, [540, 860, 1.3], [540, 840, 1.4])}>
        {/* him behind the table, out of focus, bowing his head at the end */}
        <g filter="url(#ml-soft)">
          <Person {...TUNKU} x={800} y={900} s={3.2} face={-1} hat="songkok" dress="baju" head={lerp(14, 36, bow)} lean={lerp(4, 16, bow)} armN={{ a: lerp(8, 4, bow), b: lerp(10, 140, bow) }} armF={{ a: 4, b: 10 }} light={[-0.6, -0.8]} rimW={4} />
        </g>
        {/* the table and the box */}
        <rect x={-300} y={1040} width={1700} height={900} fill="#0d0907" />
        <rect x={-300} y={1040} width={1700} height={4} fill="#ffcf87" opacity={0.35} />
        <rect x={390} y={820} width={300} height={220} rx={8} fill="#3a2414" />
        <rect x={390} y={820} width={300} height={10} fill="#6a4426" />
        <rect x={390} y={820} width={8} height={220} fill="#ffcf87" opacity={0.25} />
        <rect x={480} y={818} width={120} height={12} rx={4} fill="#050302" />
        {/* the glow of the gold already inside, through the slot */}
        <Glow id="ml-glint" x={SLOT.x} y={SLOT.y} rx={60 + 14 * inBox} ry={18 + 3 * inBox} opacity={0.12 * inBox} />
        {GIFTS.map((g, i) => {
          if (t.lb < g.k - 0.45 || t.lb > g.k + 1.2) return null;
          // the hand comes in (whip), lets go at +0.12, goes back from +0.45
          const come = whip((t.lb - g.k) * FPB, 0.5, 6);
          const go = easeInOut(inv(0.45, 1.0, t.lb - g.k));
          const reach = (1 - come + go) * 620;
          const ix = SLOT.x - g.dir * reach;
          const hx = ix - g.dir * PINCH_OFF[0];
          const iy = g.y + PINCH_OFF[1];
          // it lands on the off-beat (k + 0.5): the clink in the mix
          const fall = clamp((t.lb - g.k - 0.12) / 0.38);
          const gx = lerp(ix, SLOT.x, easeOut(fall));
          const gy = lerp(iy, SLOT.y - 4, fall * fall);
          const glint = t.lb >= g.k + 0.5 ? Math.exp(-(t.lb - g.k - 0.5) * 7) : 0;
          return (
            <g key={i}>
              <g transform={`translate(${hx.toFixed(1)} ${g.y.toFixed(1)}) scale(${g.dir * HAND_K} ${HAND_K}) rotate(${HAND_ROT})`}>
                <Hand skin={g.skin} sleeve={g.sleeve} cuff={g.cuff} pinch={1 - 0.7 * clamp((t.lb - g.k - 0.08) / 0.12)} />
              </g>
              {fall < 1 ? (
                <g transform={`translate(${gx.toFixed(1)} ${gy.toFixed(1)})`}>
                  <GiftShape what={g.what} spin={20 * g.dir + 160 * fall * g.dir} />
                </g>
              ) : null}
              {glint > 0.02 ? (
                <g opacity={glint}>
                  <Glow id="ml-glint" x={SLOT.x} y={SLOT.y} rx={150} ry={70} />
                  <path d={`M ${SLOT.x - 70} ${SLOT.y} L ${SLOT.x + 70} ${SLOT.y} M ${SLOT.x} ${SLOT.y - 50} L ${SLOT.x} ${SLOT.y + 30}`} stroke="#fff6dc" strokeWidth={3} />
                </g>
              ) : null}
            </g>
          );
        })}
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 456 the pen on the paper
const pen: Shot = (t) => {
  // sixth version, 8 beats: the pen comes down on beat 0.5, signs to beat 5.5, lifts by beat 7
  const sign = inv(0.5, 5.5, t.lb);
  const lift = easeInOut(inv(6, 7, t.lb));
  // the signature: a looping line, drawn as the pen moves
  const pts = Array.from({ length: 60 }, (_, i) => {
    const u = i / 59;
    return [360 + u * 380 + 30 * Math.sin(u * 18), 1010 - 40 * Math.sin(u * 9) * (1 - u * 0.5)] as [number, number];
  });
  const n = Math.max(1, Math.floor(sign * 59));
  const tip = pts[n];
  const d = pts
    .slice(0, n + 1)
    .map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(" ");
  const hx = tip[0] + 30 * lift;
  const hy = tip[1] - 120 * lift;
  // his right hand, the pen's tip on the paper: a closed hand round the pen (its top showing above
  // the knuckles), the index finger down the pen, the wrist and a shirt cuff, the suit sleeve off
  // to the lower right
  const D: [number, number] = [0.808, 0.59]; // the forearm's direction, wrist → elbow
  const N: [number, number] = [-D[1], D[0]];
  const W: [number, number] = [112, -26];
  const at = (u: number, v: number) => `${(W[0] + D[0] * u + N[0] * v).toFixed(1)} ${(W[1] + D[1] * u + N[1] * v).toFixed(1)}`;
  const hand = (fill: string, cuff: string, dx: number, dy: number) => (
    <g transform={`translate(${hx + dx} ${hy + dy}) scale(1.55)`}>
      <line x1={0} y1={0} x2={104} y2={-150} stroke={fill} strokeWidth={8} strokeLinecap="round" />
      <path d={`M ${at(0, -38)} L ${at(700, -70)} L ${at(700, 70)} L ${at(0, 38)} Z`} fill={fill} />
      <path d={`M ${at(26, -44)} L ${at(50, -46)} L ${at(50, 46)} L ${at(26, 44)} Z`} fill={cuff} />
      <ellipse cx={76} cy={-54} rx={58} ry={42} transform="rotate(33 76 -54)" fill={fill} />
      <line x1={50} y1={-64} x2={16} y2={-24} stroke={fill} strokeWidth={24} strokeLinecap="round" />
      <ellipse cx={42} cy={-82} rx={20} ry={12} transform="rotate(-50 42 -82)" fill={fill} />
    </g>
  );
  return (
    <g>
      <defs>
        <Rad id="ml-desk" color="#ffe2a8" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [540, 960, 1.0], [560, 980, 1.12])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#2b1d12" />
        <Glow id="ml-desk" x={540} y={900} rx={800} ry={700} />
        <rect x={180} y={420} width={720} height={960} fill="#efe6cf" />
        {Array.from({ length: 14 }).map((_, i) => (
          <rect key={i} x={240} y={480 + i * 34} width={520 + 80 * hash(i * 2.2)} height={9} fill="#4a463f" opacity={0.6} />
        ))}
        <rect x={350} y={1040} width={420} height={3} fill="#4a463f" opacity={0.6} />
        <path d={d} stroke="#16203a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {hand("#f3c978", "#f3c978", -3, -3)}
        {hand("#07090f", "#2a2e38", 0, 0)}
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 468 Melaka: the field
const Platform: React.FC<{ x: number; y: number; k: number; fill: string }> = ({ x, y, k, fill }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect x={-180} y={-60} width={360} height={60} fill={fill} />
    <rect x={-200} y={-320} width={400} height={20} fill={fill} />
    <rect x={-190} y={-300} width={10} height={240} fill={fill} />
    <rect x={180} y={-300} width={10} height={240} fill={fill} />
  </g>
);
// ------------------------------------------------------------------ 128 his face: the announcement
// Sixth version: after the hands, his face, 53, in baju and songkok, his mouth open on the word;
// his raised hand comes up beside him; the field's daylight behind.
const RaisedHand: React.FC<{ skin: string; sleeve: string }> = ({ skin, sleeve }) => {
  const fingers = [
    [-33, 88],
    [-11, 104],
    [11, 100],
    [33, 84],
  ];
  return (
    <g>
      {/* the loose sleeve of the baju, widening to the elbow, lit from the left */}
      <path d="M -50 16 L 50 16 L 92 640 L -64 640 Z" fill={sleeve} />
      <path d="M -50 16 L 50 16 L 92 640 L -64 640 Z" fill="url(#ml-sleeve)" />
      <path d="M -10 60 L 6 600 M 22 80 L 50 560" stroke="#000" strokeOpacity={0.12} strokeWidth={6} fill="none" />
      <rect x={-50} y={16} width={100} height={18} fill="#c99a3c" />
      {fingers.map(([x, h]) => (
        <rect key={x} x={x - 10} y={-96 - h} width={20} height={h + 20} rx={10} fill={skin} />
      ))}
      <path d="M -46 18 C -50 -30 -48 -70 -44 -100 L 44 -100 C 48 -70 50 -30 46 18 Z" fill={skin} />
      <path d="M -40 -4 C -62 -28 -82 -58 -90 -84 C -94 -98 -78 -104 -72 -92 C -62 -74 -52 -58 -38 -46 Z" fill={skin} />
      <path d="M -46 18 C -50 -30 -48 -70 -44 -100 L 44 -100 C 48 -70 50 -30 46 18 Z" fill="url(#kit-shade)" />
      <path d="M 44 -100 C 48 -70 50 -30 46 18" stroke="#f3c978" strokeWidth={4} fill="none" opacity={0.85} />
    </g>
  );
};
const face: Shot = (t) => {
  const up = whip(t.lb * FPB, 0.8, 7);
  const call = easeOut(inv(0.2, 0.7, t.lb));
  return (
    <g>
      <Sky
        id="ml-sky6"
        stops={[
          [0, "#2f66a8"],
          [0.7, "#93bbdc"],
          [1, "#e9e4cc"],
        ]}
      />
      <defs>
        <Rad id="ml-sun6" color="#fff8e0" mid={0.25} />
        <linearGradient id="ml-sleeve" x1="0" y1="0" x2="1" y2="0">
          <stop offset={0} stopColor="#fff8e6" stopOpacity={0.25} />
          <stop offset={0.5} stopColor="#000" stopOpacity={0} />
          <stop offset={1} stopColor="#000" stopOpacity={0.4} />
        </linearGradient>
      </defs>
      <Glow id="ml-sun6" x={180} y={460} rx={600} />
      <View cam={camAt(t.u, [560, 980, 1.0], [560, 960, 1.06])}>
        <rect x={-300} y={1130} width={1700} height={900} fill="#4f6a3a" />
        <Crowd y0={1120} rows={7} s0={0.6} s1={1.3} seed={41} raise={0.9} fill="#0e120d" far="#1c2419" wave={t.b * 0.5} hats={0.6} />
        <Face id="ml-face" age="elder" view="three" wear="baju" hat="songkok" expr="open" amount={call} gaze={-0.6} tilt={lerp(0, 6, call)} rim={1} x={500} y={760} s={1.1} />
        {/* his raised hand, in front of him on the left */}
        <g transform={`translate(${lerp(230, 190, up).toFixed(1)} ${lerp(1700, 760, up).toFixed(1)}) rotate(-10) scale(1.25)`}>
          <RaisedHand skin="#a8724c" sleeve="#e8e0cf" />
        </g>
      </View>
      <LowFade y0={1060} />
    </g>
  );
};

// ------------------------------------------------------------------ 488 a sea of raised hands
const hands: Shot = (t) => {
  // sixth version, 4 beats: the hands go up in steps, a step on each beat
  const raise = clamp((Math.floor(t.lb) + easeOut(clamp((t.lb % 1) / 0.35))) / 3.4);
  return (
    <g>
      <Sky id="ml-sky4" stops={DAY} y1={900} />
      <View cam={camAt(t.u, [540, 980, 1.0], [540, 1000, 1.08])}>
        <Sea id="ml-sea4" y={760} top="#a9c3d3" bottom="#6d93b0" s={t.s} drift={0.6} glintX={800} n={20} />
        <rect x={-300} y={860} width={1700} height={1200} fill="#4f6a3a" />
        <Crowd y0={880} rows={13} s0={0.5} s1={2.4} seed={21} raise={raise} fill="#0e120d" far="#1c2419" wave={t.b * 0.5} hats={0.6} />
        {/* him from behind on the platform, foreground right, his arm up */}
        <rect x={500} y={1640} width={900} height={400} fill="#0a0d0a" />
        <Person {...TUNKU} view="back" x={760} y={1640 - 104 * 3.2 + 60} s={3.2} hat="songkok" dress="suit" armN={{ a: 160, b: 6 }} armF={{ a: 10, b: 8 }} light={[-0.3, -1]} rimW={4} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 500 the counter
const countdown: Shot = (t) => {
  const H = 980;
  const glow = easeIn(inv(4, 8, t.lb));
  return (
    <g>
      <Sky
        id="ml-sky5"
        stops={[
          [0, "#1f3f72"],
          [0.6, "#8fb4d6"],
          [1, "#f6e5b8"],
        ]}
        y1={H + 2}
      />
      <defs>
        <Rad id="ml-sun5" color="#fff4d6" mid={0.25} />
      </defs>
      <View cam={camAt(t.u, [540, 1100, 1.0], [540, 1160, 1.2])}>
        <Glow id="ml-sun5" x={540} y={H - 40} rx={700} ry={420} opacity={0.6 + 0.4 * glow} />
        <Sea id="ml-sea5" y={H} top="#c9d5d8" bottom="#6d93b0" s={t.s} drift={0.5} glintX={540} n={30} />
        <rect x={-300} y={H + 80} width={1700} height={1200} fill="#405a30" />
        <Platform x={540} y={H + 200} k={0.7} fill="#141912" />
        <Person {...TUNKU} x={540} y={H + 200 - 42 - 104 * 0.42} s={0.42} hat="songkok" dress="suit" armN={{ a: 160, b: 6 }} light={[0, -1]} rimW={1.4} />
        <Crowd y0={H + 220} rows={12} s0={0.4} s1={2.6} seed={33} raise={0.7} fill="#0d110c" far="#1a2217" wave={t.b * 0.5} hats={0.6} />
      </View>
    </g>
  );
};

export const MELAKA: Record<string, Shot> = { donation, pen, hands, face, countdown };
