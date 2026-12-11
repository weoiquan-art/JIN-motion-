import React from "react";
import { clamp, hash, lerp } from "../../postcode/anim.ts";
import type { Joint } from "../person";

// Set pieces for the scenes of his life: sea, rooms, furniture, lamps, paper. Side-view
// furniture is drawn to the figure's units (an adult stands about 206 units, soles 104 below the
// hip): a chair's seat 8 below the sitting hip, the floor 58 below it, a desk top 23 above it.

/** A sitting figure's legs (side view, facing +x). */
export const SIT = { legN: { a: 88, b: 90 } as Joint, legF: { a: 82, b: 84 } as Joint };
/** Below a sitting hip: the seat, the floor; above it: a desk top (units). */
export const SEAT = 8;
export const SIT_FLOOR = 58;
export const DESK_TOP = -23;

// ------------------------------------------------------------------ outdoors
/** A vertical sky from `stops` filling the frame (screen space). */
export const Sky: React.FC<{ id: string; stops: [number, string][]; y0?: number; y1?: number }> = ({ id, stops, y0 = 0, y1 = 1920 }) => (
  <>
    <defs>
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        {stops.map(([o, c], i) => (
          <stop key={i} offset={o} stopColor={c} />
        ))}
      </linearGradient>
    </defs>
    <rect x={-400} y={y0} width={1880} height={y1 - y0} fill={`url(#${id})`} />
  </>
);

/** The sea from the horizon down: a gradient and glints drifting with `s` (frames). */
export const Sea: React.FC<{ id: string; y: number; top: string; bottom: string; glint?: string; s: number; drift?: number; glintX?: number; n?: number; a?: number }> = ({ id, y, top, bottom, glint = "#ffe2a8", s, drift = 1, glintX = 700, n = 60, a = 0.6 }) => (
  <>
    <defs>
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={top} />
        <stop offset={1} stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect x={-400} y={y} width={1880} height={2200} fill={`url(#${id})`} />
    {Array.from({ length: n }).map((_, i) => {
      const d = hash(i * 1.7);
      const yy = y + 4 + Math.pow(d, 2.2) * 900;
      const near = (yy - y) / 900;
      const w = 10 + near * 120 * hash(i * 3.1);
      const xx = ((hash(i * 5.3) * 1800 + s * drift * (0.4 + near * 2.4)) % 1800) - 360;
      const hot = Math.exp(-Math.abs(xx - glintX) / (140 + near * 380));
      return <rect key={i} x={xx} y={yy} width={w} height={1 + near * 3} fill={glint} opacity={a * (0.15 + 0.85 * hot) * (0.5 + 0.5 * Math.sin(s * 0.2 + i))} />;
    })}
  </>
);

/** A distant shore on the horizon: low hills and palms (x from x0 to x1). */
export const Shore: React.FC<{ y: number; x0: number; x1: number; fill: string; k?: number; seed?: number }> = ({ y, x0, x1, fill, k = 1, seed = 3 }) => {
  const n = 9;
  return (
    <g>
      <path d={`M ${x0} ${y} C ${lerp(x0, x1, 0.2)} ${y - 26 * k} ${lerp(x0, x1, 0.4)} ${y - 40 * k} ${lerp(x0, x1, 0.55)} ${y - 30 * k} C ${lerp(x0, x1, 0.7)} ${y - 22 * k} ${lerp(x0, x1, 0.85)} ${y - 46 * k} ${x1} ${y - 18 * k} L ${x1} ${y + 2} L ${x0} ${y + 2} Z`} fill={fill} />
      {Array.from({ length: n }).map((_, i) => {
        const x = lerp(x0, x1, (i + 0.5) / n) + (hash(seed + i) - 0.5) * 30;
        const h = (14 + 12 * hash(seed * 2 + i)) * k;
        return (
          <g key={i}>
            <line x1={x} y1={y - 10 * k} x2={x + 2} y2={y - 10 * k - h} stroke={fill} strokeWidth={1.6 * k} />
            {[-150, -110, -60, -20, 20].map((a) => (
              <line key={a} x1={x + 2} y1={y - 10 * k - h} x2={x + 2 + Math.cos((a * Math.PI) / 180) * 7 * k} y2={y - 10 * k - h + Math.sin((a * Math.PI) / 180) * 3 * k + 3 * k} stroke={fill} strokeWidth={1.4 * k} />
            ))}
          </g>
        );
      })}
    </g>
  );
};

