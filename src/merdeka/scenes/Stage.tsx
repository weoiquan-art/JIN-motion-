import React from "react";
import { clamp, easeInOut, easeOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { at, beatOf } from "../beat.ts";
import { Face } from "../face";
import { C, WIN, WIN_H } from "../style.ts";
import { B } from "../timeline.ts";

// The last shots before the cut (sixth version, beats 172–184), after he walks to the lectern
// (Drawn.tsx):
//   172  a hard cut to his hands, close: they come down on the reading board and land on beat 173
//   174  his face in profile at the lectern: 1957, the tengkolok, the glasses (face.tsx); the
//        name ring goes round his head (Merdeka.tsx, DRAWN_HEAD)
//   176  what he sees: two microphones close in front of him, the pages under his hands, and
//        beyond them the packed stands, the crowd moving with the beat
//   180  a hard cut to the stadium wide, drawn line for line over the archive's frame at 47.2 s
//        (JIN's example, the film "43.03": a drawn replica of the real wide, its lines starting to
//        shake, then the real film); the lines shake harder each beat; at 184 the real film
// The measurements of the archive frame are in NEXT.md (picture pixels, 1398×1080); here they are
// drawn in those pixels, the picture laid in the window as the archive is (WIN).

// ------------------------------------------------------------------ 172 his hands on the lectern
// The reading board seen from his side and a little above: it rises to the left (away from him),
// its near edge towards the camera; the speech on it; his hands come down from the right (his
// shoulders) and land flat on the pages' lower corners. The hands are drawn in the board's own
// plane (seen at the camera's angle: the backs, the fingers, the nails), their sides as a darker
// band below; the forearms in the black muskat with its gold braid rise from the wrists, the cuffs
// covering the wrists (JIN, fifth version: "第19秒的手出错关节不准确"; no wrist joint to get wrong).
const BOARD_A = (16 * Math.PI) / 180;
const CA = Math.cos(BOARD_A);
const SA = Math.sin(BOARD_A);
const NEAR0: [number, number] = [880, 1170]; // the low end of the board's near edge
const DEPTH: [number, number] = [-46, -250]; // across the board, away from the camera
/** a point on the board: u along it (up the slope, px), v across it (0 near edge, 1 far edge) */
const onBoard = (u: number, v: number): [number, number] => [NEAR0[0] - CA * u + DEPTH[0] * v, NEAR0[1] - SA * u + DEPTH[1] * v];
const quad = (pts: [number, number][]) => `M ${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ")} Z`;
const PLANE_W = 420; // the board's true width (px at ×1), for the foreshortening across it
const SIDE_T = 10; // the hand's side seen below its back (screen px)
// a right hand flat, seen from above: the wrist at (0, 0), the fingers along +x, the thumb at -y
const PALM = "M 0 -32 C 10 -40 24 -44 40 -44 C 60 -44 80 -42 92 -40 C 98 -26 101 -8 100 2 C 99 16 95 28 88 38 C 70 40 40 40 18 38 C 8 36 2 34 0 32 Z";
// knuckle x, y → tip x, y, width
const DIGITS: [number, number, number, number, number][] = [
  [92, -30, 156, -35, 19],
  [100, -10, 172, -12, 19],
  [98, 10, 165, 13, 18],
  [88, 29, 140, 34, 16],
  [24, -38, 76, -64, 23], // the thumb
];
const along = (d: [number, number, number, number, number], f: number): [number, number] => [lerp(d[0], d[2], f), lerp(d[1], d[3], f)];
const FlatHand: React.FC<{ x: number; y: number; k: number; left: boolean; skin: string; side: string; nail: string; rim?: string }> = ({ x, y, k, left, skin, side, nail, rim }) => {
  const m = (dy: number) => `matrix(${(-CA * k).toFixed(4)} ${(-SA * k).toFixed(4)} ${((DEPTH[0] / PLANE_W) * k * (left ? -1 : 1)).toFixed(4)} ${((DEPTH[1] / PLANE_W) * k * (left ? -1 : 1)).toFixed(4)} ${x.toFixed(1)} ${(y + dy).toFixed(1)})`;
  const shape = (fill: string) => (
    <>
      <path d={PALM} fill={fill} />
      {DIGITS.map((d, i) => (
        <path key={i} d={`M ${d[0]} ${d[1]} L ${d[2]} ${d[3]}`} stroke={fill} strokeWidth={d[4]} strokeLinecap="round" />
      ))}
    </>
  );
  return (
    <g>
      <g transform={m(SIDE_T)}>{shape(side)}</g>
      {rim ? <g transform={m(-3)}>{shape(rim)}</g> : null}
      <g transform={m(0)}>
        {shape(skin)}
        {/* the tendons on the back of the hand, the knuckles, the joints of the fingers, the nails */}
        {DIGITS.slice(0, 4).map((d, i) => (
          <path key={`t${i}`} d={`M ${8 + i * 2} ${-18 + i * 12} Q 50 ${-14 + i * 12} ${d[0] - 4} ${d[1]}`} stroke={side} strokeWidth={2} fill="none" opacity={0.25} />
        ))}
        {DIGITS.slice(0, 4).map((d, i) => (
          <ellipse key={`k${i}`} cx={d[0]} cy={d[1]} rx={7} ry={6} fill="#fff1dc" opacity={0.16} />
        ))}
        {DIGITS.map((d, i) =>
          [0.42, 0.72].map((f) => {
            const [cx, cy] = along(d, f);
            return <path key={`j${i}${f}`} d={`M ${cx} ${cy - d[4] * 0.32} L ${cx} ${cy + d[4] * 0.32}`} stroke={side} strokeWidth={1.8} opacity={0.4} />;
          }),
        )}
        {DIGITS.map((d, i) => {
          const [ax, ay] = along(d, 0.84);
          const [bx, by] = along(d, 0.97);
          return <path key={`n${i}`} d={`M ${ax} ${ay} L ${bx} ${by}`} stroke={nail} strokeWidth={d[4] * 0.55} strokeLinecap="round" opacity={0.85} />;
        })}
      </g>
    </g>
  );
};
// the forearm from the wrist up to the top right (screen space), the cuff's gold braid at the wrist
const ARM_DIR: [number, number] = [0.83, -0.56];
const Forearm: React.FC<{ x: number; y: number; sleeve: string; cuff: string; rim?: string }> = ({ x, y, sleeve, cuff, rim }) => {
  const nx = -ARM_DIR[1];
  const ny = ARM_DIR[0];
  const pt = (t: number, w: number): string => `${(x + ARM_DIR[0] * t + nx * w).toFixed(1)} ${(y + ARM_DIR[1] * t + ny * w).toFixed(1)}`;
  const band = (t0: number, t1: number, w0: number, w1: number) => `M ${pt(t0, -w0)} L ${pt(t1, -w1)} L ${pt(t1, w1)} L ${pt(t0, w0)} Z`;
  const ang = (Math.atan2(ARM_DIR[1], ARM_DIR[0]) * 180) / Math.PI;
  const ex = x - ARM_DIR[0] * 18;
  const ey = y - ARM_DIR[1] * 18;
  return (
    <g>
      <path d={band(-18, 900, 62, 80)} fill={sleeve} />
      <ellipse cx={ex} cy={ey} rx={16} ry={62} transform={`rotate(${ang} ${ex} ${ey})`} fill={cuff} />
      <path d={band(-18, 46, 62, 66)} fill={cuff} />
      {[6, 20, 34].map((t) => (
        <path key={t} d={`M ${pt(t, -62)} L ${pt(t, 62)}`} stroke="#5c4216" strokeWidth={2.5} opacity={0.55} />
      ))}
      {rim ? <path d={`M ${pt(-18, -62)} L ${pt(900, -80)}`} stroke={rim} strokeWidth={3} opacity={0.8} /> : null}
    </g>
  );
};
const HAND_K = 2.0;
const HANDS = [
  // the far hand (his right) first, behind and darker; then the near one (his left) with the rim light
  { u: 50, v: 0.76, left: false, skin: "#80553a", side: "#4a2f20", nail: "#b98e74", sleeve: "#05060a", cuff: "#8a6a2c", rim: undefined, delay: 1.2 },
  { u: 64, v: 0.26, left: true, skin: "#ab774f", side: "#5e3b27", nail: "#dcb397", sleeve: "#0b0d13", cuff: "#c99a3c", rim: "#f3c978", delay: 0 },
];
export const HandsShot: React.FC<{ s: number }> = ({ s }) => {
  const t0 = at(B.arrive) - 0.75;
  const tTouch = s - at(B.touch);
  const jolt = tTouch >= -0.75 ? 9 * Math.exp(-Math.max(0, tTouch) / 3) : 0;
  const push = 1 + 0.06 * inv(at(B.arrive), at(B.name), s);
  const glint = tTouch >= -0.75 ? Math.exp(-Math.max(0, tTouch) / 5) : 0;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <filter id="st-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <filter id="hs-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <radialGradient id="hs-key" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd98c" stopOpacity={0.5} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="hs-paper" x1="0" y1="0" x2="1" y2="0">
          <stop offset={0} stopColor="#f4ecda" />
          <stop offset={1} stopColor="#cfc6b2" />
        </linearGradient>
        <linearGradient id="st-low" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#04060a" stopOpacity={0} />
          <stop offset={0.4} stopColor="#04060a" stopOpacity={0.75} />
          <stop offset={1} stopColor="#04060a" stopOpacity={0.96} />
        </linearGradient>
        <linearGradient id="hs-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#2a1d15" />
          <stop offset={1} stopColor="#0d0907" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="#0a1224" />
      <Bokeh n={30} seed={21} y0={150} y1={900} a={0.4} />
      <ellipse cx={140} cy={420} rx={560} ry={620} fill="url(#hs-key)" />
      {/* close on the hands (they land about (640, 1040) at ×1), centred a little above the middle */}
      <g transform={`translate(0 ${jolt.toFixed(2)}) translate(530 960) scale(${(1.35 * push).toFixed(4)}) translate(-640 -1040)`}>
        {/* the lectern's body under the board, the board's near edge, its top with the speech on it */}
        <path d={quad([onBoard(1400, 0), onBoard(30, 0), [onBoard(30, 0)[0], 2100], [onBoard(1400, 0)[0], 2100]])} fill="url(#hs-wood)" />
        <path d={`M ${onBoard(30, 0)[0]} ${onBoard(30, 0)[1] + 40} L ${onBoard(30, 0)[0]} 2100`} stroke={C.gold} strokeWidth={3} opacity={0.35} />
        <path d={quad([onBoard(0, 1), onBoard(1400, 1), onBoard(1400, 0), onBoard(0, 0)])} fill="#8a7b66" />
        <path d={quad([onBoard(0, 0), onBoard(1400, 0), [onBoard(1400, 0)[0], onBoard(1400, 0)[1] + 42], [onBoard(0, 0)[0], onBoard(0, 0)[1] + 42]])} fill="#4b3a2b" />
        <path d={`M ${onBoard(0, 0).join(" ")} L ${onBoard(1400, 0).join(" ")}`} stroke={C.goldHi} strokeWidth={3} opacity={0.55} />
        {/* the speech: a few pages, held at their sides (the lines of writing run across the board) */}
        <path d={quad([onBoard(232, 0.2), onBoard(560, 0.2), onBoard(560, 0.8), onBoard(232, 0.8)])} fill="#b9b09c" transform="translate(-8 10)" />
        <path d={quad([onBoard(220, 0.18), onBoard(548, 0.18), onBoard(548, 0.78), onBoard(220, 0.78)])} fill="url(#hs-paper)" />
        {Array.from({ length: 11 }).map((_, i) => {
          const u = 262 + i * 25;
          const len = 0.36 + 0.12 * hash(i * 3.3);
          const [x0, y0] = onBoard(u, 0.26);
          const [x1, y1] = onBoard(u, 0.26 + len);
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#6e665a" strokeWidth={2.5} strokeLinecap="round" opacity={0.35} />;
        })}
        {glint > 0.01 ? <path d={`M ${onBoard(-10, 0).join(" ")} L ${onBoard(560, 0).join(" ")}`} stroke={C.goldHi} strokeWidth={8} strokeLinecap="round" opacity={0.9 * glint} filter="url(#hs-blur)" /> : null}
        {/* the hands: down from his shoulders (top right), parallel to the board, their shadows
            darkening on it as they come; they land on beat 173 (the far one a frame later) */}
        {HANDS.map((h, i) => {
          const u = clamp(inv(t0, at(B.touch) + h.delay, s));
          const p = u >= 1 ? 1 : 0.6 * (3 * u * u - 2 * u * u * u) + 0.4 * u;
          const [bx, by] = onBoard(h.u, h.v);
          const wx = bx + 300 * (1 - p);
          const wy = by - 380 * (1 - p);
          const [sx, sy] = onBoard(h.u + 150, h.v);
          return (
            <g key={i}>
              <ellipse cx={sx} cy={sy} rx={200} ry={44} transform={`rotate(16 ${sx} ${sy})`} fill="#000" opacity={0.35 * p * p} filter="url(#hs-blur)" />
              <FlatHand x={wx} y={wy} k={HAND_K} left={h.left} skin={h.skin} side={h.side} nail={h.nail} rim={h.rim} />
              <Forearm x={wx} y={wy} sleeve={h.sleeve} cuff={h.cuff} rim={h.rim} />
            </g>
          );
        })}
      </g>
      <rect x={0} y={1400} width={1080} height={520} fill="url(#st-low)" />
    </svg>
  );
};

