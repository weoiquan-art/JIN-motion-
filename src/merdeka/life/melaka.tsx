import React from "react";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { OTHER, Person, TUNKU, walkPose } from "../person";
import { camAt, Crowd, Egret, Glow, Palm, Rad, type Shot, Steamer, View } from "./kit";
import { Sea, Sky } from "./sets";

// 1956 (Wikipedia, "Tunku Abdul Rahman"; "1956 in Malaya"; "Malayan Declaration of Independence").
// He sails from Singapore on the Asia on 1 January; leads the delegation into Lancaster House on
// 16 January; on 8 February, his 53rd birthday, signs the agreement with the Colonial Secretary.
// On 20 February 1956 (some accounts: the 21st, see the case notes), on a field in Melaka packed
// with people, he announces independence on 31 August 1957. Then the counter: 558 days to go.
//   436 liner      the liner pulls away from the quay; the delegation at the rail
//   444 stairs     Lancaster House: the grand staircase, him at the front, from below
//   456 pen        the pen touches the paper
//   468 field      Melaka: the field packed with people, the sea beyond
//   476 platform   him on the platform, from below, his hand up
//   488 hands      from behind him: a sea of raised hands
//   500 countdown  the field from far away; "还有 558 天" rolls down to 0

const DAY: [number, string][] = [
  [0, "#3f78b8"],
  [0.55, "#9cc0dc"],
  [1, "#f1e2b8"],
];

