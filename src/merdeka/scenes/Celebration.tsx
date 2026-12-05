import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, hash, inv, lerp, pop, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Dust, Land, Serif } from "../parts";
import { C } from "../style.ts";
import { B } from "../timeline.ts";

// After the drop: the crescent and the eleven-pointed star of the Federation of Malaya's flag
// (1950–1963; the star got 14 points in 1963), gold on the film's midnight blue, as on the
// flag's blue canton. On the drop a light draws the crescent; then the star's points light up
// one a beat (beats 105–115), the count of the eleven states; MERDEKA and the date below;
// then the title, the line about independence, his name and the credits.

// the crescent: an outer circle minus an inner one moved right; horns pointing right
const EX = 513;
const EY = 720;
const R = 250;
const RIN = 218;
const D = 50;
const XT = EX + (R * R - RIN * RIN + D * D) / (2 * D); // the horn tips
const YT = Math.sqrt(R * R - (XT - EX) ** 2);
const CRESCENT = `M ${XT} ${EY - YT} A ${R} ${R} 0 1 0 ${XT} ${EY + YT} A ${RIN} ${RIN} 0 1 1 ${XT} ${EY - YT} Z`;
// a point on the crescent's outline, u = 0…1 from the top horn round the outside, then back inside
const PHI0 = Math.atan2(-YT, XT - EX);
const BETA0 = Math.atan2(YT, XT - EX - D);
const L1 = R * (2 * Math.PI + 2 * PHI0);
const L2 = RIN * (2 * Math.PI - 2 * BETA0);
const onCrescent = (u: number): [number, number] => {
  const l = clamp(u) * (L1 + L2);
  if (l < L1) {
    const a = PHI0 - l / R;
    return [EX + R * Math.cos(a), EY + R * Math.sin(a)];
  }
  const b = BETA0 + (l - L1) / RIN;
  return [EX + D + RIN * Math.cos(b), EY + RIN * Math.sin(b)];
};
// the star, in the crescent's opening, one point straight up
const SX = EX + 140;
const SY = EY;
const RS = 165;
const RI = 82;
const N = 11;
const starAt = (k: number, rad: number): [number, number] => {
  const a = -Math.PI / 2 + (k * 2 * Math.PI) / N;
  return [SX + rad * Math.cos(a), SY + rad * Math.sin(a)];
};
// point k as a kite from the centre (the eleven kites make the whole star)
const kite = (k: number) => {
  const [ax, ay] = starAt(k - 0.5, RI);
  const [tx, ty] = starAt(k, RS);
  const [bx, by] = starAt(k + 0.5, RI);
  return `M ${SX} ${SY} L ${ax} ${ay} L ${tx} ${ty} L ${bx} ${by} Z`;
};
const STAR = Array.from({ length: N }, (_, k) => {
  const [tx, ty] = starAt(k, RS);
  const [bx, by] = starAt(k + 0.5, RI);
  return `${k === 0 ? "M" : "L"} ${tx} ${ty} L ${bx} ${by}`;
}).join(" ") + " Z";
/** Beat on which the star's point k lights (clockwise from the top). */
export const POINT_BEAT = (k: number) => B.drop + 1 + k;
const DRAW_TO = B.drop + 1.5; // the crescent is drawn by then