// ------------------------------------------------------------------ 174 his face in profile
const PROFILE = { x: 400, y: 880, s: 0.92 };
/** His head in the profile shot, for the name ring (centre and radii, screen pixels). */
export const DRAWN_HEAD = { x: PROFILE.x + 175 * PROFILE.s, y: PROFILE.y - 10 * PROFILE.s, rx: 290 * PROFILE.s, ry: 330 * PROFILE.s };

const Bokeh: React.FC<{ n: number; seed: number; y0: number; y1: number; a: number }> = ({ n, seed, y0, y1, a }) => (
  <g filter="url(#st-blur)">
    {Array.from({ length: n }).map((_, i) => (
      <circle key={i} cx={hash(i * 3.7 + seed) * 1080} cy={lerp(y0, y1, hash(i * 5.1 + seed))} r={16 + hash(i * 1.9 + seed) * 40} fill={i % 5 === 0 ? C.goldHi : "#c9d6f0"} opacity={a * (0.3 + 0.7 * hash(i * 8.3 + seed))} />
    ))}
  </g>
);

export const ProfileShot: React.FC<{ s: number }> = ({ s }) => {
  const u = inv(at(B.name), at(B.pov), s);
  const z = 1 + 0.04 * u;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <filter id="st-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <radialGradient id="st-key" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd98c" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="st-low" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#04060a" stopOpacity={0} />
          <stop offset={0.4} stopColor="#04060a" stopOpacity={0.75} />
          <stop offset={1} stopColor="#04060a" stopOpacity={0.96} />
        </linearGradient>
        <linearGradient id="st-stand" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor={C.stand} stopOpacity={0} />
          <stop offset={0.12} stopColor={C.stand} stopOpacity={1} />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="#0b1427" />
      {/* the stands behind him, far out of focus; the light tower's glow on the left */}
      <rect x={0} y={980} width={1080} height={940} fill="url(#st-stand)" />
      <Bokeh n={34} seed={3} y0={980} y1={1500} a={0.5} />
      <Bokeh n={16} seed={9} y0={200} y1={900} a={0.25} />
      <ellipse cx={120} cy={520} rx={520} ry={600} fill="url(#st-key)" />
      <g transform={`translate(${DRAWN_HEAD.x} ${DRAWN_HEAD.y}) scale(${z}) translate(${-DRAWN_HEAD.x} ${-DRAWN_HEAD.y})`}>
        <Face id="st-prof" age="elder" view="side" wear="muskat" hat="tengkolok" glasses expr="set" amount={0.6} gaze={-1} tilt={3} rim={1} x={PROFILE.x} y={PROFILE.y} s={PROFILE.s} />
      </g>
      <rect x={0} y={1240} width={1080} height={680} fill="url(#st-low)" />
    </svg>
  );
};

