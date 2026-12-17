import React from "react";
import { clamp, easeInOut, hash, lerp } from "../../postcode/anim.ts";

// Shared pieces for the fifth version's scenes: the shot clock, a camera, gradients, and the
// silhouettes the scenes are built from (palms, egrets, a steamer, a car, a train, a crowd, rain).
// Everything is a pure function of the beat (or the frame); random looks come from `hash`.

/** Where a shot is: b the film beat, s the frame, lb beats since the shot began, u 0–1 through it. */
export type ShotT = { b: number; s: number; lb: number; u: number; len: number };
export type Shot = (t: ShotT) => React.ReactNode;

/** A camera: the stage point at the centre of the frame, and the zoom. */
export type Cam = [number, number, number];
export const camAt = (u: number, a: Cam, z: Cam, ease: (x: number) => number = easeInOut): Cam => {
  const e = ease(clamp(u));
  return [lerp(a[0], z[0], e), lerp(a[1], z[1], e), lerp(a[2], z[2], e)];
};
export const View: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <g transform={`translate(540 960) scale(${cam[2].toFixed(4)}) translate(${(-cam[0]).toFixed(2)} ${(-cam[1]).toFixed(2)})`}>{children}</g>
);

type Stop = [number, string, number?];
export const Lin: React.FC<{ id: string; stops: Stop[]; x1?: number; y1?: number; x2?: number; y2?: number }> = ({ id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1 }) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([o, c, a = 1], i) => (
      <stop key={i} offset={o} stopColor={c} stopOpacity={a} />
    ))}
  </linearGradient>
);
/** A soft glow: radial gradient from `color` to transparent. */
export const Rad: React.FC<{ id: string; color: string; a?: number; mid?: number }> = ({ id, color, a = 1, mid = 0.4 }) => (
  <radialGradient id={id} cx="50%" cy="50%" r="50%">
    <stop offset={0} stopColor={color} stopOpacity={a} />
    <stop offset={mid} stopColor={color} stopOpacity={a * 0.45} />
    <stop offset={1} stopColor={color} stopOpacity={0} />
  </radialGradient>
);
export const Glow: React.FC<{ id: string; x: number; y: number; rx: number; ry?: number; opacity?: number }> = ({ id, x, y, rx, ry, opacity = 1 }) => <ellipse cx={x} cy={y} rx={rx} ry={ry ?? rx} fill={`url(#${id})`} opacity={opacity} />;

// ------------------------------------------------------------------ nature
/** A coconut palm: trunk from (x, y) up `h`, crown leaning `lean`; fronds sway with `sway` (0–1 cycle). */
export const Palm: React.FC<{ x: number; y: number; h: number; lean?: number; seed?: number; fill: string; sway?: number; hi?: string; hiA?: number }> = ({ x, y, h, lean = 0, seed = 1, fill, sway = 0, hi, hiA = 0.35 }) => {
  const tx = x + lean;
  const ty = y - h;
  const fr = [-168, -140, -112, -84, -56, -24, 6, 30, 52].map((a, i) => {
    const r = h * (0.34 + 0.1 * hash(seed * 7 + i));
    const sw = 7 * Math.sin(2 * Math.PI * sway + i * 0.7) * (0.5 + 0.5 * hash(seed + i));
    const A = ((a + sw) * Math.PI) / 180;
    const ex = tx + Math.cos(A) * r;
    const ey = ty + Math.sin(A) * r * 0.55 + r * 0.42;
    return `M ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${(tx + Math.cos(A) * r * 0.55).toFixed(1)} ${(ty + Math.sin(A) * r * 0.5 - r * 0.16).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  });
  const w = Math.max(5, h * 0.028);
  return (
    <g>
      <path d={`M ${x - w} ${y} Q ${x + lean * 0.15} ${y - h * 0.55} ${tx - w * 0.45} ${ty} L ${tx + w * 0.45} ${ty} Q ${x + lean * 0.15 + w * 1.5} ${y - h * 0.55} ${x + w} ${y} Z`} fill={fill} />
      {fr.map((d, i) => (
        <path key={i} d={d} stroke={fill} strokeWidth={Math.max(3, h * 0.026)} fill="none" strokeLinecap="round" />
      ))}
      {hi ? (
        <>
          <path d={fr[1]} stroke={hi} strokeWidth={1.6} fill="none" opacity={hiA} />
          <path d={fr[5]} stroke={hi} strokeWidth={1.6} fill="none" opacity={hiA * 0.8} />
        </>
      ) : null}
      <circle cx={tx} cy={ty + 6} r={w * 1.6} fill={fill} />
    </g>
  );
};

/** An egret in flight (white), wings beating with `flap` (cycles), facing +x when dir is 1. */
export const Egret: React.FC<{ x: number; y: number; s: number; flap: number; dir?: number; color?: string; opacity?: number }> = ({ x, y, s, flap, dir = 1, color = "#f4efe2", opacity = 1 }) => {
  const w = Math.sin(2 * Math.PI * flap);
  const tip = -26 * w;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * dir).toFixed(3)} ${s.toFixed(3)})`} opacity={opacity}>
      <path d={`M -16 0 C -6 -3 8 -3 16 -1 L 24 -5 L 26 -4 L 18 1 C 8 4 -6 4 -16 0 Z`} fill={color} />
      <path d={`M -2 -1 C -8 ${tip * 0.5 - 6} -18 ${tip - 4} -26 ${tip} C -16 ${tip * 0.6} -6 ${-2 + w * 2} 6 0 Z`} fill={color} opacity={0.95} />
      <path d={`M -16 0 L -30 2`} stroke={color} strokeWidth={1.6} />
    </g>
  );
};

