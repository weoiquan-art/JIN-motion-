import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, easeOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { C, WIN, WIN_H } from "../style.ts";
import { B } from "../timeline.ts";

// The drawn stage (beats 108–152), in the coordinates of the archive's side shot at the lectern
// (its 1398×1080 picture, frame 37.7 s), so that at the cut the drawing and the film line up:
// his profile facing left, songkok, both hands resting on the lower end of the slanted reading
// board (where they are in the film: JIN circled them on the frame), two microphones on the
// left, an aide in a white uniform behind, the stands and a light tower. Below the film's frame
// (y > 1080) the drawing goes on: his sampin, legs and shoes, the stage floor at y 1650.
//
//   beats 108–124  day 0: the stadium waits — the camera comes down from a light tower to the
//                  empty lectern (he is not there yet)
//   beats 124–132  his feet on the stage boards, tracked (one step a beat, the heel on the beat)
//   beats 132–140  wide: he walks in from the right to the lectern, the camera following
//   beat 140       the last step; a whip in to the real shot's frame
//   beat 141       his hands come to rest on the end of the reading board
//   beats 141–152  held (he breathes); from beat 148 outside the film's frame goes dark;
//                  beat 152 is the match cut
// The walk is a pure function of the beat: two-bone legs (hip → knee → ankle) solved for feet
// that stay planted while the body moves, so nothing slides. The arms at the lectern are
// two-bone too (shoulder → elbow → wrist), the elbows bending back, the hands planted.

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

// ------------------------------------------------------------------ the arms at the lectern
// The reading board's top edge runs from (279, 495) down to its lower end at (714, 750), as in
// the real frame. His hands rest on that end (JIN circled them there: about x 657–799,
// y 694–800). Shapes on the board are drawn in its own frame: u from the end up the slope,
// v away from the surface.
const TIP: [number, number] = [714, 750];
const BOARD_RAD = Math.PI + Math.atan((750 - 495) / (714 - 279));
const BOARD_DEG = (BOARD_RAD * 180) / Math.PI;
const onBoard = (u: number, v: number): [number, number] => [TIP[0] + u * Math.cos(BOARD_RAD) - v * Math.sin(BOARD_RAD), TIP[1] + u * Math.sin(BOARD_RAD) + v * Math.cos(BOARD_RAD)];
const SHOULDER: [number, number] = [848, 548];
const UPPER = 238; // shoulder → elbow
const FORE = 165; // elbow → wrist (a little foreshortened: the forearms come towards the camera)
// two-bone arm: the elbow bends back (towards +x, behind the hands)
const elbowOf = (sh: [number, number], w: [number, number]): [number, number] => {
  const dx = w[0] - sh[0];
  const dy = w[1] - sh[1];
  const d = Math.min(Math.hypot(dx, dy), UPPER + FORE - 0.01);
  const ang = Math.atan2(dy, dx);
  const al = Math.acos(clamp((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d), -1, 1));
  return [sh[0] + UPPER * Math.cos(ang - al), sh[1] + UPPER * Math.sin(ang - al)];
};
// a limb segment as a tapered band from a (width wa) to b (width wb)
const band = (a: [number, number], b: [number, number], wa: number, wb: number) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / l;
  const ny = (b[0] - a[0]) / l;
  return `M ${a[0] + (nx * wa) / 2} ${a[1] + (ny * wa) / 2} L ${b[0] + (nx * wb) / 2} ${b[1] + (ny * wb) / 2} L ${b[0] - (nx * wb) / 2} ${b[1] - (ny * wb) / 2} L ${a[0] - (nx * wa) / 2} ${a[1] - (ny * wa) / 2} Z`;
};
// the edge of a band on the side whose outward normal points towards (dx, dy)
const edgeToward = (a: [number, number], b: [number, number], wa: number, wb: number, dx: number, dy: number) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let nx = -(b[1] - a[1]) / l;
  let ny = (b[0] - a[0]) / l;
  if (nx * dx + ny * dy < 0) {
    nx = -nx;
    ny = -ny;
  }
  return `M ${a[0] + (nx * wa) / 2} ${a[1] + (ny * wa) / 2} L ${b[0] + (nx * wb) / 2} ${b[1] + (ny * wb) / 2}`;
};
// the point d along the way from a towards b
const toward = (a: [number, number], b: [number, number], d: number): [number, number] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l];
};
// a hand on the board's lower end (board frame: x up the slope, y away from the surface):
// the palm flat on the surface, the fingers up the slope, the thumb hooked under the end
const HAND =
  "M -24 27 C -12 30 6 31 18 30 C 26 30 32 28 40 25 C 50 22 60 18 70 13 C 78 9 84 5 86 2 C 87 0 85 -1 82 -1 L 2 -1 C -2 -4 -6 -10 -8 -16 C -10 -21 -16 -22 -18 -17 C -19 -11 -21 -4 -24 3 Z";