// ------------------------------------------------------------------ 176 what he sees
// the crowd in the stands: rows of heads, small and close-packed far away, bigger near
const POV_ROWS = Array.from({ length: 22 }, (_, r) => {
  const v = r / 21;
  return { y: lerp(560, 1130, v * v * 0.6 + v * 0.4), size: lerp(4, 13, v), gap: lerp(11, 30, v), seed: r * 13.7 };
});
const Mic: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x={-70} y={-150} width={140} height={300} rx={68} fill="#0b0f1a" />
    <rect x={-56} y={-130} width={112} height={180} rx={56} fill="#1a2030" />
    {Array.from({ length: 9 }).map((_, i) => (
      <line key={i} x1={-50} y1={-110 + i * 18} x2={50} y2={-110 + i * 18} stroke="#2c3448" strokeWidth={5} />
    ))}
    <path d="M -64 -110 C -66 -140 -40 -150 0 -150" stroke={C.goldHi} strokeWidth={5} fill="none" opacity={0.7} />
    <rect x={-14} y={150} width={28} height={700} fill="#070a12" />
  </g>
);
export const PovShot: React.FC<{ s: number }> = ({ s }) => {
  const lb = beatOf(s) - B.pov;
  const push = easeInOut(inv(0, 4, lb));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="pv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#0b1427" />
          <stop offset={1} stopColor="#22345c" />
        </linearGradient>
        <filter id="pv-near" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <radialGradient id="pv-tower" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3cf" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="pv-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#d9d0bb" />
          <stop offset={1} stopColor="#f3ecdc" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#pv-sky)" />
      <g transform={`translate(540 900) scale(${1 + 0.05 * push}) translate(-540 -900)`}>
        {/* the light tower on the left, the roof of the stand on the right */}
        <rect x={150} y={150} width={16} height={430} fill="#2a3756" />
        <circle cx={158} cy={150} r={170} fill="url(#pv-tower)" opacity={0.7} />
        <path d="M 640 470 Q 700 420 760 470 Q 830 410 900 470 Q 980 400 1080 470 L 1080 560 L 640 560 Z" fill="#111a2e" />
        <path d="M 640 470 Q 700 420 760 470 Q 830 410 900 470 Q 980 400 1080 470" stroke={C.gold} strokeWidth={2.5} fill="none" opacity={0.5} />
        {/* the stands, packed, the people moving with each beat (a wave from the front row back) */}
        <rect x={0} y={540} width={1080} height={640} fill={C.stand} />
        {POV_ROWS.map((row, r) => {
          const ph = lb - (21 - r) * 0.012;
          const k = ph - Math.floor(ph);
          const bob = ph >= 0 ? -row.size * 1.1 * Math.exp(-k * 5) : 0;
          const n = Math.ceil(1200 / row.gap);
          return (
            <g key={r} transform={`translate(0 ${bob.toFixed(2)})`}>
              {Array.from({ length: n }).map((_, i) => {
                const h = hash(row.seed + i * 1.37);
                const x = -60 + i * row.gap + (r % 2) * row.gap * 0.5 + h * row.gap * 0.3;
                const tone = hash(row.seed * 3 + i * 0.71);
                return <circle key={i} cx={x} cy={row.y + h * row.size * 0.4} r={row.size * (0.8 + 0.3 * h)} fill={tone > 0.93 ? "#d8cfb4" : tone > 0.6 ? "#1d2b4b" : "#15213d"} />;
              })}
            </g>
          );
        })}
        <rect x={0} y={1150} width={1080} height={40} fill="#0a1222" />
        <rect x={0} y={1150} width={1080} height={3} fill={C.gold} opacity={0.4} />
      </g>
      {/* the two microphones, close, out of focus */}
      <g filter="url(#pv-near)">
        <Mic x={330} y={1060} r={-10} />
        <Mic x={600} y={1110} r={6} />
      </g>
      {/* the slanted reading board and the speech on it */}
      <path d="M -40 1920 L 120 1380 L 960 1380 L 1120 1920 Z" fill="#8f8775" />
      <path d="M 120 1380 L 960 1380" stroke={C.goldHi} strokeWidth={4} opacity={0.6} />
      <path d="M 200 1920 L 290 1440 L 800 1440 L 890 1920 Z" fill="url(#pv-paper)" />
      {Array.from({ length: 13 }).map((_, i) => {
        const y = 1490 + i * 34;
        const w = lerp(0.82, 0.94, i / 12);
        const x0 = lerp(300, 260, i / 12);
        const x1 = lerp(780, 830, i / 12) * w + x0 * (1 - w);
        return <line key={i} x1={x0 + 20} y1={y} x2={x1 - 10 - 40 * hash(i * 2.2)} y2={y} stroke="#6f6758" strokeWidth={5} strokeLinecap="round" opacity={0.55} />;
      })}
    </svg>
  );
};

