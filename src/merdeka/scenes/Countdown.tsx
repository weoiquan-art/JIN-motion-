import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeIn, easeInOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Serif } from "../parts";
import { C } from "../style.ts";
import { B, ROLLS } from "../timeline.ts";

// 558 days (beats 8–20): a road in one-point perspective towards Stadium Merdeka on the
// horizon. The days count down in the sky; three milestones land on the bar lines (558, 340,
// 10), each held for three beats; in the fourth beat the counter rolls to the next one and
// the road rushes. The last roll lands on 0 at beat 20, the cut to his feet on the stage.

const HZ = 880; // horizon
const VP = 540;
// distance travelled (road units) at beat b: slow while a card is up, a rush in each roll
const travel = (b: number) => 0.9 * (b - B.road) + ROLLS.reduce((acc, r) => acc + 7 * easeInOut(inv(r.from, r.to, b)), 0);
const yOf = (d: number) => HZ + 1040 / (1 + d);
const halfW = (d: number) => 620 / (1 + d);

export const daysAt = (b: number) => {
  let v = ROLLS[0].a;
  for (const r of ROLLS) {
    if (b >= r.to) v = r.b;
    else if (b > r.from) return Math.round(lerp(r.a, r.b, easeInOut(inv(r.from, r.to, b))));
  }
  return v;
};