export const Celebration: React.FC = () => {
  const s = useCurrentFrame();
  const beat = Math.floor(beatNow(s));
  const sinceBeat = s - at(beat);
  // camera: a punch from close on the drop, a smaller one on the title, a slow drift out
  const z =
    lerp(1.4, 1, whip(s - at(B.drop), 0.15, 12)) * (1 + 0.04 * (1 - whip(s - at(B.title), 0.2, 9)) * (s >= at(B.title) - 0.75 ? 1 : 0)) * (1 - 0.06 * easeInOut(inv(at(B.drop), at(B.end), s)));
  const draw = easeInOut(inv(at(B.drop), at(DRAW_TO), s));
  const fill = inv(at(B.drop + 0.6), at(DRAW_TO + 0.5), s);
  const done = s >= at(POINT_BEAT(N - 1)) - 0.75;
  // once the star is whole, the emblem breathes on every beat
  const breathe = done ? 0.7 + 0.3 * Math.exp(-Math.max(0, sinceBeat) / 6) : 0;
  const whole = done ? Math.exp(-Math.max(0, s - at(POINT_BEAT(N - 1))) / 8) : 0;
  const fadeEnd = inv(at(B.end - 2), at(B.end) + 10, s);
  const head = onCrescent(draw);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - fadeEnd }}>
      <Dust s={s} x={120} y={260} w={840} h={1200} n={50} opacity={0.55} seed={7} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="cel-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.goldHi} />
            <stop offset="55%" stopColor={C.gold} />
            <stop offset="100%" stopColor={C.goldLo} />
          </linearGradient>
          <radialGradient id="cel-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd98c" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
          </radialGradient>
          <filter id="cel-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="cel-bloom" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
        </defs>
        <g transform={`translate(540 ${EY}) scale(${z}) translate(-540 ${-EY})`}>
          {/* a warm halo behind the emblem */}
          <ellipse cx={540} cy={EY} rx={460} ry={400} fill="url(#cel-halo)" opacity={0.35 + 0.25 * fill + 0.3 * whole + 0.15 * breathe} />
          {/* sparkles round the emblem on every beat (the crowd's cameras) */}
          {Array.from({ length: 10 }).map((_, i) => {
            const a = hash(beat * 13.1 + i * 7.7) * 2 * Math.PI;
            const rr = 1 + 0.2 * hash(beat * 3.3 + i * 1.9);
            const x = 540 + 430 * rr * Math.cos(a);
            const y = EY + 250 * rr * Math.sin(a);
            const k = Math.exp(-Math.max(0, sinceBeat) / 4);
            const r = 6 + 8 * k;
            return (
              <path
                key={i}
                transform={`translate(${x} ${y})`}
                opacity={k}
                d={`M 0 ${-r} L ${r * 0.18} ${-r * 0.18} L ${r} 0 L ${r * 0.18} ${r * 0.18} L 0 ${r} L ${-r * 0.18} ${r * 0.18} L ${-r} 0 L ${-r * 0.18} ${-r * 0.18} Z`}
                fill={C.goldHi}
              />
            );
          })}
          {/* the crescent: drawn by a light, then filled with gold */}
          <path d={CRESCENT} fill="url(#cel-gold)" opacity={fill} />
          <path d={CRESCENT} fill={C.goldHi} opacity={0.35 * fill * (0.4 + breathe + whole)} filter="url(#cel-bloom)" />
          <path d={CRESCENT} fill="none" stroke={C.goldHi} strokeWidth={5} strokeLinejoin="round" pathLength={1000} strokeDasharray={`${1000 * draw} 1000`} opacity={1 - 0.5 * fill} />
          <path d={CRESCENT} fill="none" stroke={C.goldHi} strokeWidth={18} pathLength={1000} strokeDasharray={`${1000 * draw} 1000`} opacity={0.5 * (1 - fill)} filter="url(#cel-glow)" />
          {draw > 0 && draw < 1 ? <circle cx={head[0]} cy={head[1]} r={16} fill="#fffaf0" filter="url(#cel-glow)" /> : null}
          {draw > 0 && draw < 1 ? <circle cx={head[0]} cy={head[1]} r={6} fill="#fffaf0" /> : null}
          {/* the star: its outline waits, each point lights on its beat */}
          <path d={STAR} fill="none" stroke={C.cream} strokeWidth={1.6} strokeLinejoin="round" opacity={0.22 * clamp(fill * 1.5)} />
          {Array.from({ length: N }).map((_, k) => {
            const t = s - at(POINT_BEAT(k));
            if (t < -0.75) return null;
            const kk = whip(t, 0.6, 8);
            const flash = Math.exp(-Math.max(0, t) / 5);
            const [tx, ty] = starAt(k, RS + 26);
            return (
              <g key={k}>
                <g transform={`translate(${SX} ${SY}) scale(${lerp(1.3, 1, kk)}) translate(${-SX} ${-SY})`}>
                  <path d={kite(k)} fill="url(#cel-gold)" stroke={C.goldHi} strokeWidth={1.2} strokeLinejoin="round" opacity={clamp(0.3 + kk)} />
                </g>
                <path d={kite(k)} fill={C.goldHi} opacity={0.6 * flash + 0.25 * breathe} filter="url(#cel-glow)" />
                <circle cx={tx} cy={ty} r={5 + 10 * flash} fill="#fffaf0" opacity={flash} filter="url(#cel-glow)" />
              </g>
            );
          })}
          {/* the star whole: a ring of light goes out from it */}
          {done ? <circle cx={SX} cy={SY} r={RS + 300 * (1 - whole)} fill="none" stroke={C.goldHi} strokeWidth={3} opacity={0.5 * whole} /> : null}
        </g>
      </svg>
      {/* MERDEKA and the date under the emblem */}
      <Land s={s} from={at(B.drop)} x={540} y={1000} rise={0} scaleFrom={1.45}>
        <Serif size={124} gold weight={900} spacing={10}>
          {TEXT.word}!
        </Serif>
      </Land>
      <Land s={s} from={at(B.dropDate)} x={540} y={1160}>
        <Serif size={46} weight={800} spacing={2}>
          {TEXT.theDate.en}
        </Serif>
        <Serif size={28} weight={600} color={C.sub} style={{ marginTop: 8 }}>
          {TEXT.theDate.zh} · {TEXT.theDate.ms}
        </Serif>
      </Land>
      {/* the title above the emblem: the hook's question, answered */}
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
      {/* while the points light up: what the eleven points are */}
      <Land s={s} from={at(B.drop + 4)} to={at(B.final) - 7} x={540} y={1300}>
        <Serif size={38} weight={800} style={{ lineHeight: 1.2 }}>
          {TEXT.star.en[0]}
          <br />
          {TEXT.star.en[1]}
        </Serif>
        <Serif size={28} weight={700} color={C.sub} style={{ marginTop: 12 }}>
          {TEXT.star.zh}
        </Serif>
        <Serif size={24} weight={600} gold style={{ marginTop: 8 }}>
          {TEXT.star.ms}
        </Serif>
      </Land>
      {/* that day */}
      <Land s={s} from={at(B.final)} x={540} y={1300}>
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