// ------------------------------------------------------------------ 180 the drawn wide
// Shades of the black-and-white film; ink outlines; everything in the archive's picture pixels.
const INK = "#1d1e1d";
const SOLDIERS = (() => {
  const out: { x: number; y: number; h: number }[] = [];
  // block A: x 0–230, y 740–810
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) out.push({ x: 6 + i * 19 + (r % 2) * 8, y: 760 + r * 18, h: 34 });
  // block B: receding to the right, top edge (0,740)→(500,800), bottom (120,820)→(500,870)
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 18; i++) {
      const x = 130 + i * 21;
      const top = lerp(752, 800, x / 500);
      out.push({ x, y: top + 14 + r * lerp(14, 18, x / 500), h: lerp(36, 32, x / 500) });
    }
  return out;
})();
// the press in white shirts, a few dark jackets
const PRESS = Array.from({ length: 25 }, (_, i) => ({ x: 735 + hash(i * 2.1) * 310, y: 840 + hash(i * 3.3) * 70, light: hash(i * 7.7) > 0.2 }));
const STAND_DOTS = Array.from({ length: 900 }, (_, i) => ({ x: hash(i * 1.3) * 1398, y: 455 + hash(i * 2.9) * 190, r: 2 + hash(i * 4.1) * 3 }));
// the guests round the dais, between the stands and its front edge (under the white umbrellas)
const GUESTS = Array.from({ length: 260 }, (_, i) => {
  const x = 690 + hash(i * 3.9) * 760;
  const top = lerp(664, 702, (x - 690) / 708);
  const bottom = lerp(724, 790, (x - 690) / 570);
  return { x, y: lerp(top, bottom, hash(i * 6.1)), r: 2.5 + 2.5 * hash(i * 2.3), light: hash(i * 8.9) > 0.45 };
});
// taller trees behind the stand roof
const CROWNS = [
  [560, 272, 30],
  [655, 266, 34],
  [735, 274, 28],
  [822, 264, 36],
  [905, 276, 28],
];

