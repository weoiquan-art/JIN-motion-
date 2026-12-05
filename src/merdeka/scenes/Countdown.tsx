import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeIn, easeInOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Serif } from "../parts";
import { C } from "../style.ts";
import { B, dateOfDays, daysAt } from "../timeline.ts";

// 558 days (beats 44–108): a road in one-point perspective towards the site of Stadium Merdeka
// on the horizon. The days count down in the sky with the date under them; the stadium is built
// as they go:
//   beat 44      the first drop: the road, 558 days to go (held two beats, then rolling)
//   beat 56      340 days: work begins on the stadium — its outline draws itself (card to beat 70)
//   beats 72–76  the song's kick drops out: the road slows, the outline glows
//   beats 76–88  the days roll to 10; the stands fill in, the roof goes on, the towers rise
//   beat 88      10 days: the stadium is finished, its lights come on (card to beat 97)
//   beats 99–107 the last nine days, one a beat
//   beat 108     0 (the cut, DayZero)

const HZ = 880; // horizon
const VP = 540;
// distance travelled (road units) at beat b: a slow walk, a rush in each roll, a jolt on each of the last beats
const travel = (b: number) => {
  let d = 0.55 * (b - B.road) + 9 * easeInOut(inv(B.roll1, B.m2, b)) + 12 * easeInOut(inv(B.roll2, B.m3, b));
  for (let k = B.last10; k < B.day0; k++) d += 1.1 * easeInOut(inv(k - 0.05, k + 0.35, b));
  return d + 8 * easeIn(inv(B.day0 - 1, B.day0, b));
};
const yOf = (d: number) => HZ + 1040 / (1 + d);
const halfW = (d: number) => 620 / (1 + d);

