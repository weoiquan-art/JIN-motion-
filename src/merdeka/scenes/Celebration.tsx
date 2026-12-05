import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, hash, inv, lerp, pop, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Land, Serif } from "../parts";
import { C } from "../style.ts";
import { B } from "../timeline.ts";

// After the drop: the stadium seen from above at night, a gold light running one lap round
// the track in two bars (it closes into a ring on beat 80), camera flashes popping in the
// stands on every beat, MERDEKA in the middle; then the title, the line about independence,
// his name and the credits.

const CX = 540;
const CY = 930;
const ell = (rx: number, ry: number) => `M ${CX - rx} ${CY} A ${rx} ${ry} 0 1 1 ${CX + rx} ${CY} A ${rx} ${ry} 0 1 1 ${CX - rx} ${CY} Z`;
// the track's centre line, starting at the top and going clockwise
const TRACK = { rx: 368, ry: 242 };
const trackPath = `M ${CX} ${CY - TRACK.ry} A ${TRACK.rx} ${TRACK.ry} 0 1 1 ${CX} ${CY + TRACK.ry} A ${TRACK.rx} ${TRACK.ry} 0 1 1 ${CX} ${CY - TRACK.ry}`;
const onTrack = (u: number): [number, number] => {
  const a = -Math.PI / 2 + u * 2 * Math.PI;
  return [CX + TRACK.rx * Math.cos(a), CY + TRACK.ry * Math.sin(a)];
};
// people in the stands, between the two ovals
const SEATS = Array.from({ length: 900 }, (_, i) => {
  const a = hash(i * 1.7) * 2 * Math.PI;
  const r = 1 + hash(i * 3.9 + 1) * 0.22;
  return { x: CX + 405 * r * Math.cos(a), y: CY + 275 * r * Math.sin(a), tone: hash(i * 5.3 + 2) };
});