/** Rain: streaks falling in a box, slanting `slant` px per px fallen. */
export const Rain: React.FC<{ s: number; x: number; y: number; w: number; h: number; n?: number; color?: string; a?: number; speed?: number; slant?: number; len?: number; seed?: number }> = ({ s, x, y, w, h, n = 120, color = "#b9c6dd", a = 0.4, speed = 46, slant = -0.18, len = 46, seed = 1 }) => (
  <g opacity={a}>
    {Array.from({ length: n }).map((_, i) => {
      const r = hash(i * 3.7 + seed);
      const fy = (((hash(i * 1.3 + seed) * h + s * speed * (0.8 + 0.4 * r)) % h) + h) % h;
      const fx = x + ((hash(i * 5.1 + seed) * w + fy * slant) % w + w) % w;
      return <line key={i} x1={fx} y1={y + fy} x2={fx + len * slant * -1 * -1} y2={y + fy + len * (0.7 + 0.6 * r)} stroke={color} strokeWidth={1.2 + r} strokeLinecap="round" />;
    })}
  </g>
);

// ------------------------------------------------------------------ things
/**
 * A two-funnel steamer in profile, bow to the left, waterline at (x, y), length 1000·s.
 * `lit` lights the portholes; `smoke` the beat for the smoke's drift.
 */
