import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Face, type FaceProps } from "./face.tsx";
import { C } from "./style.ts";

// A sample sheet of Tunku's drawn face (the MerdekaFace composition). JIN approved it before the
// sixth version used the face; kept so that a change to face.tsx is checked on one sheet first.
// Frame 0: the 1957 lectern close-up (profile, shouting). Frame 1: 1957, three-quarter.
// Frame 2: his ages, three-quarter. Frame 3: his ages, in profile.

const Bg: React.FC = () => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    <defs>
      <radialGradient id="fs-sky" cx="50%" cy="40%" r="75%">
        <stop offset="0%" stopColor={C.bgCenter} />
        <stop offset="100%" stopColor={C.bgEdge} />
      </radialGradient>
      <filter id="fs-bokeh" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
    <rect width={1080} height={1920} fill="url(#fs-sky)" />
    {Array.from({ length: 26 }).map((_, i) => (
      <circle key={i} cx={(i * 397) % 1080} cy={180 + ((i * 263) % 900)} r={10 + (i % 4) * 7} fill={C.goldHi} opacity={0.07 + (i % 3) * 0.04} filter="url(#fs-bokeh)" />
    ))}
  </svg>
);

const cells: Omit<FaceProps, "id" | "view">[] = [
  { age: "child", wear: "kid", gaze: -0.8 },
  { age: "young", wear: "suit" },
  { age: "mid", wear: "suit" },
  { age: "older", wear: "suit", expr: "smile" },
  { age: "elder", wear: "baju", expr: "set" },
  { age: "elder", wear: "muskat", hat: "tengkolok", expr: "open", gaze: -0.9 },
];

const Grid: React.FC<{ view: "three" | "side" }> = ({ view }) => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    {cells.map((c, i) => {
      const cx = (i % 2) * 540;
      const cy = Math.floor(i / 2) * 640;
      return (
        <g key={i}>
          <clipPath id={`fs-cell${i}`}>
            <rect x={cx + 6} y={cy + 6} width={528} height={628} rx={18} />
          </clipPath>
          <g clipPath={`url(#fs-cell${i})`}>
            <Face id={`fs${view}${i}`} view={view} {...c} x={cx + (view === "three" ? 210 : 190)} y={cy + 300} s={0.56} />
          </g>
          <rect x={cx + 6} y={cy + 6} width={528} height={628} rx={18} fill="none" stroke={C.gold} strokeOpacity={0.25} strokeWidth={2} />
        </g>
      );
    })}
  </svg>
);

export const FaceSample: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= 4) {
    // calibration: the face alone on a transparent ground, to lay over the reference portrait
    return (
      <AbsoluteFill>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <Face id="fs-cal" view={frame === 4 ? "three" : "side"} age="elder" wear="suit" hat="songkok" gaze={-0.3} rim={0} x={400} y={860} s={1.3} />
        </svg>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgEdge }}>
      <Bg />
      {frame === 0 ? (
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <Face id="fs-lect" view="side" age="elder" wear="muskat" hat="tengkolok" expr="open" tilt={-6} gaze={-1} x={420} y={820} s={1.25} />
          {/* the microphones in front of him */}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${120 + i * 70} ${1130 + i * 40}) rotate(${-14 + i * 8})`}>
              <rect x={-26} y={-70} width={52} height={120} rx={22} fill="#0d1120" stroke={C.gold} strokeOpacity={0.5} strokeWidth={2} />
              <rect x={-6} y={50} width={12} height={700} fill="#0b0f1b" />
            </g>
          ))}
        </svg>
      ) : null}
      {frame === 1 ? (
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <Face id="fs-bust" view="three" age="elder" wear="muskat" hat="tengkolok" x={400} y={860} s={1.3} />
        </svg>
      ) : null}
      {frame === 2 ? <Grid view="three" /> : null}
      {frame === 3 ? <Grid view="side" /> : null}
    </AbsoluteFill>
  );
};