export const Celebration: React.FC = () => {
  const s = useCurrentFrame();
  const beat = Math.floor(beatNow(s));
  const sinceBeat = s - at(beat);
  // camera: a punch from close on the drop, a smaller one on beat 80, a slow drift out
  const z =
    lerp(1.4, 1, whip(s - at(B.drop), 0.15, 12)) * (1 + 0.04 * (1 - whip(s - at(B.title), 0.2, 9)) * (s >= at(B.title) - 0.75 ? 1 : 0)) * (1 - 0.06 * easeInOut(inv(at(B.drop), at(B.end), s)));
  const lap = easeInOut(inv(at(B.drop), at(B.title), s));
  const ring = s >= at(B.title) - 0.75 ? 0.75 + 0.25 * Math.exp(-sinceBeat / 6) : 0;
  const fadeEnd = inv(at(B.end - 2), at(B.end) + 10, s);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - fadeEnd }}>
      {/* the giant 7 behind everything, from the title on */}
      {s >= at(B.title) - 0.75 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", opacity: 0.13 * pop(s - at(B.title), 10) }}>
          <Serif size={1250} gold weight={900} style={{ lineHeight: 1 }}>
            7
          </Serif>
        </div>
      ) : null}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <radialGradient id="cel-field" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#12304a" />
            <stop offset="100%" stopColor="#0a1a2c" />
          </radialGradient>
          <filter id="cel-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <g transform={`translate(${CX} ${CY}) scale(${z}) translate(${-CX} ${-CY})`}>
          {/* the bowl and the stands */}
          <path d={ell(500, 350)} fill={C.navy} />
          <path d={ell(500, 350)} fill="none" stroke={C.gold} strokeWidth={2} opacity={0.35} />
          {SEATS.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={2.4} fill={p.tone > 0.92 ? "#55472c" : p.tone > 0.5 ? "#22345a" : "#1a2947"} />
          ))}
          {/* camera flashes on every beat */}
          {Array.from({ length: 14 }).map((_, i) => {
            const p = SEATS[Math.floor(hash(beat * 13.1 + i * 7.7) * SEATS.length)];
            const k = Math.exp(-Math.max(0, sinceBeat) / 4);
            const r = 7 + 9 * k;
            return (
              <g key={i} opacity={k} transform={`translate(${p.x} ${p.y})`}>
                <path d={`M 0 ${-r} L ${r * 0.18} ${-r * 0.18} L ${r} 0 L ${r * 0.18} ${r * 0.18} L 0 ${r} L ${-r * 0.18} ${r * 0.18} L ${-r} 0 L ${-r * 0.18} ${-r * 0.18} Z`} fill={C.goldHi} />
              </g>
            );
          })}
          {/* the track and the field */}
          <path d={ell(400, 266)} fill="#1b2b47" />
          <path d={ell(336, 218)} fill="url(#cel-field)" />
          <path d={ell(368, 242)} fill="none" stroke="rgba(244,241,234,0.18)" strokeWidth={1.5} />
          {/* four light towers */}
          {[
            [CX - 470, CY - 300],
            [CX + 470, CY - 300],
            [CX - 470, CY + 300],
            [CX + 470, CY + 300],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={36} fill="#ffe9b0" opacity={0.25 + 0.2 * Math.exp(-sinceBeat / 5)} filter="url(#cel-glow)" />
              <rect x={x - 9} y={y - 9} width={18} height={18} fill="#fff1c9" />
            </g>
          ))}
          {/* the gold lap: a fading tail behind a bright head; a ring once it closes */}
          {s < at(B.title) - 0.75
            ? [0.26, 0.18, 0.11, 0.05].map((len, i) => (
                <path
                  key={i}
                  d={trackPath}
                  pathLength={1000}
                  fill="none"
                  stroke={C.goldHi}
                  strokeWidth={[10, 14, 18, 24][i]}
                  strokeLinecap="round"
                  strokeDasharray={`${len * 1000} 2000`}
                  strokeDashoffset={-(lap - len) * 1000}
                  opacity={[0.25, 0.45, 0.7, 1][i]}
                  filter={i < 2 ? "url(#cel-glow)" : undefined}
                />
              ))
            : (
              <>
                <path d={trackPath} fill="none" stroke={C.gold} strokeWidth={22} opacity={0.35 * ring} filter="url(#cel-glow)" />
                <path d={trackPath} fill="none" stroke={C.goldHi} strokeWidth={6} opacity={ring} />
              </>
            )}
          {s < at(B.title) - 0.75 && s >= at(B.drop) - 0.75 ? (
            <circle cx={onTrack(lap)[0]} cy={onTrack(lap)[1]} r={16} fill="#fffaf0" filter="url(#cel-glow)" />
          ) : null}
        </g>
      </svg>
      {/* MERDEKA in the field */}
      <Land s={s} from={at(B.drop)} x={540} y={CY - 84} rise={0} scaleFrom={1.45}>
        <Serif size={124} gold weight={900} spacing={10}>
          {TEXT.word}!
        </Serif>
      </Land>
      <Land s={s} from={at(B.dropDate)} x={540} y={CY + 62}>
        <Serif size={46} weight={800} spacing={2}>
          {TEXT.theDate.en}
        </Serif>
        <Serif size={28} weight={600} color={C.sub} style={{ marginTop: 8 }}>
          {TEXT.theDate.zh} · {TEXT.theDate.ms}
        </Serif>
      </Land>
      {/* the title above the stadium: the hook's question, answered */}
      <Land s={s} from={at(B.title)} x={540} y={200} rise={40} scaleFrom={1.12}>
        <Serif size={50} gold weight={900}>
          {TEXT.title.en}
        </Serif>
        <Serif size={40} weight={800} style={{ marginTop: 18 }}>
          {TEXT.title.zh}
        </Serif>
        <Serif size={30} weight={600} color={C.sub} style={{ marginTop: 12 }}>
          {TEXT.title.ms}
        </Serif>
      </Land>
      {/* that day */}
      <Land s={s} from={at(B.final)} x={540} y={1330}>
        <Serif size={44} weight={800}>
          {TEXT.final.en}
        </Serif>
        <Serif size={38} weight={700} color={C.sub} style={{ marginTop: 14 }}>
          {TEXT.final.zh}
        </Serif>
        <Serif size={30} weight={600} gold style={{ marginTop: 10 }}>
          {TEXT.final.ms}
        </Serif>
      </Land>
      <Land s={s} from={at(B.who)} x={540} y={1560}>
        <Serif size={38} weight={800}>
          {TEXT.name.en} · {TEXT.name.zh}
        </Serif>
        <Serif size={26} weight={600} color={C.sub} style={{ marginTop: 8 }}>
          {TEXT.role.en} · {TEXT.role.zh} · {TEXT.role.ms}
        </Serif>
      </Land>
      {/* credits */}
      <div style={{ position: "absolute", left: 40, right: 40, top: 1736, textAlign: "center", opacity: 0.95 * pop(s - at(B.credits), 10) }}>
        {TEXT.credits.map((c) => (
          <Serif key={c} size={24} weight={600} color={C.sub} style={{ whiteSpace: "normal", lineHeight: 1.55 }}>
            {c}
          </Serif>
        ))}
      </div>
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: clamp(fadeEnd) }} />
    </div>
  );
};
