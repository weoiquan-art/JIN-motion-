import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { C, WIN, WIN_H } from "../style.ts";
import { B } from "../timeline.ts";

// The drawn stage before the match cut (beats 20–32), in the coordinates of the archive's
// side shot at the lectern (its 1398×1080 picture, frame 37.7 s), so that at the cut the
// drawing and the film line up: his profile facing left, songkok, the paper in both hands,
// the slanted reading desk, two microphones on the left, an aide in a white uniform behind,
// the stands and a light tower. Below the film's frame (y > 1080) the drawing goes on: his
// sampin, legs and shoes, the stage floor at y 1650.
//
//   beats 20–24  his feet on the stage boards, tracked (one step a beat, the heel on the beat)
//   beats 24–28  wide: he walks in from the right to the lectern (still camera)
//   beat 28      the last step; a whip in to the real shot's frame, his hands on the paper
//   beats 28–32  held; outside the film's frame goes dark; beat 32 is the match cut
// The walk is a pure function of the beat: two-bone legs (hip → knee → ankle) solved for feet
// that stay planted while the body moves, so nothing slides.

type Cam = { x: number; y: number; z: number };
export const toFilm = (px: number, py: number): [number, number] => [px * WIN.k, WIN.y + py * WIN.k];
const pt = (px: number, py: number) => {
  const [x, y] = toFilm(px, py);
  return { x, y };
};

// ------------------------------------------------------------------ the walk
const X_FINAL = 822; // hip x at the lectern
const HIP_Y = 990;
export const FLOOR = 1650;
const ANKLE = FLOOR - 42;
const L1 = 314; // thigh
const L2 = 314; // shin
const LS = 270; // one step
const LAST = B.arrive - 1; // the last full step (foot 1, under the hip's final place)

const hipX = (b: number) => {
  if (b >= B.arrive) return X_FINAL;
  if (b >= LAST) {
    const u = b - LAST;
    return X_FINAL + (LS / 2) * (1 - u) * (1 - u);
  }
  return X_FINAL + LS / 2 + LS * (LAST - b);
};
const plant = (n: number) => (n <= LAST ? X_FINAL + LS * (LAST - n) : X_FINAL + 34);
const hipAt = (b: number): [number, number] => [hipX(b), HIP_Y - (b < B.arrive ? 12 * Math.sin(Math.PI * (b - Math.floor(b))) : 0)];

type Foot = { x: number; y: number; rot: number };
// foot 0 strikes on even beats (and brings the feet together on beat 28), foot 1 on odd beats
const footAt = (j: 0 | 1, b: number): Foot => {
  const last = j === 0 ? B.arrive : LAST;
  let n = Math.floor(b);
  if ((((n - j) % 2) + 2) % 2 !== 0) n -= 1;
  if (n >= last) return { x: plant(last), y: ANKLE, rot: 0 };
  const u = b - n;
  if (u <= 1) {
    // stance: the toe slaps down after the heel strike, the heel peels off at the end
    const slap = u < 0.12 ? 10 * (1 - u / 0.12) : 0;
    const peel = clamp((u - 0.72) / 0.28);
    return { x: plant(n), y: ANKLE - 10 * peel, rot: slap - 16 * peel };
  }
  const v = u - 1;
  return {
    x: lerp(plant(n), plant(n + 2), easeInOut(v)),
    y: ANKLE - (10 * (1 - v) + 52 * Math.sin(Math.PI * v)),
    rot: lerp(-16, 10, easeInOut(v)),
  };
};
// two-bone leg: the knee bends forward (towards −x, where he walks)
const knee = (h: [number, number], a: [number, number]): [number, number] => {
  const dx = a[0] - h[0];
  const dy = a[1] - h[1];
  const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.01);
  const ang = Math.atan2(dy, dx);
  const al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  return [h[0] + L1 * Math.cos(ang + al), h[1] + L1 * Math.sin(ang + al)];
};

