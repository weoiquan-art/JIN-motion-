import React from "react";
import { clamp, easeInOut, lerp } from "../postcode/anim.ts";
import { C } from "./style.ts";

// Tunku Abdul Rahman as drawn: in profile, facing left, songkok, dark baju, a songket sampin,
// trousers and oxfords. Two-bone legs (hip → knee → ankle) solved for the feet, so the feet stay
// planted while the body moves. Coordinates are the archive side shot's source pixels (its
// 1398×1080 picture, Drawn.tsx), the body drawn with the hip at (BODY_X, HIP_Y) and moved as a
// whole (dx, dy). The stage (Drawn.tsx) draws him lit; his life (Life.tsx) draws him as a
// silhouette with the gold rim light only.
// Fourth version: taken out of Drawn.tsx unchanged, so the stage looks exactly as before.

export const BODY_X = 822; // hip x of the body as drawn (his place at the lectern)
export const HIP_Y = 990;
export const FLOOR = 1650;
export const ANKLE = FLOOR - 42;
export const L1 = 314; // thigh
export const L2 = 314; // shin
export const LS = 270; // one step
export const HEM = 1185; // the sampin's hem

export const RIM = { stroke: C.gold, strokeWidth: 2.4, fill: "none", vectorEffect: "non-scaling-stroke" as const, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
export const P = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");

export type Tone = {
  legNear: string;
  legFar: string;
  shoeNear: string;
  shoeFar: string;
  soleNear: string;
  soleFar: string;
  lace: string;
  eyelet: string;
  shine: number;
  sampin: string;
  torso: string;
  arm: string;
  cuff: string;
  hand: string;
  neck: string;
  collar: string;
  head: string;
  songkok: string;
  /** the songket band of the tengkolok */
  band: string;
};
/** On the stage, lit (the colours of the third version). */
export const LIT: Tone = {
  legNear: "#17223d",
  legFar: "#0c1426",
  shoeNear: "#080a11",
  shoeFar: "#05060b",
  soleNear: "#232836",
  soleFar: "#12151e",
  lace: "#1d2433",
  eyelet: "#2c3550",
  shine: 1,
  sampin: "url(#mk-songket)",
  torso: C.navy,
  arm: C.navy2,
  cuff: C.navy,
  hand: "#3b2721",
  neck: "#2a1f1b",
  collar: C.navy2,
  head: "#3b2a22",
  songkok: C.ink,
  band: "url(#mk-songket)",
};
/** His life: a silhouette against the sky, only the rim light gold. */
export const SHADOW: Tone = {
  legNear: "#0b1120",
  legFar: "#060a14",
  shoeNear: "#04060c",
  shoeFar: "#03050a",
  soleNear: "#0b101c",
  soleFar: "#070a12",
  lace: "#04060c",
  eyelet: "#04060c",
  shine: 0,
  sampin: "#0a0e1b",
  torso: "#070b15",
  arm: "#0a0f1d",
  cuff: "#070b15",
  hand: "#090c15",
  neck: "#080a12",
  collar: "#0a0f1d",
  head: "#090b13",
  songkok: "#04050a",
  band: "#0a0e1b",
};

export type Foot = { x: number; y: number; rot: number };

// two-bone leg: the knee bends forward (towards −x, where he walks)
export const knee = (h: [number, number], a: [number, number]): [number, number] => {
  const dx = a[0] - h[0];
  const dy = a[1] - h[1];
  const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.01);
  const ang = Math.atan2(dy, dx);
  const al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  return [h[0] + L1 * Math.cos(ang + al), h[1] + L1 * Math.sin(ang + al)];
};

/** The sampin's hem: in front of the leading thigh, behind the trailing one. */
export const hemOf = (hip: [number, number], f0: Foot, f1: Foot) => {
  const [hx, hy] = hip;
  const thighAt = (f: Foot) => {
    const k = knee(hip, [f.x, f.y]);
    const t = (HEM - hy) / Math.max(1, k[1] - hy);
    return hx + (k[0] - hx) * t;
  };
  const t0 = thighAt(f0);
  const t1 = thighAt(f1);
  return { hemFront: Math.min(t0, t1) - 52, hemBack: Math.max(t0, t1) + 56 };
};