const HAND_LIT = "M -24 27 C -12 30 6 31 18 30 C 26 30 32 28 40 25 C 50 22 60 18 70 13 L 66 10 C 56 15 46 19 36 21 C 26 23 10 24 -24 21 Z";
const HAND_TOP = "M -24 27 C -12 30 6 31 18 30 C 26 30 32 28 40 25 C 50 22 60 18 70 13 C 78 9 84 5 86 2";
const WRIST: [number, number] = [-24, 15];

const Hand: React.FC<{ u: number; v: number; near: boolean }> = ({ u, v, near }) => (
  <g transform={`translate(${TIP[0]} ${TIP[1]}) rotate(${BOARD_DEG}) translate(${u} ${v})`}>
    <path d={HAND} fill={near ? "#5b3b2d" : "#2a1b15"} />
    {near ? (
      <>
        <path d={HAND_LIT} fill="#80574a" />
        {/* the knuckles, the line between the fingers, the crease at the thumb */}
        <path d="M 30 22 C 32 25 36 25 38 22 M 46 19 C 48 22 52 22 54 19" stroke="#3b2721" strokeWidth={1.4} fill="none" />
        <path d="M 40 12 C 54 10 68 6 80 2" stroke="#3b2721" strokeWidth={1.4} fill="none" />
        <path d="M -2 -3 C -6 -6 -8 -10 -9 -14" stroke="#3b2721" strokeWidth={1.3} fill="none" />
        <path d={HAND_TOP} {...RIM} />
      </>
    ) : (
      <path d={HAND_TOP} {...RIM} opacity={0.35} />
    )}
  </g>
);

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
const logLerp = (a: number, b: number, u: number) => Math.exp(lerp(Math.log(a), Math.log(b), u));
const camLerp = (a: Cam, b: Cam, u: number): Cam => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: logLerp(a.z, b.z, u) });
// day 0: from the lamp head of the light tower down to the empty lectern, then a slow push
const LAMP: Cam = { ...pt(829, -600), z: 1.5 };
const STAGE: Cam = { ...pt(860, 900), z: 0.6 };
const STAGE2: Cam = { ...pt(830, 940), z: 0.68 };
const CRANE = [B.day0 + 0.5, B.day0 + 10] as const;
// the wide: he walks in from the right, the camera drifting left with him
const WIDE_A: Cam = { ...pt(2150, 960), z: 0.74 };
const WIDE_B: Cam = { ...pt(1000, 960), z: 0.84 };
// his head in the real side shot (and in the last drawn frames): the name tag rings it
const HEAD_SRC: [number, number] = [818, 378];
const [HX, HY] = toFilm(...HEAD_SRC);
export const HEAD = { x: HX, y: HY, rx: 84, ry: 104 };
// a camera at zoom z that keeps his head where the real shot has it
const onHead = (z: number): Cam => ({ x: HX - (HX - 540) / z, y: HY - (HY - 960) / z, z });
const camAt = (s: number): Cam => {
  const b = beatNow(s);
  if (s < at(B.walk)) {
    if (b < CRANE[1]) return camLerp(LAMP, STAGE, easeInOut(inv(CRANE[0], CRANE[1], b)));
    return camLerp(STAGE, STAGE2, easeInOut(inv(CRANE[1], B.walk, b)));
  }
  if (s < at(B.wide)) {
    const [x, y] = toFilm(hipX(b) - 60, FLOOR - 150);
    // a small jolt down on every heel strike
    const jolt = 5 * Math.exp(-(b - Math.floor(b)) * 9);
    return { x, y: y + jolt, z: FEET_Z };
  }
  if (s < at(B.arrive) - 0.75) return camLerp(WIDE_A, WIDE_B, inv(B.wide, B.arrive, b));
  const p = whip(s - at(B.arrive), 0.12, 10);
  // lands a little close (×1.045, his head already in place) and settles on the real frame by the cut
  const settle = 1 + 0.045 * (1 - easeInOut(inv(at(B.arrive) + 6, at(B.match) - 1, s)));
  return camLerp(WIDE_B, onHead(settle), p);
};