const RIM = { stroke: C.gold, strokeWidth: 2.4, fill: "none", vectorEffect: "non-scaling-stroke" as const, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const P = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");

// an oxford in profile, toe to the left; (0, 0) is the ankle, the sole's bottom at y 42
const SHOE_UPPER = "M 36 -12 C 30 -24 0 -26 -24 -20 C -52 -12 -84 0 -112 10 C -140 18 -158 24 -155 33 L -150 36 L 42 36 C 45 20 43 0 36 -12 Z";
const SHOE_TOP = "M 36 -12 C 30 -24 0 -26 -24 -20 C -52 -12 -84 0 -112 10 C -140 18 -158 24 -155 33";
const SHOE_SOLE = "M -153 33 L 43 33 L 43 42 L -8 42 L -12 38 L -72 38 L -78 42 L -140 42 C -152 42 -158 38 -153 33 Z";

const Leg: React.FC<{ h: [number, number]; f: Foot; near: boolean; on: number }> = ({ h, f, near, on }) => {
  const a: [number, number] = [f.x, f.y];
  const k = knee(h, a);
  const fill = near ? "#17223d" : "#0c1426";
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
        <path d={SHOE_UPPER} fill={near ? "#080a11" : "#05060b"} />
        <path d={SHOE_SOLE} fill={near ? "#232836" : "#12151e"} />
        <path d="M -104 12 C -113 21 -113 29 -109 35" stroke="#1d2433" strokeWidth={3} fill="none" />
        <path d="M -40 -16 L -50 -9 M -52 -12 L -62 -5" stroke="#2c3550" strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={-128} cy={20} rx={17} ry={5} transform="rotate(-18 -128 20)" fill={C.cream} opacity={near ? 0.2 : 0.06} />
        <path d={SHOE_TOP} {...RIM} opacity={(near ? 0.9 : 0.3) * on} />
      </g>
      {/* trouser leg over it: thigh (round at the knee), shin ending in a straight hem */}
      <line x1={h[0]} y1={h[1]} x2={k[0]} y2={k[1]} stroke={fill} strokeWidth={96} strokeLinecap="round" />
      <path d={`M ${k[0] + nx * W} ${k[1] + ny * W} L ${hem[0] + nx * (W + 3)} ${hem[1] + ny * (W + 3)} L ${hem[0] - nx * (W + 3)} ${hem[1] - ny * (W + 3)} L ${k[0] - nx * W} ${k[1] - ny * W} Z`} fill={fill} />
      <line x1={k[0] + nx * 30 * side} y1={k[1] + ny * 30 * side} x2={hem[0] + nx * 32 * side} y2={hem[1] + ny * 32 * side} {...RIM} opacity={(near ? 0.75 : 0.25) * on} />
    </g>
  );
};

// ------------------------------------------------------------------ the stage
// crowd in the stands: rows of heads (deterministic)
const CROWD = (() => {
  const out: { x: number; y: number; r: number; c: string }[] = [];
  for (let row = 0; row < 40; row++) {
    const y = 542 + row * 10.8;
    for (let i = 0; i < 300; i++) {
      const h = hash(row * 131 + i * 7.1);
      const x = -560 + i * 12 + (row % 2) * 6 + h * 5;
      const tone = hash(row * 17 + i * 3.3);
      out.push({ x, y: y + h * 4, r: 3 + h * 1.8, c: tone > 0.95 ? "#3d3424" : tone > 0.55 ? "#1b2846" : "#14203b" });
    }
  }
  return out;
})();
const BOKEH = Array.from({ length: 26 }, (_, i) => ({ x: 200 + hash(i * 3.7) * 3300, y: 1040 + hash(i * 5.1 + 2) * 520, r: 22 + hash(i * 1.9) * 46, a: 0.12 + hash(i * 8.3) * 0.25 }));

