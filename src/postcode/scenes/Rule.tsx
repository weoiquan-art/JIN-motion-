import React from "react";
import { useCurrentFrame } from "remotion";
import { pop, whip } from "../anim.ts";
import { LABELS } from "../content.ts";
import { EN } from "../fonts";
import { appear, Tag } from "../parts";
import { C } from "../theme.ts";
import { useTL } from "../tl";

// The BGM drops: "43000" (the UPU example) slams down, then the first two digits
// are bracketed as the delivery area and the last three as the main delivery office.
export const Rule: React.FC = () => {
  const s = useCurrentFrame();
  const { T } = useTL();
  const slam = 1.7 - 0.7 * whip(s - T.rule, 0.5, 9);
  const flash = s >= T.rule - 0.75 ? Math.exp(-Math.max(0, s - T.rule) / 5) : 0;
  const area = whip(s - T.area, 0, 7);
  const office = whip(s - T.office, 0, 7);
  const digits = [...LABELS.upuCode];
  const DW = 150;
  const x0 = 540 - (DW * digits.length) / 2;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: C.amber, opacity: 0.35 * flash }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, height: 300, transform: `scale(${slam})`, opacity: pop(s - T.rule, 3) }}>
        {digits.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x0 + i * DW,
              width: DW,
              top: 0,
              textAlign: "center",
              fontFamily: EN,
              fontWeight: 900,
              fontSize: 250,
              lineHeight: 1,
              color: i < 2 ? (area > 0 ? C.amber : C.ink) : office > 0 ? C.mint : C.ink,
            }}
          >
            {d}
          </div>
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, top: 262, textAlign: "center", fontFamily: EN, fontWeight: 800, fontSize: 40, letterSpacing: 10, color: C.sub }}>{LABELS.upuTown}</div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* brackets under the two groups */}
        <path d={`M ${x0 + 12} 740 L ${x0 + 12} 770 L ${x0 + 12 + (DW * 2 - 24) * area} 770 ${area > 0.98 ? `L ${x0 + DW * 2 - 12} 740` : ""}`} stroke={C.amber} strokeWidth={8} fill="none" strokeLinecap="round" opacity={pop(s - T.area)} />
        <path d={`M ${x0 + DW * 2 + 12} 740 L ${x0 + DW * 2 + 12} 770 L ${x0 + DW * 2 + 12 + (DW * 3 - 24) * office} 770 ${office > 0.98 ? `L ${x0 + DW * 5 - 12} 740` : ""}`} stroke={C.mint} strokeWidth={8} fill="none" strokeLinecap="round" opacity={pop(s - T.office)} />
        <line x1={x0 + DW} y1={770} x2={x0 + DW} y2={860} stroke={C.amber} strokeWidth={6} opacity={pop(s - T.area)} />
        <line x1={x0 + DW * 3.5} y1={770} x2={x0 + DW * 3.5} y2={1010} stroke={C.mint} strokeWidth={6} opacity={pop(s - T.office)} />
      </svg>
      <Tag x={x0 + DW} y={900} zh={LABELS.area.zh} en={LABELS.area.en} color={C.amber} border="rgba(255,181,71,0.6)" size={44} scale={appear(s, T.area, 1.2, 8).k} opacity={pop(s - T.area)} />
      <Tag x={x0 + DW * 3.5} y={1060} zh={LABELS.office.zh} en={LABELS.office.en} color={C.mint} border="rgba(63,224,181,0.6)" size={44} scale={appear(s, T.office, 1.2, 8).k} opacity={pop(s - T.office)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1210, textAlign: "center", fontFamily: EN, fontSize: 20, color: C.faint, opacity: pop(s - T.area) }}>{LABELS.upuSource}</div>
    </>
  );
};