// an oxford in profile, toe to the left; (0, 0) is the ankle, the sole's bottom at y 42
const SHOE_UPPER = "M 36 -12 C 30 -24 0 -26 -24 -20 C -52 -12 -84 0 -112 10 C -140 18 -158 24 -155 33 L -150 36 L 42 36 C 45 20 43 0 36 -12 Z";
const SHOE_TOP = "M 36 -12 C 30 -24 0 -26 -24 -20 C -52 -12 -84 0 -112 10 C -140 18 -158 24 -155 33";
const SHOE_SOLE = "M -153 33 L 43 33 L 43 42 L -8 42 L -12 38 L -72 38 L -78 42 L -140 42 C -152 42 -158 38 -153 33 Z";

export const Leg: React.FC<{ h: [number, number]; f: Foot; near: boolean; on: number; tone?: Tone }> = ({ h, f, near, on, tone = LIT }) => {
  const a: [number, number] = [f.x, f.y];
  const k = knee(h, a);
  const fill = near ? tone.legNear : tone.legFar;
  // shin direction and its normal (for the hem and the rim light on the front edge)
  const sl = Math.hypot(a[0] - k[0], a[1] - k[1]) || 1;
  const ux = (a[0] - k[0]) / sl;
  const uy = (a[1] - k[1]) / sl;
  const nx = -uy;
  const ny = ux;
  const side = nx < 0 ? 1 : -1; // the front (−x) side
  const hem: [number, number] = [a[0] + ux * 6, a[1] + uy * 6];
  const W = 36;
  return (
    <g>
      {/* shoe: heel at the ankle, toe pointing left */}
      <g transform={`translate(${a[0]} ${a[1]}) rotate(${f.rot})`}>
        <path d={SHOE_UPPER} fill={near ? tone.shoeNear : tone.shoeFar} />
        <path d={SHOE_SOLE} fill={near ? tone.soleNear : tone.soleFar} />
        <path d="M -104 12 C -113 21 -113 29 -109 35" stroke={tone.lace} strokeWidth={3} fill="none" />
        <path d="M -40 -16 L -50 -9 M -52 -12 L -62 -5" stroke={tone.eyelet} strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={-128} cy={20} rx={17} ry={5} transform="rotate(-18 -128 20)" fill={C.cream} opacity={(near ? 0.2 : 0.06) * tone.shine} />
        <path d={SHOE_TOP} {...RIM} opacity={(near ? 0.9 : 0.3) * on} />
      </g>
      {/* trouser leg over it: thigh (round at the knee), shin ending in a straight hem */}
      <line x1={h[0]} y1={h[1]} x2={k[0]} y2={k[1]} stroke={fill} strokeWidth={96} strokeLinecap="round" />
      <path d={`M ${k[0] + nx * W} ${k[1] + ny * W} L ${hem[0] + nx * (W + 3)} ${hem[1] + ny * (W + 3)} L ${hem[0] - nx * (W + 3)} ${hem[1] - ny * (W + 3)} L ${k[0] - nx * W} ${k[1] - ny * W} Z`} fill={fill} />
      <line x1={k[0] + nx * 30 * side} y1={k[1] + ny * 30 * side} x2={hem[0] + nx * 32 * side} y2={hem[1] + ny * 32 * side} {...RIM} opacity={(near ? 0.75 : 0.25) * on} />
    </g>
  );
};

/**
 * Everything above the hips. `behind` goes between the sampin and the body (the far arm at the
 * lectern), `front` replaces the walking arm (the near arm at the lectern). `nod` tilts the head
 * (degrees, negative looks down); `scroll` puts the rolled proclamation in the walking hand.
 */