// a cone of light from the top of the light tower, with dust in it
const Cone: React.FC<{ x: number; s: number; z: number; a: number; seed: number }> = ({ x, s, z, a, seed }) =>
  a > 0.01 ? (
    <g opacity={a}>
      <path d={`M ${x - 70} -760 L ${x + 70} -760 L ${x + 330} ${FLOOR + 60} L ${x - 370} ${FLOOR + 60} Z`} fill="url(#mk-cone)" filter="url(#mk-soft)" opacity={lerp(1, 0.3, inv(1.1, 2.2, z))} style={{ mixBlendMode: "screen" }} />
      <ellipse cx={x - 30} cy={FLOOR + 10} rx={300} ry={26} fill="#ffe2a0" opacity={0.18} filter="url(#mk-soft)" />
      {Array.from({ length: 70 }).map((_, i) => {
        const r = hash(i * 4.1 + 2 + seed);
        const px = x - 300 + hash(i * 9.7 + seed) * 600 + Math.sin(s * 0.025 + i) * 10;
        const py = FLOOR - ((hash(i * 2.3 + 7 + seed) * 2300 + s * (0.8 + r * 1.4)) % 2300);
        const tw = 0.3 + 0.7 * Math.abs(Math.sin(s * 0.06 + i * 1.3));
        return <circle key={i} cx={px} cy={py} r={(1.4 + r * 2.4) / Math.max(1, z * 0.35)} fill={r > 0.7 ? C.goldHi : C.cream} opacity={0.5 * tw} />;
      })}
    </g>
  ) : null;