// camera keys (film space at ×1, the real shot's frame is { 540, 960, 1 })
const FEET_Z = 2.5;
// he is in the frame on the cut to the wide (beat 24), walking towards the lectern on the left
const WIDE = { ...pt(1000, 930), z: 0.74 };
const camAt = (s: number): Cam => {
  const b = beatNow(s);
  if (s < at(B.wide)) {
    const [x, y] = toFilm(hipX(b) - 60, FLOOR - 150);
    // a small jolt down on every heel strike
    const jolt = 5 * Math.exp(-(b - Math.floor(b)) * 9);
    return { x, y: y + jolt, z: FEET_Z };
  }
  if (s < at(B.arrive) - 0.75) return { ...WIDE, z: WIDE.z * (1 + 0.025 * inv(at(B.wide), at(B.arrive), s)) };
  const p = whip(s - at(B.arrive), 0.12, 10);
  // lands a little close (×1.045) and settles exactly on the real frame at the match cut
  const settle = 1 + 0.045 * (1 - easeInOut(inv(at(B.arrive) + 6, at(B.match) - 1, s)));
  const lz = lerp(Math.log(WIDE.z * 1.025), Math.log(settle), p);
  return { x: lerp(WIDE.x, 540, p), y: lerp(WIDE.y, 960, p), z: Math.exp(lz) };
};