export const Body: React.FC<{
  dx: number;
  dy: number;
  lean: number;
  hemFront: number;
  hemBack: number;
  breath: number;
  swing: number;
  behind?: React.ReactNode;
  front?: React.ReactNode;
  tone?: Tone;
  scroll?: boolean;
  nod?: number;
}> = ({ dx, dy, lean, hemFront, hemBack, breath, swing, behind = null, front, tone = LIT, scroll = true, nod = 0 }) => {
  const head = (
    <>
      {/* head in profile, facing left */}
      <path d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470], [800, 478], [848, 470], [888, 432], [892, 376]])} Z`} fill={tone.head} />
      <path d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470]])}`} {...RIM} />
      {/* the tengkolok of 1957 (sixth version, as in the archive and face.tsx): a band of pleated
          songket over the brow, the crown rising towards the back to a peak */}
      <path d="M 768 376 C 762 350 762 318 774 300 C 786 284 812 280 840 278 C 866 276 890 272 914 244 C 912 262 902 276 898 292 C 894 320 893 350 892 372 Z" fill={tone.songkok} />
      <path d="M 768 376 L 892 372 L 893 344 L 765 349 Z" fill={tone.band} />
      <path d="M 782 348 L 790 375 M 806 347 L 814 374 M 830 346 L 838 374 M 854 345 L 862 373 M 878 345 L 886 372" stroke={C.gold} strokeWidth={2} opacity={0.45} vectorEffect="non-scaling-stroke" />
      <path d="M 768 376 C 762 350 762 318 774 300 C 786 284 812 280 840 278 C 866 276 890 272 914 244" {...RIM} />
    </>
  );
  return (
    <g transform={`translate(${dx} ${dy}) rotate(${lean} ${BODY_X} ${HIP_Y})`}>
      {/* sampin (songket wrap) from the waist to above the knees */}
      <path d={`M ${P([[730, 830], [930, 830], [hemBack - dx, HEM], [hemFront - dx, HEM]])} Z`} fill={tone.sampin} />
      <path d={`M ${hemFront - dx} ${HEM} L 730 830`} {...RIM} opacity={0.7} />
      <path d={`M ${hemFront - dx} ${HEM} L ${hemBack - dx} ${HEM}`} stroke={C.gold} strokeWidth={4} opacity={0.5} vectorEffect="non-scaling-stroke" />
      {behind}
      {/* his body (dark baju) and shoulders */}
      <g transform={`translate(0 ${-breath})`}>
        <path d={`M ${P([[742, 515], [800, 498], [860, 496], [906, 506], [928, 600], [936, 760], [934, 850], [724, 850], [724, 760], [734, 600]])} Z`} fill={tone.torso} />
        <path d={`M ${P([[724, 820], [734, 600], [742, 515], [800, 498], [860, 496], [906, 506]])}`} {...RIM} />
      </g>
      {front ?? (
        // walking: the arm hangs and swings (on the stage the rolled proclamation is in his hand)
        <g transform={`rotate(${swing} 846 548)`}>
          <path d={`M ${P([[818, 540], [876, 540], [884, 760], [870, 900], [828, 900], [814, 760]])} Z`} fill={tone.arm} />
          <path d="M 818 540 L 814 760 L 828 900" {...RIM} opacity={0.8} />
          <path d={`M ${P([[826, 892], [872, 892], [870, 914], [828, 914]])} Z`} fill={tone.cuff} />
          {scroll ? (
            <g transform="rotate(-6 830 927)">
              <rect x={738} y={914} width={188} height={27} rx={5} fill="#ddd3bd" />
              <rect x={740} y={915} width={184} height={8} rx={4} fill="#f6efdf" opacity={0.7} />
              <ellipse cx={740} cy={927.5} rx={7} ry={13.5} fill="#b3a88f" />
              <ellipse cx={740} cy={927.5} rx={3} ry={6} fill="#7d735e" />
              <rect x={800} y={912} width={13} height={31} fill={C.goldLo} />
              <path d="M 742 914 L 926 914" {...RIM} opacity={0.6} />
            </g>
          ) : null}
          <path d="M 826 908 C 820 930 832 958 852 960 C 874 962 884 936 876 910 Z" fill={tone.hand} />
          <path d="M 826 908 C 820 930 832 958 852 960" {...RIM} strokeWidth={1.6} />
        </g>
      )}
      <g transform={`translate(0 ${-breath})`}>
        {/* neck and collar */}
        <path d={`M ${P([[778, 466], [790, 502], [866, 500], [858, 462]])} Z`} fill={tone.neck} />
        <path d={`M ${P([[770, 492], [800, 502], [870, 500], [880, 488], [866, 512], [790, 516]])} Z`} fill={tone.collar} />
        {nod ? <g transform={`rotate(${nod} 818 468)`}>{head}</g> : head}
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ a walk with stops
// One step a beat, the heel on the beat, towards −x. Each segment: the first foot lifts on
// `from` and strikes on from + 1, a heel strikes on every beat after it, and on `to` the
// trailing foot comes to rest beside the other (as at the lectern). Between segments he stands.
// Foot 0 (the near leg) strikes on even beats, foot 1 on odd beats, as on the stage.
type Plant = { x: number; strike: number; lift: number; together: boolean };
export type Gait = { hip: (b: number) => [number, number]; foot: (j: 0 | 1, b: number) => Foot; walking: (b: number) => boolean; restX: number[] };
const par = (n: number) => ((n % 2) + 2) % 2;
export const makeGait = (x0: number, segs: { from: number; to: number }[]): Gait => {
  const plants: Plant[][] = [[], []];
  const first = par(segs[0].from + 1);
  plants[first].push({ x: x0 + 34, strike: -Infinity, lift: Infinity, together: true });
  plants[1 - first].push({ x: x0, strike: -Infinity, lift: Infinity, together: true });
  const keys: { a: number; z: number; R: number; last: number }[] = [];
  const restX = [x0];
  let R = x0;
  for (const { from: a, to: z } of segs) {
    if (z - a < 2) throw new Error("a segment of the walk needs two beats at least");
    plants[par(a + 1)][plants[par(a + 1)].length - 1].lift = a;
    plants[par(a)][plants[par(a)].length - 1].lift = a + 1;
    for (let n = a + 1; n <= z - 1; n++) plants[par(n)].push({ x: R - LS * (n - a), strike: n, lift: n === z - 1 ? Infinity : n + 1, together: false });
    const last = R - LS * (z - 1 - a);
    plants[par(z)].push({ x: last + 34, strike: z, lift: Infinity, together: true });
    keys.push({ a, z, R, last });
    R = last;
    restX.push(R);
  }
  const hipX = (b: number) => {
    let x = x0;
    for (const { a, z, R: r, last } of keys) {
      if (b < a) return r;
      if (b <= a + 1) return r - (LS / 2) * (b - a) * (b - a);
      if (b <= z - 1) return r - LS / 2 - LS * (b - a - 1);
      if (b <= z) return last + (LS / 2) * (z - b) * (z - b);
      x = last;
    }
    return x;
  };
  const walking = (b: number) => keys.some(({ a, z }) => b >= a && b < z);
  const foot = (j: 0 | 1, b: number): Foot => {
    const ps = plants[j];
    let i = 0;
    while (i + 1 < ps.length && ps[i + 1].strike <= b) i++;
    const p = ps[i];
    if (b < p.lift) {
      // stance: the toe slaps down after the heel strike, the heel peels off before the lift
      const u = b - p.strike;
      const slap = !p.together && u < 0.12 ? 10 * (1 - u / 0.12) : 0;
      const peel = Number.isFinite(p.lift) ? clamp((b - (p.lift - 0.28)) / 0.28) : 0;
      return { x: p.x, y: ANKLE - 10 * peel, rot: slap - 16 * peel };
    }
    const q = ps[i + 1];
    if (!q) return { x: p.x, y: ANKLE, rot: 0 };
    const v = (b - p.lift) / (q.strike - p.lift);
    return {
      x: lerp(p.x, q.x, easeInOut(v)),
      y: ANKLE - (10 * (1 - v) + 52 * Math.sin(Math.PI * v)),
      rot: lerp(-16, 10, easeInOut(v)),
    };
  };
  const hip = (b: number): [number, number] => [hipX(b), HIP_Y - (walking(b) ? 12 * Math.sin(Math.PI * (b - Math.floor(b))) : 0)];
  return { hip, foot, walking, restX };
};