const Replica: React.FC = () => {
  const roofX = (i: number) => {
    // vaults from x 680 to past the right edge, 75 px wide at the left growing to 110
    let x = 680;
    for (let k = 0; k < i; k++) x += lerp(75, 110, k / 9);
    return x;
  };
  return (
    <g>
      {/* sky */}
      <rect x={-60} y={-60} width={1518} height={1200} fill="#bdbdb7" />
      <rect x={-60} y={-60} width={1518} height={360} fill="#cfcfc9" />
      {/* the trees, left to x 1100 */}
      <path d={`M -60 450 L -60 ${280} L 0 280 ${Array.from({ length: 23 })
        .map((_, i) => `Q ${i * 50 + 25} ${250 + 30 * hash(i * 1.9)} ${(i + 1) * 50} ${270 + 30 * hash(i * 2.7)}`)
        .join(" ")} L 1150 450 Z`} fill="#4a4c48" stroke={INK} strokeWidth={2} />
      {CROWNS.map(([x, y, r]) => (
        <ellipse key={x} cx={x} cy={y} rx={r * 1.3} ry={r} fill="#4a4c48" stroke={INK} strokeWidth={2} />
      ))}
      {/* the light tower */}
      <path d="M 318 450 L 322 275 L 348 275 L 352 450 Z" fill="#ecece6" stroke={INK} strokeWidth={2} />
      <rect x={316} y={262} width={38} height={14} fill="#dcdcd6" stroke={INK} strokeWidth={2} />
      {/* the thin flagpoles on the left */}
      {[100, 270, 430, 598, 740].map((x) => (
        <line key={x} x1={x} y1={370} x2={x} y2={452} stroke="#efefe9" strokeWidth={3} />
      ))}
      {/* the stand on the right under its row of shallow vaults, the shadow under it, the pillars */}
      <rect x={950} y={388} width={510} height={175} fill="#3a3b39" />
      {[960, 1050, 1130, 1220, 1320].map((x) => (
        <rect key={x} x={x - 6} y={398} width={12} height={84} fill="#9c9d99" />
      ))}
      <path
        d={`M 680 392 ${Array.from({ length: 10 })
          .map((_, i) => `Q ${(roofX(i) + roofX(i + 1)) / 2} ${340} ${roofX(i + 1)} 392`)
          .join(" ")} L 1500 410 L 680 410 Z`}
        fill="#8f908c"
        stroke={INK}
        strokeWidth={2}
      />
      {/* flagpoles on the roof, two shorter ones with flags */}
      {[688, 765, 845, 935, 1028].map((x, i) => (
        <line key={x} x1={x} y1={240 + 8 * (i % 3)} x2={x} y2={366} stroke="#ecece6" strokeWidth={3} />
      ))}
      {[1132, 1235].map((x) => (
        <g key={x}>
          <line x1={x} y1={275} x2={x} y2={366} stroke="#ecece6" strokeWidth={3} />
          <path d={`M ${x} 278 L ${x + 40} 288 L ${x + 36} 318 L ${x} 312 Z`} fill="#6b6c69" stroke={INK} strokeWidth={1.5} />
        </g>
      ))}
      {/* the crowd in the stands: bright and mottled on the left and in the middle, dark under the roof */}
      {/* the crowd in the stands: bright in the sun, dark in the roof's shade (right, above the rail) */}
      <rect x={-60} y={450} width={1520} height={260} fill="#cacac2" />
      <rect x={860} y={450} width={600} height={106} fill="#4a4b48" />
      {STAND_DOTS.map((d, i) => {
        const shade = d.x >= 860 && d.y < 556;
        return <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={shade ? (i % 4 ? "#2e2f2d" : "#a9aaa5") : i % 3 ? "#6e6f6b" : "#f2f2ec"} />;
      })}
      <path d="M -60 552 L 1458 567" stroke="#ececE6" strokeWidth={4} />
      {/* the field: its far edge, grey down to the bottom */}
      <path d="M -60 649 L 700 660 L 1458 703 L 1458 1140 L -60 1140 Z" fill="#91928d" stroke={INK} strokeWidth={2} />
      <path d="M -60 900 L 1458 900 L 1458 1140 L -60 1140 Z" fill="#a3a49f" opacity={0.6} />
      {/* the centre flagpole and its white base */}
      <line x1={705} y1={440} x2={705} y2={780} stroke="#f2f2ec" strokeWidth={5} />
      <rect x={690} y={770} width={30} height={14} fill="#f2f2ec" stroke={INK} strokeWidth={1.5} />
      {/* the dais on the right: the guests round it, white umbrellas, its dark front edge */}
      <path d="M 690 662 L 1458 704 L 1458 804 L 690 725 Z" fill="#b4b4ad" />
      {GUESTS.map((g, i) => (
        <circle key={i} cx={g.x} cy={g.y} r={g.r} fill={g.light ? "#eeeee8" : "#4a4b48"} />
      ))}
      <path d="M 690 725 L 1260 780 L 1260 800 L 690 742 Z" fill="#2c2d2b" />
      <path d="M 690 725 L 1260 780" stroke="#e6e6e0" strokeWidth={3} />
      {[880, 980, 1080, 1180].map((x, i) => (
        <path key={x} d={`M ${x - 52} ${712 + i * 4} Q ${x} ${660 + i * 4} ${x + 52} ${712 + i * 4} Z`} fill="#f2f2ec" stroke={INK} strokeWidth={2} />
      ))}
      {/* a few people in the middle of the field, a pale strip */}
      <rect x={330} y={700} width={200} height={15} fill="#d9d9d2" />
      {[360, 395, 430, 470].map((x) => (
        <rect key={x} x={x} y={682} width={9} height={26} fill="#2a2b29" />
      ))}
      {/* the soldiers in white with dark caps, lower left; an officer */}
      {SOLDIERS.map((p, i) => (
        <g key={i}>
          <rect x={p.x} y={p.y} width={11} height={p.h} fill="#ededE7" stroke={INK} strokeWidth={1} />
          <rect x={p.x - 1} y={p.y - 6} width={13} height={7} fill="#262725" />
        </g>
      ))}
      <rect x={496} y={792} width={13} height={66} fill="#2c2d2b" />
      {/* the press in front of the dais; the pale uniforms on the far right */}
      {PRESS.map((p, i) => (
        <g key={i}>
          <rect x={p.x} y={p.y} width={12} height={46} fill={p.light ? "#e9e9e3" : "#2a2b29"} stroke={INK} strokeWidth={1} />
          <circle cx={p.x + 6} cy={p.y - 6} r={6} fill="#3a3b39" />
        </g>
      ))}
      <rect x={1240} y={790} width={220} height={60} fill="#d6d6cf" />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={1246 + i * 13} y1={792} x2={1246 + i * 13} y2={848} stroke="#7d7e7a" strokeWidth={2} />
      ))}
    </g>
  );
};