export const Drawn: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  const cam = camAt(s);
  const desk = s >= at(B.arrive) - 0.75; // the pose at the lectern (switched inside the whip)
  const [hx, hy] = hipAt(b);
  const dx = hx - X_FINAL;
  const dy = hy - HIP_Y;
  const lean = desk ? 0 : -2;
  const world = `translate(540 960) scale(${cam.z}) translate(${-cam.x} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  // the backdrop and the bokeh move less than the stage (parallax)
  const back = `translate(540 960) scale(${cam.z}) translate(${-(540 + (cam.x - 540) * 0.55)} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  const flutter = Math.sin(s * 0.21) * 2 + Math.sin(s * 0.53) * 1.2;
  const f0 = footAt(0, b);
  const f1 = footAt(1, b);
  const hip: [number, number] = [hx, hy];
  // sampin hem: in front of the leading thigh, behind the trailing one
  const HEM = 1185;
  const thighAt = (f: Foot) => {
    const k = knee(hip, [f.x, f.y]);
    const t = (HEM - hy) / Math.max(1, k[1] - hy);
    return hx + (k[0] - hx) * t;
  };
  const t0 = thighAt(f0);
  const t1 = thighAt(f1);
  const hemFront = Math.min(t0, t1) - 52;
  const hemBack = Math.max(t0, t1) + 56;
  // walking arm: hangs and swings against the near leg
  const swing = desk ? 0 : -9 * Math.cos(Math.PI * (b - B.walk));
  const dark = clamp(inv(at(B.frame) - 4, at(B.match) - 3, s));
  const border = whip(s - at(B.frame), 0, 14);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <radialGradient id="mk-sky" cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor={C.bgCenter} />
          <stop offset="100%" stopColor={C.bgEdge} />
        </radialGradient>
        <linearGradient id="mk-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff2cf" stopOpacity={0.55} />
          <stop offset="70%" stopColor="#ffd98c" stopOpacity={0.12} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </linearGradient>
        <filter id="mk-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <filter id="mk-bokeh" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <radialGradient id="mk-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3cf" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </radialGradient>
        <pattern id="mk-songket" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="26" height="26" fill="#1d1a2c" />
          <path d="M 0 13 L 26 13" stroke={C.gold} strokeWidth={2} opacity={0.35} />
          <circle cx="13" cy="13" r="3" fill={C.gold} opacity={0.45} />
        </pattern>
      </defs>
      <rect width={1080} height={1920} fill="url(#mk-sky)" />
      {/* the backdrop behind the dais: dark, a rail, out-of-focus lights */}
      <g transform={back}>
        <rect x={-900} y={990} width={5200} height={680} fill="#0b1427" />
        <rect x={-900} y={1290} width={5200} height={5} fill={C.gold} opacity={0.25} />
        {Array.from({ length: 60 }).map((_, i) => (
          <rect key={i} x={-900 + i * 88} y={1295} width={10} height={355} fill="#101b33" />
        ))}
        {BOKEH.map((k, i) => (
          <circle key={i} cx={k.x} cy={k.y} r={k.r} fill={C.goldHi} opacity={k.a} filter="url(#mk-bokeh)" />
        ))}
      </g>
      <g transform={world}>
        {/* light tower behind the songkok, its lamp head above the frame */}
        <rect x={818} y={-640} width={22} height={930} fill="#2a3756" />
        <rect x={818} y={-640} width={4} height={930} fill={C.gold} opacity={0.5} />
        <rect x={776} y={-700} width={106} height={70} rx={6} fill="#1c2742" />
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={792 + (i % 4) * 25} cy={-684 + Math.floor(i / 4) * 20} r={6} fill="#ffe7a8" />
        ))}
        <circle cx={829} cy={-665} r={170} fill="url(#mk-lamp)" opacity={0.6} />
        {/* canopy, top right */}
        <path d="M 1230 -40 L 1760 -40 L 1760 170 L 1300 150 Z" fill={C.ink} />
        {/* the stands and the crowd */}
        <rect x={-600} y={530} width={4200} height={460} fill={C.stand} />
        {CROWD.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.c} />
        ))}
        <rect x={-600} y={528} width={4200} height={3} fill={C.gold} opacity={0.22} />
        {/* umbrella */}
        <path d="M 905 540 Q 1035 445 1170 540 Z" fill="#2b3a5c" />
        <path d="M 905 540 Q 1035 445 1170 540" {...RIM} opacity={0.6} />
        {/* the aide in a white uniform, behind (kept dim) */}
        <path d={`M ${P([[520, 1650], [526, 560], [560, 498], [612, 470], [680, 470], [728, 500], [740, 560], [736, 1650]])} Z`} fill="#222b45" />
        <path d="M 526 560 L 560 498 L 612 470" {...RIM} strokeWidth={1.4} opacity={0.3} />
        <path d={`M ${P([[608, 395], [606, 440], [622, 466], [662, 468], [676, 438], [676, 396]])} Z`} fill="#1f1814" />
        <path d={`M ${P([[596, 352], [682, 349], [688, 392], [598, 396]])} Z`} fill={C.ink} />
        {/* the stage floor: boards and the front lip */}
        <rect x={-900} y={FLOOR} width={5200} height={120} fill="#131b2f" />
        {[FLOOR + 22, FLOOR + 50, FLOOR + 84].map((y, r) => (
          <g key={r}>
            <rect x={-900} y={y} width={5200} height={2} fill="#22304d" />
            {Array.from({ length: 34 }).map((_, i) => (
              <rect key={i} x={-900 + i * 160 + (r % 2) * 80} y={y - (r === 0 ? 22 : r === 1 ? 28 : 34)} width={2} height={r === 0 ? 22 : r === 1 ? 28 : 34} fill="#22304d" />
            ))}
          </g>
        ))}
        <rect x={-900} y={FLOOR + 120} width={5200} height={4} fill={C.gold} opacity={0.55} />
        <rect x={-900} y={FLOOR + 124} width={5200} height={900} fill="#070b16" />
        {/* the skirt of the dais below the lip: soft pleats */}
        {Array.from({ length: 70 }).map((_, i) => (
          <rect key={i} x={-900 + i * 76} y={FLOOR + 128} width={30} height={700} fill="#0b1120" />
        ))}
        {/* microphones on their stand */}
        <path d={`M 161 ${FLOOR} L 398 505`} stroke="#0e1424" strokeWidth={8} />
        <path d="M 384 500 L 470 462 M 396 514 L 520 482" stroke="#0e1424" strokeWidth={7} strokeLinecap="round" />
        {[
          [452, 438, -8],
          [502, 460, -6],
        ].map(([x, y, r], i) => (
          <g key={i} transform={`rotate(${r} ${x + 40} ${y + 13})`}>
            <rect x={x} y={y} width={80} height={26} rx={13} fill={C.ink} />
            <rect x={x + 50} y={y + 3} width={27} height={20} rx={9} fill="#232b40" />
            <path d={`M ${x + 52} ${y + 6} L ${x + 52} ${y + 20} M ${x + 59} ${y + 5} L ${x + 59} ${y + 21} M ${x + 66} ${y + 5} L ${x + 66} ${y + 21}`} stroke="#3b4560" strokeWidth={1.5} />
            <path d={`M ${x + 6} ${y + 1} L ${x + 74} ${y + 1}`} {...RIM} opacity={0.85} />
          </g>
        ))}
        {/* the slanted reading desk and its body, down to the floor */}
        <path d={`M ${P([[279, 495], [714, 750], [714, 770], [279, 515]])} Z`} fill="#b9b1a0" opacity={0.85} />
        <path d="M 279 495 L 714 750" {...RIM} />
        <path d={`M ${P([[474, 770], [729, 770], [729, FLOOR], [474, FLOOR]])} Z`} fill="#0a0f1c" />
        <path d={`M 729 770 L 729 ${FLOOR}`} {...RIM} strokeWidth={1.4} opacity={0.35} />
        {/* shadows of his feet */}
        {[f0, f1].map((f, i) => (
          <ellipse key={i} cx={f.x - 56} cy={FLOOR + 3} rx={110 * (1 - (ANKLE - f.y) / 160)} ry={9} fill="#000" opacity={0.45 * (1 - (ANKLE - f.y) / 90)} />
        ))}
        {/* far leg, then near leg (both under the sampin) */}
        <Leg h={hip} f={f1} near={false} on={1} />
        <Leg h={hip} f={f0} near on={1} />
        {/* gold dust off each heel strike */}
        {!desk
          ? [0, 1].map((j) => {
              const n = Math.floor(b);
              const since = b - n;
              if ((n - j) % 2 !== 0 || since > 0.6) return null;
              const f = footAt(j as 0 | 1, n + 0.001);
              return Array.from({ length: 9 }).map((_, i) => {
                const a = Math.PI * (0.15 + 0.7 * hash(i * 3.1 + n));
                const r = since * (90 + 70 * hash(i * 1.3 + n));
                return <circle key={`${j}-${i}`} cx={f.x + 20 + Math.cos(a) * r * (i % 2 ? 1 : -1)} cy={FLOOR - Math.sin(a) * r * 0.6} r={3.5 * (1 - since / 0.6)} fill={C.goldHi} opacity={0.8 * (1 - since / 0.6)} />;
              });
            })
          : null}
        {/* everything above the hips moves with the body */}
        <g transform={`translate(${dx} ${dy}) rotate(${lean} ${X_FINAL} ${HIP_Y})`}>
          {/* sampin (songket wrap) from the waist to above the knees */}
          <path d={`M ${P([[730, 830], [930, 830], [hemBack - dx, HEM], [hemFront - dx, HEM]])} Z`} fill="url(#mk-songket)" />
          <path d={`M ${hemFront - dx} ${HEM} L 730 830`} {...RIM} opacity={0.7} />
          <path d={`M ${hemFront - dx} ${HEM} L ${hemBack - dx} ${HEM}`} stroke={C.gold} strokeWidth={4} opacity={0.5} vectorEffect="non-scaling-stroke" />
          {/* his body (dark baju) and shoulders */}
          <path d={`M ${P([[742, 515], [800, 498], [860, 496], [906, 506], [928, 600], [936, 760], [934, 850], [724, 850], [724, 760], [734, 600]])} Z`} fill={C.navy} />
          <path d={`M ${P([[724, 820], [734, 600], [742, 515], [800, 498], [860, 496], [906, 506]])}`} {...RIM} />
          {desk ? (
            <>
              {/* forearm and sleeve cuff */}
              <path d={`M ${P([[770, 540], [820, 548], [826, 612], [784, 634], [768, 592]])} Z`} fill={C.navy2} />
              <path d={`M ${P([[768, 588], [806, 578], [816, 624], [778, 634]])} Z`} fill={C.navy} />
              <path d="M 768 588 L 806 578" {...RIM} />
              {/* the paper in his hands */}
              <g transform={`translate(0 ${flutter * 0.4}) rotate(${flutter * 0.25} 690 595)`}>
                <path d={`M ${P([[630, 568], [744, 577], [750, 616], [636, 609]])} Z`} fill={C.cream} />
                <path d="M 644 580 L 724 586 M 646 589 L 730 595 M 648 598 L 712 603" stroke="#a49c8a" strokeWidth={1.4} opacity={0.55} />
                <path d="M 630 568 L 744 577" {...RIM} />
                {[644, 653, 662, 671].map((x, i) => (
                  <g key={i}>
                    <path d={`M ${x - 4} ${571 + i * 0.7} C ${x - 4} ${563 + i * 0.7} ${x + 4} ${563 + i * 0.7} ${x + 4} ${571 + i * 0.7} L ${x + 4} ${580 + i * 0.7} C ${x + 4} ${584 + i * 0.7} ${x - 4} ${584 + i * 0.7} ${x - 4} ${580 + i * 0.7} Z`} fill="#33221c" />
                    <path d={`M ${x - 4} ${571 + i * 0.7} C ${x - 4} ${563 + i * 0.7} ${x + 4} ${563 + i * 0.7} ${x + 4} ${571 + i * 0.7}`} {...RIM} strokeWidth={1.6} />
                  </g>
                ))}
              </g>
              {/* near hand: knuckles along the paper's top edge, fingers curling over it */}
              <path
                d="M 776 596 C 768 588 758 583 748 581 C 744 576 738 575 735 579 C 731 574 725 573 722 578 C 718 573 712 573 709 578 C 705 574 699 575 697 581 C 694 588 695 597 700 602 C 704 606 709 604 710 599 L 712 590 C 714 600 719 606 724 604 C 727 602 727 596 726 591 C 729 600 734 606 739 603 C 742 601 741 595 740 590 C 744 598 750 602 754 598 C 757 604 760 612 756 620 C 750 628 738 630 732 624 C 728 620 731 614 737 614 C 750 616 768 618 780 612 Z"
                fill="#3b2721"
              />
              <path d="M 776 596 C 768 588 758 583 748 581 L 752 598 C 762 601 770 604 778 604 Z" fill="#5b3b2d" />
              <path d="M 712 590 L 711 600 M 726 591 L 725 601 M 740 590 L 739 600" stroke="#1f130e" strokeWidth={1.2} />
              <path d="M 776 596 C 768 588 758 583 748 581 C 744 576 738 575 735 579 C 731 574 725 573 722 578 C 718 573 712 573 709 578 C 705 574 699 575 697 581 C 694 588 695 597 700 602" {...RIM} />
            </>
          ) : (
            // walking: the arm hangs and swings, the rolled proclamation in his hand
            <g transform={`rotate(${swing} 846 548)`}>
              <path d={`M ${P([[818, 540], [876, 540], [884, 760], [870, 900], [828, 900], [814, 760]])} Z`} fill={C.navy2} />
              <path d="M 818 540 L 814 760 L 828 900" {...RIM} opacity={0.8} />
              <path d={`M ${P([[826, 892], [872, 892], [870, 914], [828, 914]])} Z`} fill={C.navy} />
              <g transform="rotate(-6 830 927)">
                <rect x={738} y={914} width={188} height={27} rx={5} fill="#ddd3bd" />
                <rect x={740} y={915} width={184} height={8} rx={4} fill="#f6efdf" opacity={0.7} />
                <ellipse cx={740} cy={927.5} rx={7} ry={13.5} fill="#b3a88f" />
                <ellipse cx={740} cy={927.5} rx={3} ry={6} fill="#7d735e" />
                <rect x={800} y={912} width={13} height={31} fill={C.goldLo} />
                <path d="M 742 914 L 926 914" {...RIM} opacity={0.6} />
              </g>
              <path d="M 826 908 C 820 930 832 958 852 960 C 874 962 884 936 876 910 Z" fill="#3b2721" />
              <path d="M 826 908 C 820 930 832 958 852 960" {...RIM} strokeWidth={1.6} />
            </g>
          )}
          {/* neck and collar */}
          <path d={`M ${P([[778, 466], [790, 502], [866, 500], [858, 462]])} Z`} fill="#2a1f1b" />
          <path d={`M ${P([[770, 492], [800, 502], [870, 500], [880, 488], [866, 512], [790, 516]])} Z`} fill={C.navy2} />
          {/* head in profile, facing left */}
          <path
            d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470], [800, 478], [848, 470], [888, 432], [892, 376]])} Z`}
            fill="#3b2a22"
          />
          <path d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470]])}`} {...RIM} />
          {/* songkok */}
          <path d={`M ${P([[770, 282], [886, 278], [892, 372], [768, 376]])} Z`} fill={C.ink} />
          <path d={`M ${P([[768, 376], [770, 282], [886, 278]])}`} {...RIM} />
        </g>
      </g>
      {/* spotlight cone from above, following him, with dust */}
      <g transform={world}>
        {desk ? <ellipse cx={700} cy={598} rx={150} ry={95} fill="url(#mk-lamp)" opacity={0.42} style={{ mixBlendMode: "screen" }} /> : null}
        <path d={`M ${hx - 70} -760 L ${hx + 70} -760 L ${hx + 330} ${FLOOR + 60} L ${hx - 370} ${FLOOR + 60} Z`} fill="url(#mk-cone)" filter="url(#mk-soft)" opacity={lerp(1, 0.3, inv(1.1, 2.2, cam.z))} style={{ mixBlendMode: "screen" }} />
        <ellipse cx={hx - 30} cy={FLOOR + 10} rx={300} ry={26} fill="#ffe2a0" opacity={0.18} filter="url(#mk-soft)" />
        {Array.from({ length: 80 }).map((_, i) => {
          const r = hash(i * 4.1 + 2);
          const x = hx - 300 + hash(i * 9.7) * 600 + Math.sin(s * 0.025 + i) * 10;
          const y = FLOOR - ((hash(i * 2.3 + 7) * 2300 + s * (0.8 + r * 1.4)) % 2300);
          const tw = 0.3 + 0.7 * Math.abs(Math.sin(s * 0.06 + i * 1.3));
          return <circle key={i} cx={x} cy={y} r={(1.4 + r * 2.4) / Math.max(1, cam.z * 0.35)} fill={r > 0.7 ? C.goldHi : C.cream} opacity={0.5 * tw} />;
        })}
      </g>
      {/* beats 30–32: outside the real film's frame goes dark, a frame draws itself */}
      {dark > 0 ? (
        <>
          <rect x={0} y={0} width={1080} height={WIN.y} fill={C.bgEdge} opacity={0.94 * dark} />
          <rect x={0} y={WIN.y + WIN_H} width={1080} height={1920 - WIN.y - WIN_H} fill={C.bgEdge} opacity={0.94 * dark} />
          <rect x={1} y={WIN.y} width={1078} height={WIN_H} fill="none" stroke={C.cream} strokeOpacity={0.25 + 0.3 * (1 - border)} strokeWidth={2} pathLength={1000} strokeDasharray={`${1000 * border} 1000`} />
        </>
      ) : null}
    </svg>
  );
};

// Where his head is on screen in the last drawn frame (and in the real shot): for the name tag.
export const HEAD_ON_SCREEN = toFilm(826, 300);
