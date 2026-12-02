import React from "react";
import { WIDTH } from "./beat.ts";
import { NEIGHBOURS, project, STATES } from "./geo.ts";
import { C } from "./theme.ts";

// Where the map's camera looks: world point (x, y) at screen (540, MAP_CY), zoom z.
export type MapCam = { x: number; y: number; z: number };
export const MAP_CY = 760;
export const toScreen = (cam: MapCam, p: [number, number]): [number, number] => [
  WIDTH / 2 + (p[0] - cam.x) * cam.z,
  MAP_CY + (p[1] - cam.y) * cam.z,
];
export const placeXY = (p: { lon: number; lat: number }) => project(p.lon, p.lat);
export const STATE_BY_ID = Object.fromEntries(STATES.map((s) => [s.id, s]));

const ringPath = (r: number[]) => {
  let d = `M ${r[0]} ${r[1]}`;
  for (let i = 2; i < r.length; i += 2) d += ` L ${r[i]} ${r[i + 1]}`;
  return d + " Z";
};
const PATHS = Object.fromEntries(STATES.map((s) => [s.id, s.rings.map(ringPath).join(" ")]));
const NEIGHBOUR_PATH = NEIGHBOURS.flatMap((n) => n.rings.map(ringPath)).join(" ");

export type StateStyle = { fill: string; opacity?: number; stroke?: string; glow?: number };

// The map as one SVG layer. Line widths are divided by the zoom so they stay
// the same on screen. `style(id)` colours each state; anything else (route,
// pins) goes in `children`, drawn in the same world coordinates.
export const MapView: React.FC<{
  cam: MapCam;
  style: (id: string) => StateStyle;
  sepia?: number;
  neighbours?: number;
  children?: React.ReactNode;
}> = ({ cam, style, sepia = 0, neighbours = 1, children }) => {
  const z = cam.z;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${WIDTH / 2} ${MAP_CY}) scale(${z}) translate(${-cam.x} ${-cam.y})`}>
        <path d={NEIGHBOUR_PATH} fill={sepia > 0.5 ? "#2a241c" : "#141d31"} stroke="rgba(255,255,255,0.08)" strokeWidth={1.4 / z} opacity={neighbours} />
        {STATES.map((s) => {
          const st = style(s.id);
          return (
            <path
              key={s.id}
              d={PATHS[s.id]}
              fill={st.fill}
              fillOpacity={st.opacity ?? 1}
              stroke={st.stroke ?? C.border}
              strokeWidth={1.6 / z}
              strokeLinejoin="round"
              style={st.glow ? { filter: `drop-shadow(0 0 ${12 * st.glow}px ${st.fill})` } : undefined}
            />
          );
        })}
        {children}
      </g>
    </svg>
  );
};

// A pulsing pin at a world point (drawn inside MapView's children).
export const Pin: React.FC<{ p: [number, number]; z: number; color: string; k: number; pulse?: number }> = ({ p, z, color, k, pulse = 0 }) => {
  if (k <= 0) return null;
  const r = (9 / z) * k;
  return (
    <g>
      {pulse > 0 ? <circle cx={p[0]} cy={p[1]} r={r * (1.8 + 2.2 * pulse)} fill="none" stroke={color} strokeWidth={3 / z} opacity={0.7 * (1 - pulse)} /> : null}
      <circle cx={p[0]} cy={p[1]} r={r * 1.9} fill={color} opacity={0.22} />
      <circle cx={p[0]} cy={p[1]} r={r} fill={color} stroke="#0a1120" strokeWidth={2 / z} />
    </g>
  );
};