// ------------------------------------------------------------------ furniture (side view, units)
/** A chair in profile, facing +x, for a figure sitting with its hip at (x, y); scale s px/unit. */
export const Chair: React.FC<{ x: number; y: number; s: number; fill: string; dir?: number; arm?: boolean }> = ({ x, y, s, fill, dir = 1, arm = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
    <rect x={-22} y={SEAT} width={52} height={6} fill={fill} />
    <rect x={-22} y={SEAT} width={5} height={SIT_FLOOR - SEAT} fill={fill} />
    <rect x={25} y={SEAT} width={5} height={SIT_FLOOR - SEAT} fill={fill} />
    <path d={`M -24 ${SEAT + 2} L -30 -62 L -24 -62 L -17 ${SEAT + 2} Z`} fill={fill} />
    {arm ? <rect x={-26} y={-20} width={50} height={7} rx={3} fill={fill} /> : null}
  </g>
);

/** A desk in profile: its top at height `top` (screen y), from x0 to x1, legs to the floor. */
export const Desk: React.FC<{ x0: number; x1: number; top: number; floor: number; fill: string; edge?: string; drawers?: boolean }> = ({ x0, x1, top, floor, fill, edge, drawers = true }) => (
  <g>
    <rect x={x0} y={top} width={x1 - x0} height={14} fill={fill} />
    {edge ? <rect x={x0} y={top} width={x1 - x0} height={2.5} fill={edge} opacity={0.8} /> : null}
    <rect x={x0 + 8} y={top} width={12} height={floor - top} fill={fill} />
    {drawers ? <rect x={x1 - (x1 - x0) * 0.38} y={top} width={(x1 - x0) * 0.38 - 6} height={(floor - top) * 0.92} fill={fill} /> : <rect x={x1 - 20} y={top} width={12} height={floor - top} fill={fill} />}
  </g>
);

/** A desk lamp (green-shaded banker's lamp) on a desk top at (x, y); `on` 0–1. */
export const DeskLamp: React.FC<{ x: number; y: number; s: number; fill: string; on?: number; glowId?: string }> = ({ x, y, s, fill, on = 1, glowId }) => (
  <g>
    {glowId ? <ellipse cx={x} cy={y - 36 * s} rx={520 * s} ry={420 * s} fill={`url(#${glowId})`} opacity={on} /> : null}
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-16} y={-4} width={32} height={4} fill={fill} />
      <rect x={-2} y={-34} width={4} height={30} fill={fill} />
      <path d="M -24 -30 L -18 -44 L 18 -44 L 24 -30 Z" fill={fill} />
      <path d="M -22 -30 L 22 -30" stroke="#fff1c8" strokeWidth={3} opacity={on} />
    </g>
  </g>
);

/** An oil lamp (a glass chimney) at (x, y) on a surface; flickers with s. */
export const OilLamp: React.FC<{ x: number; y: number; s: number; k: number; fill: string; on?: number; glowId?: string }> = ({ x, y, s, k, fill, on = 1, glowId }) => {
  const fl = 0.9 + 0.1 * Math.sin(s * 0.9) * Math.sin(s * 0.37);
  return (
    <g>
      {glowId ? <ellipse cx={x} cy={y - 30 * k} rx={600 * k * fl} ry={520 * k * fl} fill={`url(#${glowId})`} opacity={on} /> : null}
      <g transform={`translate(${x} ${y}) scale(${k})`}>
        <ellipse cx={0} cy={-6} rx={14} ry={7} fill={fill} />
        <rect x={-4} y={-14} width={8} height={8} fill={fill} />
        <path d="M -7 -14 C -12 -24 -9 -36 -4 -44 L 4 -44 C 9 -36 12 -24 7 -14 Z" fill="#ffe2a0" opacity={0.35 * on} />
        <ellipse cx={0} cy={-26} rx={3 * fl} ry={7 * fl} fill="#fff4cf" opacity={on} />
      </g>
    </g>
  );
};

/** A pile of books on a surface at (x, y), scale k. */
export const Books: React.FC<{ x: number; y: number; k: number; fill: string; n?: number; seed?: number; hi?: string }> = ({ x, y, k, fill, n = 4, seed = 1, hi }) => {
  let yy = 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {Array.from({ length: n }).map((_, i) => {
        const h = 6 + 4 * hash(seed + i);
        const w = 42 + 16 * hash(seed * 3 + i);
        const dx = (hash(seed * 7 + i) - 0.5) * 10;
        yy -= h;
        return (
          <g key={i}>
            <rect x={-w / 2 + dx} y={yy} width={w} height={h - 0.8} fill={fill} />
            {hi ? <rect x={-w / 2 + dx} y={yy} width={w} height={1} fill={hi} opacity={0.5} /> : null}
          </g>
        );
      })}
    </g>
  );
};