// Stadium Merdeka from the road: the bowl in three stepped tiers (aisles running up them),
// the roof of the main stand, four light towers, and the glow of the lit field above it all.
// outline: the tiers' edges drawn (work begins); fill: the stands built; towers: rising;
// lights: on (finished).
const TIERS = [
  { y0: -40, y1: 0, w0: 560, w1: 590, fill: "#0b1428" },
  { y0: -96, y1: -40, w0: 470, w1: 540, fill: "#101b33" },
  { y0: -150, y1: -96, w0: 370, w1: 450, fill: "#15223f" },
];
type Build = { outline: number; fill: number; towers: number; lights: number };
const Stadium: React.FC<{ k: number; glow: number; g: Build }> = ({ k, glow, g }) => {
  const lit = g.lights;
  return (
    <g transform={`translate(${VP} ${HZ + 2}) scale(${k})`}>
      {/* the site before anything stands on it */}
      <ellipse cx={0} cy={-4} rx={600} ry={24} fill="#1a2440" opacity={0.6} />
      <ellipse cx={0} cy={-170} rx={600} ry={200} fill="#ffd98c" opacity={(0.16 + 0.16 * glow) * lit} filter="url(#cd-blur)" />
      {/* four light towers behind the stands, rising one after the other */}
      {[-450, -205, 205, 450].map((x, i) => {
        const h = (i === 0 || i === 3 ? 420 : 360) * easeInOut(inv(i * 0.15, i * 0.15 + 0.55, g.towers));
        if (h < 2) return null;
        return (
          <g key={i}>
            <path d={`M ${x - 8} 0 L ${x - 3} ${-h} L ${x + 3} ${-h} L ${x + 8} 0 Z`} fill="#1d2944" />
            <path d={`M ${x - 8} -60 L ${x + 8} ${-h * 0.5} M ${x + 8} -60 L ${x - 8} ${-h * 0.5}`} stroke="#1d2944" strokeWidth={3} />
            <rect x={x - 32} y={-h - 32} width={64} height={36} rx={4} fill="#1c2742" />
            {Array.from({ length: 8 }).map((_, j) => (
              <circle key={j} cx={x - 22 + (j % 4) * 14.5} cy={-h - 22 + Math.floor(j / 4) * 15} r={4.8} fill={lit > 0.5 ? "#fff1c9" : "#2c3858"} />
            ))}
            <circle cx={x} cy={-h - 14} r={70} fill="url(#cd-lamp)" opacity={(0.55 + 0.35 * glow) * lit} />
          </g>
        );
      })}
      {/* the roof over the main stand */}
      <g opacity={clamp(g.fill * 2 - 1)}>
        <path d="M -250 -186 C -130 -218 130 -218 250 -186 L 236 -170 C 120 -196 -120 -196 -236 -170 Z" fill="#1d2944" />
        <path d="M -250 -186 C -130 -218 130 -218 250 -186" fill="none" stroke={C.gold} strokeWidth={2} vectorEffect="non-scaling-stroke" opacity={0.7} />
        {[-200, -100, 0, 100, 200].map((x) => (
          <path key={x} d={`M ${x} ${-190 - (x === 0 ? 12 : Math.abs(x) === 100 ? 9 : 0)} L ${x * 0.97} -150`} stroke="#1a2440" strokeWidth={4} />
        ))}
      </g>
      {/* the bowl: three tiers (filled as they are built), each with a lit edge, aisles up the stands */}
      {TIERS.map((r, i) => {
        const f = clamp(g.fill * 3 - i);
        return (
          <g key={i}>
            <path d={`M ${-r.w0} ${r.y0} L ${r.w0} ${r.y0} L ${r.w1} ${r.y1} L ${-r.w1} ${r.y1} Z`} fill={r.fill} opacity={f} />
            {[0.33, 0.66].map((fr) => (
              <path key={fr} d={`M ${-lerp(r.w0, r.w1, fr)} ${lerp(r.y0, r.y1, fr)} L ${lerp(r.w0, r.w1, fr)} ${lerp(r.y0, r.y1, fr)}`} stroke="#23335a" strokeWidth={1.4} vectorEffect="non-scaling-stroke" opacity={f} />
            ))}
            {/* the outline drawn by the work: each tier's edges, from the middle outwards */}
            {[1, -1].map((side) => (
              <path
                key={side}
                d={`M 0 ${r.y0} L ${side * r.w0} ${r.y0} L ${side * r.w1} ${r.y1}`}
                fill="none"
                stroke={C.gold}
                strokeWidth={2.2}
                vectorEffect="non-scaling-stroke"
                pathLength={1}
                strokeDasharray={`${clamp(g.outline * 3 - i)} 1`}
                opacity={0.9 - 0.22 * i}
              />
            ))}
          </g>
        );
      })}
      {Array.from({ length: 13 }).map((_, i) => {
        const fr = (i - 6) / 6;
        return <path key={i} d={`M ${fr * 360} -150 L ${fr * 585} 0`} stroke="#22325a" strokeWidth={3} opacity={clamp(g.fill * 2 - 0.5)} />;
      })}
      {/* gates along the foot of the wall, lit from inside */}
      {Array.from({ length: 21 }).map((_, i) => {
        const x = -500 + i * 50;
        return <path key={i} d={`M ${x - 11} 0 L ${x - 11} -19 Q ${x} -31 ${x + 11} -19 L ${x + 11} 0 Z`} fill="#ffd98c" opacity={(0.18 + 0.2 * glow) * lit} />;
      })}
    </g>
  );
};