// Stadium Merdeka from the road: the bowl in three stepped tiers (aisles running up them),
// the roof of the main stand, four light towers, and the glow of the lit field above it all.
const TIERS = [
  { y0: -40, y1: 0, w0: 560, w1: 590, fill: "#0b1428" },
  { y0: -96, y1: -40, w0: 470, w1: 540, fill: "#101b33" },
  { y0: -150, y1: -96, w0: 370, w1: 450, fill: "#15223f" },
];
const Stadium: React.FC<{ k: number; glow: number }> = ({ k, glow }) => (
  <g transform={`translate(${VP} ${HZ + 2}) scale(${k})`}>
    <ellipse cx={0} cy={-170} rx={600} ry={200} fill="#ffd98c" opacity={0.16 + 0.16 * glow} filter="url(#cd-blur)" />
    {/* four light towers behind the stands */}
    {[-450, -205, 205, 450].map((x, i) => {
      const h = i === 0 || i === 3 ? 420 : 360;
      return (
        <g key={i}>
          <path d={`M ${x - 8} 0 L ${x - 3} ${-h} L ${x + 3} ${-h} L ${x + 8} 0 Z`} fill="#1d2944" />
          <path d={`M ${x - 8} -60 L ${x + 8} ${-h * 0.5} M ${x + 8} -60 L ${x - 8} ${-h * 0.5}`} stroke="#1d2944" strokeWidth={3} />
          <rect x={x - 32} y={-h - 32} width={64} height={36} rx={4} fill="#1c2742" />
          {Array.from({ length: 8 }).map((_, j) => (
            <circle key={j} cx={x - 22 + (j % 4) * 14.5} cy={-h - 22 + Math.floor(j / 4) * 15} r={4.8} fill="#fff1c9" />
          ))}
          <circle cx={x} cy={-h - 14} r={70} fill="url(#cd-lamp)" opacity={0.55 + 0.35 * glow} />
        </g>
      );
    })}
    {/* the roof over the main stand */}
    <path d="M -250 -186 C -130 -218 130 -218 250 -186 L 236 -170 C 120 -196 -120 -196 -236 -170 Z" fill="#1d2944" />
    <path d="M -250 -186 C -130 -218 130 -218 250 -186" fill="none" stroke={C.gold} strokeWidth={2} vectorEffect="non-scaling-stroke" opacity={0.7} />
    {[-200, -100, 0, 100, 200].map((x) => (
      <path key={x} d={`M ${x} ${-190 - (x === 0 ? 12 : Math.abs(x) === 100 ? 9 : 0)} L ${x * 0.97} -150`} stroke="#1a2440" strokeWidth={4} />
    ))}
    {/* the bowl: three tiers, each with a lit edge, aisles converging up the stands */}
    {TIERS.map((r, i) => (
      <g key={i}>
        <path d={`M ${-r.w0} ${r.y0} L ${r.w0} ${r.y0} L ${r.w1} ${r.y1} L ${-r.w1} ${r.y1} Z`} fill={r.fill} />
        <path d={`M ${-r.w0} ${r.y0} L ${r.w0} ${r.y0}`} stroke={C.gold} strokeWidth={2.2} vectorEffect="non-scaling-stroke" opacity={0.9 - 0.22 * i} />
        {[0.33, 0.66].map((f) => (
          <path key={f} d={`M ${-lerp(r.w0, r.w1, f)} ${lerp(r.y0, r.y1, f)} L ${lerp(r.w0, r.w1, f)} ${lerp(r.y0, r.y1, f)}`} stroke="#23335a" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    ))}
    {Array.from({ length: 13 }).map((_, i) => {
      const f = (i - 6) / 6;
      return <path key={i} d={`M ${f * 360} -150 L ${f * 585} 0`} stroke="#22325a" strokeWidth={3} />;
    })}
    {/* gates along the foot of the wall, lit from inside */}
    {Array.from({ length: 21 }).map((_, i) => {
      const x = -500 + i * 50;
      return <path key={i} d={`M ${x - 11} 0 L ${x - 11} -19 Q ${x} -31 ${x + 11} -19 L ${x + 11} 0 Z`} fill="#ffd98c" opacity={0.18 + 0.2 * glow} />;
    })}
  </g>
);

export const Countdown: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  const c = travel(b);
  const prog = inv(B.road, B.walk, b);
  // the stadium grows as the road shortens, and rushes at us in the last roll
  const sk = lerp(0.3, 0.85, easeInOut(prog)) * (1 + 2.6 * easeIn(inv(ROLLS[2].from, ROLLS[2].to, b)));
  const landK = ROLLS.reduce((acc, r) => Math.max(acc, s >= at(r.to) - 0.75 ? Math.exp(-(s - at(r.to)) / 5) : 0), s >= at(B.road) - 0.75 ? Math.exp(-(s - at(B.road)) / 5) : 0);
  const rolling = ROLLS.some((r) => b > r.from && b < r.to);
  const days = daysAt(b);
  const enter = whip(s - at(B.road), 0.2, 10);
  // road dashes and posts
  const dashes: React.ReactNode[] = [];
  for (let k = Math.floor(c); k < Math.floor(c) + 26; k++) {
    const d0 = k - c;
    const d1 = d0 + 0.42;
    if (d1 <= 0.02) continue;
    const a = Math.max(0.02, d0);
    const y0 = yOf(d1);
    const y1 = yOf(a);
    const w0 = 0.035 * halfW(d1);
    const w1 = 0.035 * halfW(a);
    dashes.push(<path key={`d${k}`} d={`M ${VP - w0} ${y0} L ${VP + w0} ${y0} L ${VP + w1} ${y1} L ${VP - w1} ${y1} Z`} fill={C.cream} opacity={0.75 * clamp(1 - d0 / 22)} />);
  }
  const posts: React.ReactNode[] = [];
  for (let k = Math.floor(c / 2.2); k < Math.floor(c / 2.2) + 14; k++) {
    const d = k * 2.2 - c;
    if (d <= 0.05) continue;
    for (const side of [-1, 1]) {
      const x = VP + side * halfW(d) * 1.2;
      const y = yOf(d);
      const h = 300 / (1 + d);
      posts.push(
        <g key={`p${k}${side}`} opacity={clamp(1 - d / 26)}>
          <rect x={x - 6 / (1 + d)} y={y - h} width={12 / (1 + d)} height={h} fill="#1c2843" />
          <rect x={x - 6 / (1 + d)} y={y - h} width={12 / (1 + d)} height={22 / (1 + d)} fill={C.goldHi} opacity={0.9} />
        </g>,
      );
    }
  }
  const cardIdx = Math.min(2, Math.max(0, Math.floor((b - B.road) / 4)));
  const card = TEXT.milestones[cardIdx];
  const cardFrom = at(B.road + 4 * cardIdx);
  const cardTo = at(B.road + 4 * cardIdx + 3);
  const cIn = whip(s - cardFrom, 0.3, 9);
  const cOut = s > cardTo ? easeIn(inv(cardTo, cardTo + 7, s)) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: clamp(enter * 1.4) }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <filter id="cd-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="40" />
          </filter>
          <radialGradient id="cd-lamp" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3cf" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="cd-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d1830" />
            <stop offset="100%" stopColor="#04070e" />
          </linearGradient>
          <linearGradient id="cd-road" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a2746" />
            <stop offset="100%" stopColor="#0b1222" />
          </linearGradient>
        </defs>
        {/* sky glow on the horizon */}
        <ellipse cx={VP} cy={HZ} rx={900} ry={260} fill="#2a3456" opacity={0.5} filter="url(#cd-blur)" />
        <Stadium k={sk} glow={landK} />
        <rect x={0} y={HZ} width={1080} height={1920 - HZ} fill="url(#cd-ground)" />
        <path d={`M ${VP - 4} ${HZ} L ${VP + 4} ${HZ} L ${VP + halfW(0) + 40} 1920 L ${VP - halfW(0) - 40} 1920 Z`} fill="url(#cd-road)" />
        {[-1, 1].map((side) => (
          <path key={side} d={`M ${VP + side * 3} ${HZ} L ${VP + side * (halfW(0) + 40)} 1920 L ${VP + side * (halfW(0) + 18)} 1920 Z`} fill={C.gold} opacity={0.55 + 0.3 * landK} />
        ))}
        {dashes}
        {posts}
        {/* speed lines while rolling */}
        {rolling
          ? Array.from({ length: 18 }).map((_, i) => {
              const a = hash(i * 5.3 + Math.floor(s)) * Math.PI * 2;
              const r0 = 200 + hash(i * 2.1 + Math.floor(s / 2)) * 300;
              return <line key={i} x1={VP + Math.cos(a) * r0} y1={HZ + Math.sin(a) * r0 * 0.7} x2={VP + Math.cos(a) * (r0 + 380)} y2={HZ + Math.sin(a) * (r0 + 380) * 0.7} stroke={C.cream} strokeWidth={2} opacity={0.18} />;
            })
          : null}
        <rect x={0} y={HZ - 1} width={1080} height={2} fill={C.gold} opacity={0.25} />
      </svg>
      {/* the counter */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center" }}>
        <div style={{ display: "inline-block", transform: `scale(${1 + 0.16 * landK}) translateY(${rolling ? -4 : 0}px)`, filter: rolling ? "blur(1.6px)" : "none" }}>
          <Serif size={260} gold weight={900} style={{ lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {days}
          </Serif>
        </div>
        <Serif size={36} weight={700} spacing={12} style={{ marginTop: 12 }}>
          {TEXT.days.en}
        </Serif>
        <Serif size={26} weight={600} spacing={4} color={C.sub} style={{ marginTop: 8 }}>
          {TEXT.days.zh} · {TEXT.days.ms}
        </Serif>
      </div>
      {/* the milestone */}
      {b < B.walk - 1 + 0.98 && s >= cardFrom - 0.75 ? (
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top: 1360,
            padding: "30px 36px 34px 40px",
            background: "rgba(5,8,17,0.74)",
            borderLeft: `6px solid ${C.gold}`,
            borderRadius: 4,
            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
            transform: `translateX(${(1 - cIn) * 120 - cOut * 160}px)`,
            opacity: clamp(cIn * 1.3) * (1 - cOut),
          }}
        >
          <Serif size={40} gold weight={900} spacing={6}>
            {card.date}
          </Serif>
          <Serif size={40} weight={800} style={{ marginTop: 14, whiteSpace: "normal" }}>
            {card.en}
          </Serif>
          <Serif size={34} weight={700} color={C.sub} style={{ marginTop: 14 }}>
            {card.zh}
          </Serif>
          <Serif size={27} weight={600} color={C.faint} style={{ marginTop: 10, whiteSpace: "normal" }}>
            {card.ms}
          </Serif>
        </div>
      ) : null}
      {/* the last roll: the frame fills with light just before the cut */}
      <div style={{ position: "absolute", inset: 0, background: "#fff2d6", opacity: 0.5 * easeIn(inv(ROLLS[2].from + 0.5, ROLLS[2].to, b)) }} />
    </div>
  );
};

// Beat 20: the counter's 0 stamped over his first step, then gone within half a beat.
export const DayZero: React.FC = () => {
  const s = useCurrentFrame();
  const t = s - at(B.walk);
  if (t < -0.75 || t > 14) return null;
  const k = whip(t, 0, 8);
  // gone (t = 13) before the date lands at beat 21 (t = 15) in the same place
  const away = easeIn(inv(5, 13, t));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", opacity: (1 - away) * clamp(k * 1.5) }}>
      <div style={{ display: "inline-block", transform: `scale(${lerp(1.5, 1, k) * lerp(1, 0.55, away)})`, transformOrigin: "50% 30%" }}>
        <Serif size={300} gold weight={900} style={{ lineHeight: 1 }}>
          0
        </Serif>
      </div>
      <Serif size={34} weight={700} spacing={12} style={{ marginTop: 6 }}>
        {TEXT.dayTag}
      </Serif>
    </div>
  );
};