/** An open book seen from the side and above (a shallow V) at (x, y); its page turns at `turn` (0–1). */
export const OpenBook: React.FC<{ x: number; y: number; k: number; fill: string; page?: string; turn?: number }> = ({ x, y, k, fill, page = "#efe6d0", turn = 0 }) => {
  const a = Math.PI * clamp(turn);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M -34 0 L -32 -5 L 0 -2 L 32 -5 L 34 0 Z" fill={fill} />
      <path d="M -31 -5 L 0 -3 L 0 -6 L -30 -8 Z" fill={page} opacity={0.85} />
      <path d="M 31 -5 L 0 -3 L 0 -6 L 30 -8 Z" fill={page} opacity={0.85} />
      {turn > 0 && turn < 1 ? <path d={`M 0 -6 L ${30 * Math.cos(a)} ${-8 - 22 * Math.sin(a)} L ${30 * Math.cos(a)} ${-4 - 22 * Math.sin(a)} L 0 -3 Z`} fill={page} /> : null}
    </g>
  );
};

/** A window in a wall: frame, panes, and whatever is outside (children, clipped). */
export const Window: React.FC<{ id: string; x: number; y: number; w: number; h: number; frame: string; cols?: number; rows?: number; bar?: number; children?: React.ReactNode }> = ({ id, x, y, w, h, frame, cols = 2, rows = 3, bar = 8, children }) => (
  <g>
    <clipPath id={id}>
      <rect x={x} y={y} width={w} height={h} />
    </clipPath>
    <g clipPath={`url(#${id})`}>{children}</g>
    {Array.from({ length: cols - 1 }).map((_, i) => (
      <rect key={`c${i}`} x={x + ((i + 1) * w) / cols - bar / 2} y={y} width={bar} height={h} fill={frame} />
    ))}
    {Array.from({ length: rows - 1 }).map((_, i) => (
      <rect key={`r${i}`} x={x} y={y + ((i + 1) * h) / rows - bar / 2} width={w} height={bar} fill={frame} />
    ))}
    <rect x={x - bar} y={y - bar} width={w + 2 * bar} height={h + 2 * bar} fill="none" stroke={frame} strokeWidth={bar * 2} />
  </g>
);

/** Rain streaks on glass and drops running down (screen space, inside a box). */
export const GlassRain: React.FC<{ s: number; x: number; y: number; w: number; h: number; a?: number; seed?: number }> = ({ s, x, y, w, h, a = 0.5, seed = 2 }) => (
  <g opacity={a}>
    {Array.from({ length: 26 }).map((_, i) => {
      const px = x + hash(seed + i * 1.3) * w;
      const sp = 1.5 + 3 * hash(seed + i * 2.9);
      const py = y + ((hash(seed + i * 4.7) * h + s * sp) % h);
      return <path key={i} d={`M ${px} ${py - 30} Q ${px + 2} ${py - 12} ${px} ${py}`} stroke="#cfe0ff" strokeWidth={1.6} fill="none" opacity={0.7} />;
    })}
    {Array.from({ length: 40 }).map((_, i) => (
      <circle key={`d${i}`} cx={x + hash(seed * 3 + i) * w} cy={y + hash(seed * 5 + i) * h} r={1.5 + 2 * hash(i + seed)} fill="#dfe9ff" opacity={0.45} />
    ))}
  </g>
);

/** A sheet of paper lying on a desk in profile is a line; seen from above it is this. */
export const Sheet: React.FC<{ x: number; y: number; w: number; h: number; rot?: number; fill?: string; lines?: number; ink?: string; written?: number }> = ({ x, y, w, h, rot = 0, fill = "#efe7d4", lines = 9, ink = "#3b3a44", written = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={fill} />
    {Array.from({ length: lines }).map((_, i) => {
      const f = clamp(written * lines - i);
      const lw = (w * 0.78 - (i === lines - 1 ? w * 0.3 : 0) - hash(i * 3.3) * w * 0.1) * f;
      return f > 0 ? <rect key={i} x={-w * 0.39} y={-h / 2 + h * 0.14 + (i * h * 0.72) / lines} width={lw} height={Math.max(1.5, h * 0.012)} fill={ink} opacity={0.75} /> : null;
    })}
  </g>
);