// ------------------------------------------------------------------ 436 the liner leaves Singapore
const liner: Shot = (t) => {
  const H = 860;
  const away = easeIn(clamp(t.lb / 8)) * 300 + t.lb * 20;
  const k = 1.25;
  const wl = 1170;
  const shipX = 80 - away;
  const wave = Math.sin(t.s * 0.5);
  return (
    <g>
      <Sky id="ml-sky" stops={DAY} y1={H + 2} />
      <defs>
        <Rad id="ml-sun" color="#fff6d8" mid={0.25} />
      </defs>
      <Glow id="ml-sun" x={900} y={260} rx={420} />
      <View cam={camAt(t.u, [540, 980, 1.0], [470, 1000, 1.1])}>
        {/* the harbour: godowns and cranes on the far side */}
        {Array.from({ length: 7 }).map((_, i) => (
          <rect key={i} x={-260 + i * 240} y={H - 50 - 30 * hash(i)} width={200} height={60 + 30 * hash(i)} fill="#5c6c80" opacity={0.8} />
        ))}
        {[200, 760].map((x) => (
          <path key={x} d={`M ${x} ${H} L ${x} ${H - 260} L ${x + 160} ${H - 300} M ${x} ${H - 240} L ${x + 150} ${H - 290}`} stroke="#5c6c80" strokeWidth={8} fill="none" />
        ))}
        <Sea id="ml-sea" y={H} top="#9fb7c9" bottom="#2b4a66" s={t.s} drift={1} glintX={900} />
        <Steamer x={shipX} y={wl} s={k} fill="#151c28" deck="#f2e3c2" lit={0.1} smoke={t.b * 0.5} smokeC="#c3c6cc" />
        <line x1={shipX - 30 * k} y1={wl - 82 * k} x2={shipX + 1010 * k} y2={wl - 82 * k} stroke="#151c28" strokeWidth={2.5} />
        {/* the delegation at the rail, him in the middle, waving */}
        {[-90, -45, 45, 90].map((dx, i) => (
          <Person key={i} {...OTHER} x={shipX + 600 * k + dx} y={wl - 70 * k - 104 * 0.42} s={0.42} hat={i % 2 ? "songkok" : "none"} dress="suit" armN={{ a: 150 + 12 * Math.sin(t.s * 0.5 + i), b: 10 }} />
        ))}
        <Person {...TUNKU} x={shipX + 600 * k} y={wl - 70 * k - 104 * 0.44} s={0.44} hat="songkok" dress="suit" armN={{ a: 150 + 14 * wave, b: 10 }} light={[0.6, -0.8]} rimW={1.6} />
        {/* the quay in the foreground: the crowd seeing them off */}
        <rect x={-300} y={1360} width={1700} height={700} fill="#1b2230" />
        <Crowd y0={1300} rows={3} s0={1.5} s1={2.2} seed={9} raise={0.8} fill="#0c1018" wave={t.b * 0.5} hats={0.6} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 444 Lancaster House: the staircase
const stairs: Shot = (t) => {
  const S = 1.6;
  const rise = 46; // a step's rise (px), its run 70
  const climbed = Math.max(0, (t.lb - 0.5) * 0.9); // steps climbed
  const ph = climbed / 2;
  const w = walkPose(ph, 40, 18);
  const x = 260 + climbed * 70;
  const y = 1500 - climbed * rise;
  return (
    <g>
      <defs>
        <Rad id="ml-chand" color="#ffe6b0" mid={0.3} />
      </defs>
      <View cam={camAt(t.u, [520, 1020, 1.0], [620, 900, 1.08])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#3a2c1e" />
        {/* columns and a high window */}
        {[60, 980].map((cx) => (
          <rect key={cx} x={cx} y={-300} width={70} height={1800} fill="#2a1f15" />
        ))}
        <rect x={380} y={120} width={300} height={420} fill="#f6e4b8" opacity={0.35} />
        {/* the chandelier */}
        <Glow id="ml-chand" x={540} y={300} rx={420} ry={300} />
        <line x1={540} y1={-300} x2={540} y2={220} stroke="#20180f" strokeWidth={4} />
        {Array.from({ length: 9 }).map((_, i) => (
          <circle key={i} cx={460 + i * 20} cy={250 + 18 * Math.sin((i / 8) * Math.PI)} r={6} fill="#fff1c8" />
        ))}
        {/* the staircase rising to the right */}
        {Array.from({ length: 20 }).map((_, i) => (
          <g key={i}>
            <rect x={-300 + i * 70} y={1500 - i * rise} width={1900} height={rise} fill={i % 2 ? "#2b2017" : "#2f2319"} />
            <rect x={-300 + i * 70} y={1500 - i * rise} width={1900} height={2} fill="#f2d49a" opacity={0.35} />
          </g>
        ))}
        {/* the balustrade */}
        <line x1={-300} y1={1300} x2={1200} y2={1300 - (1500 / 70) * rise} stroke="#1e160e" strokeWidth={10} />
        {Array.from({ length: 22 }).map((_, i) => {
          const bx = -300 + i * 70;
          return <line key={i} x1={bx} y1={1500 - i * rise + 6} x2={bx} y2={1300 - i * rise} stroke="#1e160e" strokeWidth={5} />;
        })}
        {/* the delegation behind him */}
        {[1, 2, 3].map((i) => {
          const c = Math.max(0, climbed - i * 1.4);
          const wi = walkPose(c / 2, 40, 18);
          return <Person key={i} {...OTHER} x={260 + c * 70 - 20 * i} y={1500 - c * rise - 104 * S + 10} s={S} hat={i === 2 ? "none" : "songkok"} dress="suit" footN={wi.footN} footF={wi.footF} armN={wi.armN} armF={wi.armF} />;
        })}
        <Person {...TUNKU} x={x} y={y - 104 * S + 10} s={S} hat="songkok" dress="suit" lean={6} footN={w.footN} footF={w.footF} armN={w.armN} armF={w.armF} light={[0.4, -1]} rimW={2.8} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 456 the pen on the paper
const pen: Shot = (t) => {
  // sixth version, 8 beats: the pen comes down on beat 0.5, signs to beat 5.5, lifts by beat 7
  const sign = inv(0.5, 5.5, t.lb);
  const lift = easeInOut(inv(6, 7, t.lb));
  // the signature: a looping line, drawn as the pen moves
  const pts = Array.from({ length: 60 }, (_, i) => {
    const u = i / 59;
    return [360 + u * 380 + 30 * Math.sin(u * 18), 1010 - 40 * Math.sin(u * 9) * (1 - u * 0.5)] as [number, number];
  });
  const n = Math.max(1, Math.floor(sign * 59));
  const tip = pts[n];
  const d = pts
    .slice(0, n + 1)
    .map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(" ");
  const hx = tip[0] + 30 * lift;
  const hy = tip[1] - 120 * lift;
  // his right hand, the pen's tip on the paper: a closed hand round the pen (its top showing above
  // the knuckles), the index finger down the pen, the wrist and a shirt cuff, the suit sleeve off
  // to the lower right
  const D: [number, number] = [0.808, 0.59]; // the forearm's direction, wrist → elbow
  const N: [number, number] = [-D[1], D[0]];
  const W: [number, number] = [112, -26];
  const at = (u: number, v: number) => `${(W[0] + D[0] * u + N[0] * v).toFixed(1)} ${(W[1] + D[1] * u + N[1] * v).toFixed(1)}`;
  const hand = (fill: string, cuff: string, dx: number, dy: number) => (
    <g transform={`translate(${hx + dx} ${hy + dy}) scale(1.55)`}>
      <line x1={0} y1={0} x2={104} y2={-150} stroke={fill} strokeWidth={8} strokeLinecap="round" />
      <path d={`M ${at(0, -38)} L ${at(700, -70)} L ${at(700, 70)} L ${at(0, 38)} Z`} fill={fill} />
      <path d={`M ${at(26, -44)} L ${at(50, -46)} L ${at(50, 46)} L ${at(26, 44)} Z`} fill={cuff} />
      <ellipse cx={76} cy={-54} rx={58} ry={42} transform="rotate(33 76 -54)" fill={fill} />
      <line x1={50} y1={-64} x2={16} y2={-24} stroke={fill} strokeWidth={24} strokeLinecap="round" />
      <ellipse cx={42} cy={-82} rx={20} ry={12} transform="rotate(-50 42 -82)" fill={fill} />
    </g>
  );
  return (
    <g>
      <defs>
        <Rad id="ml-desk" color="#ffe2a8" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [540, 960, 1.0], [560, 980, 1.12])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#2b1d12" />
        <Glow id="ml-desk" x={540} y={900} rx={800} ry={700} />
        <rect x={180} y={420} width={720} height={960} fill="#efe6cf" />
        {Array.from({ length: 14 }).map((_, i) => (
          <rect key={i} x={240} y={480 + i * 34} width={520 + 80 * hash(i * 2.2)} height={9} fill="#4a463f" opacity={0.6} />
        ))}
        <rect x={350} y={1040} width={420} height={3} fill="#4a463f" opacity={0.6} />
        <path d={d} stroke="#16203a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {hand("#f3c978", "#f3c978", -3, -3)}
        {hand("#07090f", "#2a2e38", 0, 0)}
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 468 Melaka: the field
const Platform: React.FC<{ x: number; y: number; k: number; fill: string }> = ({ x, y, k, fill }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect x={-180} y={-60} width={360} height={60} fill={fill} />
    <rect x={-200} y={-320} width={400} height={20} fill={fill} />
    <rect x={-190} y={-300} width={10} height={240} fill={fill} />
    <rect x={180} y={-300} width={10} height={240} fill={fill} />
  </g>
);
const field: Shot = (t) => {
  const H = 720;
  return (
    <g>
      <Sky id="ml-sky2" stops={DAY} y1={H + 2} />
      <View cam={camAt(t.u, [540, 960, 1.0], [540, 920, 1.12])}>
        <Sea id="ml-sea2" y={H} top="#a9c3d3" bottom="#5d86a6" s={t.s} drift={0.6} glintX={800} n={30} />
        {[-80, 60, 1000, 1140].map((x, i) => (
          <Palm key={x} x={x} y={H + 120} h={420 + 50 * hash(i)} lean={i < 2 ? 16 : -16} seed={i + 90} fill="#142018" sway={t.s / 100} />
        ))}
        {[0, 1].map((i) => (
          <Egret key={i} x={300 + i * 200 + t.b * 6} y={420 + 30 * i} s={0.9} flap={t.b * 0.8 + i * 0.4} color="#f4f6f8" />
        ))}
        <rect x={-300} y={H + 100} width={1700} height={1200} fill="#4f6a3a" />
        <Platform x={540} y={H + 230} k={0.9} fill="#1a1f19" />
        <Person {...TUNKU} x={540} y={H + 230 - 54 - 104 * 0.55} s={0.55} hat="songkok" dress="suit" armN={{ a: 150, b: 10 }} light={[0.6, -0.8]} rimW={1.4} />
        <Crowd y0={H + 260} rows={11} s0={0.45} s1={2.6} seed={13} raise={0.25 + 0.25 * Math.sin(t.b * 0.5)} fill="#0e120d" far="#1c2419" wave={t.b * 0.4} hats={0.65} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 476 on the platform
const platform: Shot = (t) => {
  const S = 3.6;
  const up = easeOut(inv(6.5, 7.2, t.lb)); // the hand goes up with the announcement (caption at 483)
  const talk = Math.sin(t.s * 0.3) * (1 - up);
  return (
    <g>
      <Sky
        id="ml-sky3"
        stops={[
          [0, "#2f66a8"],
          [0.7, "#93bbdc"],
          [1, "#e9e4cc"],
        ]}
      />
      <defs>
        <Rad id="ml-sun3" color="#fff8e0" mid={0.25} />
      </defs>
      <View cam={camAt(t.u, [540, 1000, 1.0], [540, 960, 1.1])}>
        <Glow id="ml-sun3" x={820} y={360} rx={460} />
        {/* the platform's roof edge and a microphone, from below */}
        <rect x={-300} y={180} width={1700} height={50} fill="#101713" />
        <line x1={700} y1={1500} x2={700} y2={830} stroke="#0a0d0b" strokeWidth={10} />
        <rect x={680} y={780} width={40} height={64} rx={14} fill="#0a0d0b" />
        <rect x={-300} y={1500} width={1700} height={600} fill="#101713" />
        <Person {...TUNKU} x={470} y={1500 - 104 * S} s={S} hat="songkok" dress="suit" lean={-4} head={-8} armN={{ a: lerp(40 + 10 * talk, 162, up), b: lerp(40, 4, up) }} armF={{ a: 10, b: 20 }} light={[0.8, -0.6]} rimW={4.4} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 488 a sea of raised hands
const hands: Shot = (t) => {
  // sixth version, 4 beats: the hands go up in steps, a step on each beat
  const raise = clamp((Math.floor(t.lb) + easeOut(clamp((t.lb % 1) / 0.35))) / 3.4);
  return (
    <g>
      <Sky id="ml-sky4" stops={DAY} y1={900} />
      <View cam={camAt(t.u, [540, 980, 1.0], [540, 1000, 1.08])}>
        <Sea id="ml-sea4" y={760} top="#a9c3d3" bottom="#6d93b0" s={t.s} drift={0.6} glintX={800} n={20} />
        <rect x={-300} y={860} width={1700} height={1200} fill="#4f6a3a" />
        <Crowd y0={880} rows={13} s0={0.5} s1={2.4} seed={21} raise={raise} fill="#0e120d" far="#1c2419" wave={t.b * 0.5} hats={0.6} />
        {/* him from behind on the platform, foreground right, his arm up */}
        <rect x={500} y={1640} width={900} height={400} fill="#0a0d0a" />
        <Person {...TUNKU} view="back" x={760} y={1640 - 104 * 3.2 + 60} s={3.2} hat="songkok" dress="suit" armN={{ a: 160, b: 6 }} armF={{ a: 10, b: 8 }} light={[-0.3, -1]} rimW={4} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 500 the counter
const countdown: Shot = (t) => {
  const H = 980;
  const glow = easeIn(inv(4, 8, t.lb));
  return (
    <g>
      <Sky
        id="ml-sky5"
        stops={[
          [0, "#1f3f72"],
          [0.6, "#8fb4d6"],
          [1, "#f6e5b8"],
        ]}
        y1={H + 2}
      />
      <defs>
        <Rad id="ml-sun5" color="#fff4d6" mid={0.25} />
      </defs>
      <View cam={camAt(t.u, [540, 1100, 1.0], [540, 1160, 1.2])}>
        <Glow id="ml-sun5" x={540} y={H - 40} rx={700} ry={420} opacity={0.6 + 0.4 * glow} />
        <Sea id="ml-sea5" y={H} top="#c9d5d8" bottom="#6d93b0" s={t.s} drift={0.5} glintX={540} n={30} />
        <rect x={-300} y={H + 80} width={1700} height={1200} fill="#405a30" />
        <Platform x={540} y={H + 200} k={0.7} fill="#141912" />
        <Person {...TUNKU} x={540} y={H + 200 - 42 - 104 * 0.42} s={0.42} hat="songkok" dress="suit" armN={{ a: 160, b: 6 }} light={[0, -1]} rimW={1.4} />
        <Crowd y0={H + 220} rows={12} s0={0.4} s1={2.6} seed={33} raise={0.7} fill="#0d110c" far="#1a2217" wave={t.b * 0.5} hats={0.6} />
      </View>
    </g>
  );
};

export const MELAKA: Record<string, Shot> = { liner, stairs, pen, field, platform, hands, countdown };