export const Steamer: React.FC<{ x: number; y: number; s: number; fill: string; deck?: string; lit?: number; smoke?: number; smokeC?: string; dir?: number }> = ({ x, y, s, fill, deck, lit = 0.5, smoke = 0, smokeC = "#6b6f7a", dir = 1 }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * dir).toFixed(4)} ${s.toFixed(4)})`}>
    {/* smoke, drifting back from the funnels */}
    {[0, 1].flatMap((f) =>
      Array.from({ length: 7 }).map((_, i) => {
        const age = (i + ((smoke * 0.5) % 1)) / 7;
        return <circle key={`${f}${i}`} cx={(f ? 560 : 380) + age * 420} cy={-300 - age * 120 - 10 * Math.sin(i + smoke)} r={26 + age * 70} fill={smokeC} opacity={0.32 * (1 - age)} />;
      }),
    )}
    {/* masts and rigging */}
    <line x1={150} y1={-130} x2={160} y2={-420} stroke={fill} strokeWidth={8} />
    <line x1={830} y1={-130} x2={838} y2={-400} stroke={fill} strokeWidth={8} />
    <path d="M 160 -410 L -40 -40 M 160 -410 L 380 -200 M 838 -392 L 1000 -60 M 838 -392 L 620 -200 M 160 -410 L 838 -392" stroke={fill} strokeWidth={2} fill="none" />
    {/* funnels */}
    {[380, 560].map((fx) => (
      <g key={fx}>
        <path d={`M ${fx - 34} -150 L ${fx - 28} -300 L ${fx + 40} -300 L ${fx + 46} -150 Z`} fill={fill} />
        <rect x={fx - 29} y={-300} width={70} height={18} fill={deck ?? fill} opacity={deck ? 0.9 : 1} />
      </g>
    ))}
    {/* superstructure */}
    <path d="M 240 -60 L 250 -150 L 760 -150 L 770 -60 Z" fill={fill} />
    <path d="M 300 -150 L 306 -196 L 640 -196 L 646 -150 Z" fill={fill} />
    {/* hull: raked bow on the left, counter stern on the right */}
    <path d="M -40 -70 C -20 -40 0 -6 30 8 L 960 8 C 990 -10 1010 -40 1016 -70 Z" fill={fill} />
    {deck ? <path d="M -40 -70 L 1016 -70" stroke={deck} strokeWidth={3} opacity={0.7} /> : null}
    {/* portholes */}
    {Array.from({ length: 22 }).map((_, i) => (
      <circle key={i} cx={70 + i * 40} cy={-32} r={5} fill="#ffd98c" opacity={lit * (0.5 + 0.5 * hash(i * 2.3))} />
    ))}
    {Array.from({ length: 12 }).map((_, i) => (
      <rect key={`w${i}`} x={268 + i * 40} y={-120} width={16} height={12} fill="#ffd98c" opacity={lit * 0.7 * hash(i * 4.1 + 1)} />
    ))}
  </g>
);

/** A 1940s–50s saloon car in profile, front to the left, wheels on (x, y), length 420·s. */
export const Car: React.FC<{ x: number; y: number; s: number; fill: string; beam?: number; glass?: string; dir?: number; wheel?: number; tail?: number }> = ({ x, y, s, fill, beam = 0, glass = "#1b2436", dir = 1, wheel = 0, tail = 0 }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * dir).toFixed(4)} ${s.toFixed(4)})`}>
    {beam > 0 ? <path d="M 8 -70 L -900 -190 L -900 70 Z" fill="url(#kit-beam)" opacity={beam} /> : null}
    <path d="M 0 -40 C 0 -70 20 -84 70 -88 L 120 -92 C 150 -140 190 -150 260 -150 C 320 -150 350 -130 372 -96 L 410 -90 C 425 -86 432 -66 430 -40 L 420 -24 L 0 -24 Z" fill={fill} />
    <path d="M 138 -96 C 160 -134 190 -140 238 -140 L 238 -96 Z" fill={glass} />
    <path d="M 250 -140 C 300 -140 330 -128 352 -96 L 250 -96 Z" fill={glass} />
    {[90, 340].map((wx) => (
      <g key={wx} transform={`translate(${wx} -22) rotate(${wheel})`}>
        <circle r={36} fill={fill} />
        <circle r={14} fill={glass} opacity={0.6} />
        <line x1={-14} y1={0} x2={14} y2={0} stroke={fill} strokeWidth={3} />
      </g>
    ))}
    {beam > 0 ? <circle cx={10} cy={-62} r={9} fill="#fff6d8" opacity={Math.min(1, beam * 1.5)} /> : null}
    {tail > 0 ? <circle cx={428} cy={-58} r={6} fill="#ff5a3a" opacity={tail} /> : null}
  </g>
);