export const Countdown: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  const c = travel(b);
  const g: Build = {
    outline: easeInOut(inv(B.m2, B.m2 + 8, b)),
    fill: easeInOut(inv(B.roll2, B.m3 - 2, b)),
    towers: inv(B.roll2 + 2, B.m3, b),
    lights: clamp(whip((s - at(B.m3)) / 1, 0, 6)),
  };
  // the stadium grows as the road shortens, and rushes at us on the last beat
  const sk = (b < B.m3 ? lerp(0.3, 0.5, easeInOut(inv(B.road, B.m3, b))) : lerp(0.5, 0.82, easeInOut(inv(B.m3, B.day0 - 1, b)))) * (1 + 2.6 * easeIn(inv(B.day0 - 1, B.day0, b)));
  // the counter lands: on the road's first beat, at the end of each roll, on each of the last beats
  const lands = [B.road, B.m2, B.m3, ...Array.from({ length: B.day0 - B.last10 }, (_, i) => B.last10 + i)];
  const landK = lands.reduce((acc, l) => Math.max(acc, s >= at(l) - 0.75 ? Math.exp(-(s - at(l)) / 5) : 0), 0);
  const rolling = (b > B.roll1 && b < B.m2) || (b > B.roll2 && b < B.m3);
  const days = daysAt(b);
  const last = b >= B.last10 - 0.04;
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
  const card = b < B.roll2 ? 0 : 1;
  const m = TEXT.milestones[card];
  const cardFrom = at(card === 0 ? B.m2 : B.m3);
  const cardTo = at(card === 0 ? B.m2Out : B.m3Out);
  const cIn = whip(s - cardFrom, 0.3, 9);
  const cOut = s > cardTo ? easeIn(inv(cardTo, cardTo + 8, s)) : 0;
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
        <Stadium k={sk} glow={landK} g={g} />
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
      {/* the counter, and the date it stands for */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center" }}>
        <div style={{ display: "inline-block", transform: `scale(${1 + (last ? 0.24 : 0.16) * landK}) translateY(${rolling ? -4 : 0}px)`, filter: rolling ? "blur(1.6px)" : "none" }}>
          <Serif size={last ? 300 : 260} gold weight={900} style={{ lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {days}
          </Serif>
        </div>
        <Serif size={36} weight={700} spacing={12} style={{ marginTop: 12 }}>
          {days === 1 ? TEXT.days.one : TEXT.days.en}
        </Serif>
        <Serif size={26} weight={600} spacing={4} color={C.sub} style={{ marginTop: 8 }}>
          {TEXT.days.zh} · {TEXT.days.ms}
        </Serif>
        <Serif size={30} weight={700} spacing={6} gold style={{ marginTop: 18, fontVariantNumeric: "tabular-nums", opacity: 0.85 }}>
          {dateOfDays(days)}
        </Serif>
      </div>
      {/* the milestone */}
      {(card === 0 ? b < B.m2Out + 1 : b < B.m3Out + 1) && s >= cardFrom - 0.75 ? (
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
            {m.date}
          </Serif>
          <Serif size={42} weight={800} style={{ marginTop: 14, whiteSpace: "normal" }}>
            {m.en}
          </Serif>
          <Serif size={34} weight={700} color={C.sub} style={{ marginTop: 14 }}>
            {m.zh}
          </Serif>
          <Serif size={27} weight={600} color={C.faint} style={{ marginTop: 10, whiteSpace: "normal" }}>
            {m.ms}
          </Serif>
        </div>
      ) : null}
      {/* the last beat: the frame fills with light just before the cut */}
      <div style={{ position: "absolute", inset: 0, background: "#fff2d6", opacity: 0.55 * easeIn(inv(B.day0 - 0.5, B.day0, b)) }} />
    </div>
  );
};

// Beat 108: the counter's 0 stamped over the stadium, gone before the date lands at beat 110.
export const DayZero: React.FC = () => {
  const s = useCurrentFrame();
  const t = s - at(B.day0);
  if (t < -0.75 || t > 26) return null;
  const k = whip(t, 0, 8);
  const away = easeIn(inv(14, 26, t));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", opacity: (1 - away) * clamp(k * 1.5) }}>
      <div style={{ display: "inline-block", transform: `scale(${lerp(1.5, 1, k) * lerp(1, 0.6, away)})`, transformOrigin: "50% 30%" }}>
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
