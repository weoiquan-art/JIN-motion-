import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { ANKLE, Body, FLOOR, type Foot, hemOf, HIP_Y, Leg, LS, P, RIM } from "../figure";
import { C, WIN } from "../style.ts";
import { B } from "../timeline.ts";
import { HandsShot, PovShot, ProfileShot, ReplicaShot } from "./Stage";

// The drawn stage (beats 128–160 in the seventh version), in the coordinates of the archive's side shot
// at the lectern (its 1398×1080 picture, frame 37.7 s): his profile facing left, both hands
// resting on the lower end of the slanted reading board, two microphones on the left, an aide in
// a white uniform behind, the stands and a light tower; below the film's frame (y > 1080) his
// sampin, legs and shoes, the stage floor at y 1650.
//
//   beats 128–136  day 0 (the song's first drop): the camera comes down from a light tower to the
//                  empty lectern (16 beats in the sixth version, 8 now)
//   beats 136–142  his feet on the stage boards, tracked (one step a beat, the heel on the beat)
//   beats 142–148  wide: he walks in from the right to the lectern, the camera following
//   beat 148       a hard cut to his hands, close; they land on the board on beat 149
//   beats 150–160  his face, what he sees, the drawn wide (Stage.tsx); beat 160 is the real film
// The walk is a pure function of the beat: two-bone legs (hip → knee → ankle) solved for feet
// that stay planted while the body moves, so nothing slides.
// His body (legs, sampin, baju, arm, head, tengkolok) is in ../figure.tsx.

type Cam = { x: number; y: number; z: number };
export const toFilm = (px: number, py: number): [number, number] => [px * WIN.k, WIN.y + py * WIN.k];
const pt = (px: number, py: number) => {
  const [x, y] = toFilm(px, py);
  return { x, y };
};

// ------------------------------------------------------------------ the walk
const X_FINAL = 822; // hip x at the lectern (BODY_X in figure.tsx)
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
const CRANE = [B.day0 + 0.5, B.day0 + 6] as const;
// the wide: he walks in from the right, the camera drifting left with him; it starts 697 px left of
// his hip (where the sixth version's 8-beat wide had him), so he enters at the same place on screen
const WIDE_A: Cam = { ...pt(hipX(B.wide) - 697, 960), z: 0.74 };
const WIDE_B: Cam = { ...pt(1000, 960), z: 0.84 };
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
  return camLerp(WIDE_A, WIDE_B, inv(B.wide, B.arrive, b));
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
  // sixth version: from the arrival, his hands, his face, what he sees, the drawn wide (Stage.tsx)
  if (s >= at(B.replica) - 0.75) return <ReplicaShot s={s} />;
  if (s >= at(B.pov) - 0.75) return <PovShot s={s} />;
  if (s >= at(B.name) - 0.75) return <ProfileShot s={s} />;
  if (s >= at(B.arrive) - 0.75) return <HandsShot s={s} />;
  return <Walk s={s} />;
};

const Walk: React.FC<{ s: number }> = ({ s }) => {
  const b = beatNow(s);
  const cam = camAt(s);
  const here = s >= at(B.walk) - 0.75; // day 0 (beats 128–136): the lectern waits, he is not on the stage yet
  const [hx, hy] = hipAt(b);
  const dx = hx - X_FINAL;
  const dy = hy - HIP_Y;
  const lean = -2;
  const world = `translate(540 960) scale(${cam.z}) translate(${-cam.x} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  // the backdrop and the bokeh move less than the stage (parallax)
  const back = `translate(540 960) scale(${cam.z}) translate(${-(540 + (cam.x - 540) * 0.55)} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  const f0 = footAt(0, b);
  const f1 = footAt(1, b);
  const hip: [number, number] = [hx, hy];
  // sampin hem: in front of the leading thigh, behind the trailing one
  const { hemFront, hemBack } = hemOf(hip, f0, f1);
  // walking arm: hangs and swings against the near leg
  const swing = -9 * Math.cos(Math.PI * (b - B.walk));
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
        {here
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
          <Body
            dx={dx}
            dy={dy}
            lean={lean}
            hemFront={hemFront}
            hemBack={hemBack}
            breath={0}
            swing={swing}
          />
        ) : null}
      </g>
      {/* light: a cone from the tower onto the lectern (it waits there on day 0), another following him */}
      <g transform={world}>
        <Cone x={X_FINAL} s={s} z={cam.z} a={1} seed={0} />
        {here ? <Cone x={hx} s={s} z={cam.z} a={clamp((hx - X_FINAL - 150) / 500)} seed={50} /> : null}
      </g>
    </svg>
  );
};