export const Drawn: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  const cam = camAt(s);
  const desk = s >= at(B.arrive) - 0.75; // the pose at the lectern (switched inside the whip)
  const here = s >= at(B.walk) - 0.75; // day 0 (beats 108–124): the lectern waits, he is not on the stage yet
  const [hx, hy] = hipAt(b);
  const dx = hx - X_FINAL;
  const dy = hy - HIP_Y;
  const lean = desk ? 0 : -2;
  const world = `translate(540 960) scale(${cam.z}) translate(${-cam.x} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  // the backdrop and the bokeh move less than the stage (parallax)
  const back = `translate(540 960) scale(${cam.z}) translate(${-(540 + (cam.x - 540) * 0.55)} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  // at the lectern: the hands come down onto the end of the board (beats 140–141), then he breathes
  const land = easeOut(inv(at(B.arrive), at(B.touch), s));
  const liftU = -14 * (1 - land);
  const liftV = 46 * (1 - land);
  const breath = desk ? 1.8 * Math.sin((2 * Math.PI * Math.max(0, b - B.touch)) / 4) : 0;
  const sh: [number, number] = [SHOULDER[0], SHOULDER[1] - breath];
  const wristN = onBoard(WRIST[0] + liftU, WRIST[1] + liftV);
  const elbowN = elbowOf(sh, wristN);
  const farU = 16;
  const farV = 2;
  const wristF = onBoard(WRIST[0] + farU + liftU, WRIST[1] + farV + liftV);
  const tTouch = s - at(B.touch);
  const glint = tTouch >= -0.75 ? Math.exp(-Math.max(0, tTouch) / 5) : 0;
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
        <rect x={-900} y={990} width={7200} height={680} fill="#0b1427" />
        <rect x={-900} y={1290} width={7200} height={5} fill={C.gold} opacity={0.25} />
        {Array.from({ length: 82 }).map((_, i) => (
          <rect key={i} x={-900 + i * 88} y={1295} width={10} height={355} fill="#101b33" />
        ))}
        {BOKEH.map((k, i) => (
          <circle key={i} cx={k.x} cy={k.y} r={k.r} fill={C.goldHi} opacity={k.a} filter="url(#mk-bokeh)" />
        ))}
      </g>
      <g transform={world}>
        {/* light tower behind the songkok, its lamp head above the frame */}
        <rect x={818} y={-640} width={22} height={1180} fill="#2a3756" />
        <rect x={818} y={-640} width={4} height={1180} fill={C.gold} opacity={0.5} />
        <rect x={776} y={-700} width={106} height={70} rx={6} fill="#1c2742" />
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={792 + (i % 4) * 25} cy={-684 + Math.floor(i / 4) * 20} r={6} fill="#ffe7a8" />
        ))}
        <circle cx={829} cy={-665} r={170} fill="url(#mk-lamp)" opacity={0.6} />
        {/* the roof of the stand on the right: its edge is top right in the real frame, so it is there
            from the whip in to that frame (in the wider shots it would float in the sky) */}
        {desk ? <path d="M 1230 -40 L 1760 -40 L 1760 170 L 1300 150 Z" fill={C.ink} /> : null}
        {/* the stands and the crowd */}
        <rect x={-600} y={530} width={4200} height={460} fill={C.stand} />
        {CROWD.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.c} />
        ))}
        <rect x={-600} y={528} width={4200} height={3} fill={C.gold} opacity={0.22} />
        {/* umbrella */}
        <path d="M 905 540 Q 1035 445 1170 540 Z" fill="#2b3a5c" />
        <path d="M 905 540 Q 1035 445 1170 540" {...RIM} opacity={0.6} />
        {/* the aide in a white uniform, behind (kept dim); not there on day 0, the lectern waits empty */}
        {here ? (
          <>
            <path d={`M ${P([[520, 1650], [526, 560], [560, 498], [612, 470], [680, 470], [728, 500], [740, 560], [736, 1650]])} Z`} fill="#222b45" />
            <path d="M 526 560 L 560 498 L 612 470" {...RIM} strokeWidth={1.4} opacity={0.3} />
            <path d={`M ${P([[608, 395], [606, 440], [622, 466], [662, 468], [676, 438], [676, 396]])} Z`} fill="#1f1814" />
            <path d={`M ${P([[596, 352], [682, 349], [688, 392], [598, 396]])} Z`} fill={C.ink} />
          </>
        ) : null}
        {/* the stage floor: boards and the front lip */}
        <rect x={-900} y={FLOOR} width={7200} height={120} fill="#131b2f" />
        {[FLOOR + 22, FLOOR + 50, FLOOR + 84].map((y, r) => (
          <g key={r}>
            <rect x={-900} y={y} width={7200} height={2} fill="#22304d" />
            {Array.from({ length: 46 }).map((_, i) => (
              <rect key={i} x={-900 + i * 160 + (r % 2) * 80} y={y - (r === 0 ? 22 : r === 1 ? 28 : 34)} width={2} height={r === 0 ? 22 : r === 1 ? 28 : 34} fill="#22304d" />
            ))}
          </g>
        ))}
        <rect x={-900} y={FLOOR + 120} width={7200} height={4} fill={C.gold} opacity={0.55} />
        <rect x={-900} y={FLOOR + 124} width={7200} height={2600} fill="#070b16" />
        {/* the skirt of the dais below the lip: soft pleats */}
        {Array.from({ length: 95 }).map((_, i) => (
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
        {desk ? (
          <g transform={`translate(${TIP[0]} ${TIP[1]}) rotate(${BOARD_DEG})`} opacity={clamp((s - at(B.arrive) + 0.75) / 4)}>
            <path d="M 24 -2 L 236 -2 L 240 -15 L 26 -15 Z" fill={C.cream} opacity={0.9} />
            <path d="M 60 -6 L 200 -6 M 60 -10 L 180 -10" stroke="#a49c8a" strokeWidth={1.2} opacity={0.6} />
          </g>
        ) : null}
        {desk ? (
          <g transform={`translate(${TIP[0]} ${TIP[1]}) rotate(${BOARD_DEG})`}>
            <ellipse cx={40} cy={-3} rx={54} ry={6} fill="#000" opacity={0.45 * land} filter="url(#mk-bokeh)" />
          </g>
        ) : null}
        {glint > 0.01 ? <path d={`M ${onBoard(-4, 0).join(" ")} L ${onBoard(170, 0).join(" ")}`} stroke={C.goldHi} strokeWidth={5} strokeLinecap="round" opacity={0.85 * glint} filter="url(#mk-bokeh)" /> : null}
        <path d={`M ${P([[474, 770], [729, 770], [729, FLOOR], [474, FLOOR]])} Z`} fill="#0a0f1c" />
        <path d={`M 729 770 L 729 ${FLOOR}`} {...RIM} strokeWidth={1.4} opacity={0.35} />
        {/* shadows of his feet */}
        {(here ? [f0, f1] : []).map((f, i) => (
          <ellipse key={i} cx={f.x - 56} cy={FLOOR + 3} rx={110 * (1 - (ANKLE - f.y) / 160)} ry={9} fill="#000" opacity={0.45 * (1 - (ANKLE - f.y) / 90)} />
        ))}
        {/* far leg, then near leg (both under the sampin) */}
        {here ? <Leg h={hip} f={f1} near={false} on={1} /> : null}
        {here ? <Leg h={hip} f={f0} near on={1} /> : null}
        {/* gold dust off each heel strike */}
        {here && !desk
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
        {here ? (
          <g transform={`translate(${dx} ${dy}) rotate(${lean} ${X_FINAL} ${HIP_Y})`}>
            {/* sampin (songket wrap) from the waist to above the knees */}
            <path d={`M ${P([[730, 830], [930, 830], [hemBack - dx, HEM], [hemFront - dx, HEM]])} Z`} fill="url(#mk-songket)" />
            <path d={`M ${hemFront - dx} ${HEM} L 730 830`} {...RIM} opacity={0.7} />
            <path d={`M ${hemFront - dx} ${HEM} L ${hemBack - dx} ${HEM}`} stroke={C.gold} strokeWidth={4} opacity={0.5} vectorEffect="non-scaling-stroke" />
            {/* at the lectern, the far arm: its hand on the board just beyond the near one, the forearm going behind him */}
            {desk ? (
              <>
                <path d={band(wristF, [wristF[0] + 90, wristF[1] + 14], 34, 42)} fill="#0a1222" />
                <Hand u={farU + liftU} v={farV + liftV} near={false} />
              </>
            ) : null}
            {/* his body (dark baju) and shoulders */}
            <g transform={`translate(0 ${-breath})`}>
              <path d={`M ${P([[742, 515], [800, 498], [860, 496], [906, 506], [928, 600], [936, 760], [934, 850], [724, 850], [724, 760], [734, 600]])} Z`} fill={C.navy} />
              <path d={`M ${P([[724, 820], [734, 600], [742, 515], [800, 498], [860, 496], [906, 506]])}`} {...RIM} />
            </g>
            {desk ? (
              <>
                {/* the near arm: upper arm from the shoulder, the elbow back, the forearm forward to the hand on the board */}
                <path d={band(sh, elbowN, 60, 52)} fill="#131d36" />
                <circle cx={elbowN[0]} cy={elbowN[1]} r={26} fill="#131d36" />
                <path d={band(elbowN, wristN, 52, 38)} fill="#1c2a49" />
                <path d={band(wristN, toward(wristN, elbowN, 16), 40, 43)} fill="#0d1628" />
                <path d={edgeToward(sh, elbowN, 60, 52, -1, 0)} {...RIM} opacity={0.22} />
                <path d={edgeToward(elbowN, wristN, 52, 38, 0, -1)} {...RIM} />
                <Hand u={liftU} v={liftV} near />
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
            <g transform={`translate(0 ${-breath})`}>
              {/* neck and collar */}
              <path d={`M ${P([[778, 466], [790, 502], [866, 500], [858, 462]])} Z`} fill="#2a1f1b" />
              <path d={`M ${P([[770, 492], [800, 502], [870, 500], [880, 488], [866, 512], [790, 516]])} Z`} fill={C.navy2} />
              {/* head in profile, facing left */}
              <path d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470], [800, 478], [848, 470], [888, 432], [892, 376]])} Z`} fill="#3b2a22" />
              <path d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470]])}`} {...RIM} />
              {/* songkok */}
              <path d={`M ${P([[770, 282], [886, 278], [892, 372], [768, 376]])} Z`} fill={C.ink} />
              <path d={`M ${P([[768, 376], [770, 282], [886, 278]])}`} {...RIM} />
            </g>
          </g>
        ) : null}
      </g>
      {/* light: a cone from the tower onto the lectern (it waits there on day 0), another following him */}
      <g transform={world}>
        {desk ? <ellipse cx={712} cy={732} rx={130} ry={78} fill="url(#mk-lamp)" opacity={0.42 * clamp((s - at(B.arrive)) / 10)} style={{ mixBlendMode: "screen" }} /> : null}
        <Cone x={X_FINAL} s={s} z={cam.z} a={1} seed={0} />
        {here ? <Cone x={hx} s={s} z={cam.z} a={clamp((hx - X_FINAL - 150) / 500)} seed={50} /> : null}
      </g>
      {/* beats 148–152: outside the real film's frame goes dark, a frame draws itself */}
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