export const ReplicaShot: React.FC<{ s: number }> = ({ s }) => {
  const lb = beatOf(s) - B.replica;
  // the lines boil: a new pattern every 2 frames, harder each beat
  const scale = [1.6, 3.4, 6.5, 11][Math.min(3, Math.max(0, Math.floor(lb)))];
  const seed = Math.floor(s / 2);
  const border = whip(s - at(B.replica), 0, 14);
  const k = WIN.k;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <filter id="rp-boil" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves={2} seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={scale} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="rp-edges" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#050811" stopOpacity={0.55} />
          <stop offset={0.18} stopColor="#050811" stopOpacity={0} />
          <stop offset={0.8} stopColor="#050811" stopOpacity={0} />
          <stop offset={1} stopColor="#050811" stopOpacity={0.6} />
        </linearGradient>
        <clipPath id="rp-win">
          <rect x={0} y={0} width={1398} height={1080} />
        </clipPath>
      </defs>
      <rect width={1080} height={1920} fill={C.bgEdge} />
      <g transform={`translate(0 ${WIN.y}) scale(${k})`} clipPath="url(#rp-win)">
        <g filter="url(#rp-boil)">
          <Replica />
        </g>
      </g>
      {/* the old film's darker top and bottom, as the archive window has */}
      <rect x={0} y={WIN.y} width={1080} height={WIN_H} fill="url(#rp-edges)" />
      <rect x={1} y={WIN.y} width={1078} height={WIN_H} fill="none" stroke={C.cream} strokeOpacity={0.25 + 0.3 * (1 - border)} strokeWidth={2} pathLength={1000} strokeDasharray={`${1000 * border} 1000`} />
      {/* a little grain in the picture, stronger as the lines shake */}
      <rect x={0} y={WIN.y} width={1080} height={WIN_H} fill="#fff" opacity={0.03 * clamp(lb / 4) * (0.5 + 0.5 * Math.sin(s * 2.7))} />
      <rect x={0} y={WIN.y} width={1080} height={WIN_H} fill="#000" opacity={0.08 * easeOut(clamp(lb / 4))} />
    </svg>
  );
};