/** A steam engine and its coaches in profile, front to the left, rails at (x, y), scale s. */
export const Train: React.FC<{ x: number; y: number; s: number; fill: string; lit?: number; steam?: number; steamC?: string; coaches?: number }> = ({ x, y, s, fill, lit = 0.6, steam = 0, steamC = "#d9dde6", coaches = 3 }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})`}>
    {Array.from({ length: 9 }).map((_, i) => {
      const age = (i + ((steam * 0.7) % 1)) / 9;
      return <circle key={i} cx={70 + age * 380} cy={-300 - age * 160} r={30 + age * 110} fill={steamC} opacity={0.5 * (1 - age)} />;
    })}
    <path d="M 0 -60 L 10 -150 L 300 -150 L 300 -260 L 420 -260 L 420 -60 Z" fill={fill} />
    <rect x={20} y={-180} width={290} height={80} rx={40} fill={fill} />
    <path d="M 60 -180 L 52 -260 L 100 -260 L 92 -180 Z" fill={fill} />
    <rect x={330} y={-240} width={60} height={50} fill="#ffd98c" opacity={lit * 0.6} />
    {[70, 160, 250].map((wx) => (
      <circle key={wx} cx={wx} cy={-40} r={42} fill={fill} />
    ))}
    {Array.from({ length: coaches }).map((_, c) => (
      <g key={c} transform={`translate(${440 + c * 520} 0)`}>
        <rect x={0} y={-250} width={500} height={200} rx={14} fill={fill} />
        {Array.from({ length: 7 }).map((_, i) => (
          <rect key={i} x={30 + i * 66} y={-220} width={44} height={60} fill="#ffd98c" opacity={lit * (0.35 + 0.4 * hash(c * 9 + i))} />
        ))}
        {[80, 420].map((wx) => (
          <circle key={wx} cx={wx} cy={-40} r={26} fill={fill} />
        ))}
      </g>
    ))}
  </g>
);

/**
 * A crowd: rows of heads and shoulders from y0 down, `raise` (0–1) lifts arms (each person on
 * their own beat), `rows` rows, spacing grows towards the front.
 */
export const Crowd: React.FC<{ x0?: number; x1?: number; y0: number; rows: number; s0: number; s1: number; seed?: number; raise?: number; fill: string; far?: string; wave?: number; hats?: number }> = ({ x0 = -60, x1 = 1140, y0, rows, s0, s1, seed = 1, raise = 0, fill, far, wave = 0, hats = 0.4 }) => (
  <g>
    {Array.from({ length: rows }).map((_, r) => {
      const t = rows === 1 ? 1 : r / (rows - 1);
      const sc = lerp(s0, s1, t * t);
      const y = y0 + lerp(0, 1, t) * (rows * sc * 26) * 0.9;
      const n = Math.ceil((x1 - x0) / (sc * 34)) + 1;
      const col = far ? (t < 0.5 ? far : fill) : fill;
      return (
        <g key={r}>
          {Array.from({ length: n }).map((_, i) => {
            const h = hash(seed + r * 31.7 + i * 1.91);
            const px = x0 + i * sc * 34 + (r % 2) * sc * 17 + (h - 0.5) * sc * 12;
            const py = y + (hash(seed + i * 5.3 + r) - 0.5) * sc * 6;
            const up = raise > 0 && h > 0.35 ? clamp(raise * 1.6 - h * 0.6) : 0;
            const sway = Math.sin(wave * 6.28 + i * 0.9 + r) * 6 * up;
            return (
              <g key={i}>
                {up > 0 ? <line x1={px + sc * 8} y1={py + sc * 6} x2={px + sc * 10 + sway} y2={py - sc * 30 * up} stroke={col} strokeWidth={sc * 6} strokeLinecap="round" /> : null}
                <ellipse cx={px} cy={py + sc * 22} rx={sc * 16} ry={sc * 16} fill={col} />
                <circle cx={px} cy={py} r={sc * 8.5} fill={col} />
                {hash(seed * 3 + i * 7.1 + r) < hats ? <rect x={px - sc * 8.5} y={py - sc * 13} width={sc * 17} height={sc * 7} fill={col} /> : null}
              </g>
            );
          })}
        </g>
      );
    })}
  </g>
);

/** Shared defs the kit's pieces use (the car's headlight beam). */
export const KitDefs: React.FC = () => (
  <defs>
    <linearGradient id="kit-beam" x1="1" y1="0" x2="0" y2="0">
      <stop offset={0} stopColor="#fff3cf" stopOpacity={0.75} />
      <stop offset={0.5} stopColor="#ffe6a8" stopOpacity={0.22} />
      <stop offset={1} stopColor="#ffe6a8" stopOpacity={0} />
    </linearGradient>
    {/* the bottom of a close-up going dark, so a body has no edge and the card reads */}
    <linearGradient id="kit-low" x1="0" y1="0" x2="0" y2="1">
      <stop offset={0} stopColor="#04060a" stopOpacity={0} />
      <stop offset={0.35} stopColor="#04060a" stopOpacity={0.72} />
      <stop offset={1} stopColor="#04060a" stopOpacity={0.96} />
    </linearGradient>
    {/* light from above on a hand or a sleeve: lit top, shadowed underside */}
    <linearGradient id="kit-shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset={0} stopColor="#fff4dc" stopOpacity={0.32} />
      <stop offset={0.45} stopColor="#fff4dc" stopOpacity={0} />
      <stop offset={0.6} stopColor="#000" stopOpacity={0} />
      <stop offset={1} stopColor="#000" stopOpacity={0.45} />
    </linearGradient>
  </defs>
);

/** The bottom of the frame going dark from y0 (screen space; put it after the View). */
export const LowFade: React.FC<{ y0?: number }> = ({ y0 = 1080 }) => <rect x={0} y={y0} width={1080} height={1920 - y0} fill="url(#kit-low)" />;

// ------------------------------------------------------------------ a hand
/** A hand seen from the side, palm down, fingers along +x, the wrist at (0, 0): the forearm runs
 *  back along -x into a sleeve with a cuff band. `pinch` 0–1 brings the thumb up to the fingertips
 *  (holding something small: put it at PINCH_AT). Needs KitDefs for its shading. */
export const PINCH_AT: [number, number] = [150, 14];
export const Hand: React.FC<{ skin: string; sleeve: string; cuff?: string; rim?: string; pinch?: number }> = ({ skin, sleeve, cuff, rim, pinch = 0 }) => {
  const hand = "M -4 -20 C 20 -26 52 -27 78 -22 C 100 -18 126 -14 146 -8 C 157 -5 159 4 150 7 C 130 11 104 11 84 11 C 60 13 36 18 14 21 C 6 22 0 22 -4 20 Z";
  const tip: [number, number] = [lerp(84, 142, pinch), lerp(30, 14, pinch)];
  const thumb = `M 16 10 C 38 24 ${tip[0] - 22} ${tip[1] + 12} ${tip[0]} ${tip[1] + 2} C ${tip[0] + 7} ${tip[1] - 3} ${tip[0] + 2} ${tip[1] - 10} ${tip[0] - 8} ${tip[1] - 8} C ${tip[0] - 30} ${tip[1] - 4} 44 12 26 4 Z`;
  const sleeveD = "M -66 -27 L -720 -46 L -720 46 L -66 27 Z";
  return (
    <g>
      {rim ? (
        <g transform="translate(0 -4)">
          <path d={sleeveD} fill={rim} />
          <path d={hand} fill={rim} />
        </g>
      ) : null}
      <path d="M 2 -21 L -80 -23 L -80 23 L 2 21 Z" fill={skin} />
      <path d={sleeveD} fill={sleeve} />
      <path d={sleeveD} fill="url(#kit-shade)" />
      {cuff ? <path d="M -66 -28 L -104 -30 L -104 30 L -66 28 Z" fill={cuff} /> : null}
      <path d={hand} fill={skin} />
      <path d={hand} fill="url(#kit-shade)" />
      {/* the fingers' partings and the knuckles */}
      <path d="M 86 -5 L 150 -1 M 88 4 L 146 6" stroke="#000" strokeOpacity={0.22} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <path d="M 66 -24 Q 76 -28 86 -22 M 88 -20 Q 98 -24 106 -18" stroke="#fff4dc" strokeOpacity={0.3} strokeWidth={2} fill="none" />
      <path d={thumb} fill={skin} />
      <path d={thumb} fill="url(#kit-shade)" />
    </g>
  );
};

/** Floating motes in a light beam (deterministic). */
export const Motes: React.FC<{ s: number; x: number; y: number; w: number; h: number; n?: number; color?: string; a?: number; seed?: number }> = ({ s, x, y, w, h, n = 50, color = "#fff1cc", a = 0.6, seed = 1 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const r = hash(i * 7.3 + seed);
      const px = x + hash(i * 3.1 + seed * 11) * w + Math.sin(s * 0.03 + i) * 10;
      const py = y + h - ((hash(i * 5.7 + seed * 3) * h + s * (0.3 + r * 0.6)) % h);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(s * 0.06 + i * 1.7));
      return <circle key={i} cx={px} cy={py} r={1 + r * 2.2} fill={color} opacity={a * tw} />;
    })}
  </g>
);
