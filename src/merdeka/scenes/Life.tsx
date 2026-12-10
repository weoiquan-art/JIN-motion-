import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp, mix, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Body, BODY_X, FLOOR, hemOf, HIP_Y, Leg, makeGait, SHADOW } from "../figure";
import { Land, Serif } from "../parts";
import { C } from "../style.ts";
import { B, CARDS, dateOfDays, daysAt, YEARS, yearAt, yearRolling } from "../timeline.ts";

// His life (beats 24–108), fourth version. JIN: the lead-in should be about what the Father of
// Independence went through and what held him back, not the stadium. The drawn Tunku (the man
// who walks onto the stage at beat 124, here a silhouette with only the gold rim light, so one
// figure can stand for fifty years) walks from right to left through his times, the camera
// tracking him side-on; the year runs at the top, one card at a time under it.
//   24     1903, Alor Setar: paddy, a palace roof, a far hill under the moon (he is not there yet)
//   40–43  the song's kick drops out: the camera glides left and finds him standing, head bowed
//   44     the first drop: his first step (the heel on the beat), head up; Cambridge
//   52     Kedah again, a district officer · 60 London, to qualify for the Bar
//   68     war: he stops, head down; 72–75 (the kick drops out) the occupation, searchlights
//   76     he walks on: a lawyer at last · 82 UMNO · 88 the Alliance, 51 of 52 seats
//   94     the jungle, rain: the peace talks fail; he stops, head down
//   100    he walks on: the treaty, Melaka; 102 the counter turns to the days, 558 … 3, 2, 1;
//          he walks out of the picture on the left before the 0 (DayZero, beat 108)
// The sets are silhouettes against a sky whose glow changes with the era; each slides in from
// the left as he walks into it and drifts at a twelfth of his pace. The ground runs at his pace
// and holds his reflection.

const GY = 1540; // the ground line
const K = 0.44; // his scale (the figure is drawn in the side shot's source pixels)
const HERO_X = 650; // his hip on screen while the camera follows
const CARD_Y = 520;
const FAR = "#0e1629";
const MID = "#080d1a";
const NEAR = "#04070f";
const LIT = "#ffd98c";

// ------------------------------------------------------------------ his walk and the camera
const SEGS = [
  { from: B.road - 1, to: B.war }, // the heel strikes on the drop; he stops on the war
  { from: B.bar - 1, to: B.baling }, // on again with the bass; he stops on the failed talks
  { from: B.treaty - 1, to: B.day0 + 8 }, // on again, out of the picture
];
const GAIT = makeGait(0, SEGS);
const walkEnv = (b: number) => {
  for (const { from, to } of SEGS) if (b >= from && b < to) return easeInOut(clamp(b - from)) * easeInOut(clamp(to - b));
  return 0;
};
// head (degrees, negative looks down): bowed when found, up on the first step, down at each stop
const NOD: [number, number][] = [
  [B.find, -8],
  [B.road - 0.4, -8],
  [B.road + 0.4, 0],
  [B.war + 0.4, 0],
  [B.war + 2, -14],
  [B.bar - 1, -14],
  [B.bar, 3],
  [B.bar + 2, 0],
  [B.baling + 0.4, 0],
  [B.baling + 2, -14],
  [B.treaty - 1, -14],
  [B.treaty, 3],
];
const nodAt = (b: number) => {
  if (b <= NOD[0][0]) return NOD[0][1];
  for (let i = 1; i < NOD.length; i++) if (b < NOD[i][0]) return lerp(NOD[i - 1][1], NOD[i][1], easeInOut(inv(NOD[i - 1][0], NOD[i][0], b)));
  return NOD[NOD.length - 1][1];
};
// the camera (his hip's x in the side shot's pixels): still on 1903 before he is found, a glide
// left onto him over the kick-out, then following a little behind; it lets him go at the end
const START = 2000;
const track = (b: number) => {
  let x = 0;
  for (let i = 0; i < 6; i++) x += GAIT.hip(b - i * 0.1)[0];
  return x / 6;
};
const HOLD = track(B.treaty + 1.5);
const camX = (b: number) => {
  if (b <= B.find) return START + (B.find - b) * 12;
  let x = track(b);
  if (b < B.road + 0.5) x = lerp(START, x, easeInOut(inv(B.find, B.road + 0.5, b)));
  if (b > B.treaty) x = lerp(x, HOLD, easeInOut(inv(B.treaty, B.treaty + 3, b)));
  return x;
};

const Hero: React.FC<{ b: number; cam: number }> = ({ b, cam }) => {
  const hip = GAIT.hip(b);
  const sx = HERO_X + (hip[0] - cam) * K;
  if (sx < -200 || sx > 1300) return null;
  const f0 = GAIT.foot(0, b);
  const f1 = GAIT.foot(1, b);
  const { hemFront, hemBack } = hemOf(hip, f0, f1);
  const nod = nodAt(b);
  const env = walkEnv(b);
  return (
    <g transform={`translate(${HERO_X - cam * K} ${GY - FLOOR * K}) scale(${K})`}>
      {[f0, f1].map((f, i) => (
        <ellipse key={i} cx={f.x - 56} cy={FLOOR + 3} rx={100 * (1 - (FLOOR - 42 - f.y) / 160)} ry={8} fill="#000" opacity={0.5 * (1 - (FLOOR - 42 - f.y) / 90)} />
      ))}
      <Leg h={hip} f={f1} near={false} on={1} tone={SHADOW} />
      <Leg h={hip} f={f0} near on={1} tone={SHADOW} />
      <Body
        dx={hip[0] - BODY_X}
        dy={hip[1] - HIP_Y}
        lean={-2 * env - 3 * clamp(-nod / 14)}
        hemFront={hemFront}
        hemBack={hemBack}
        breath={0}
        swing={-9 * Math.cos(Math.PI * b) * env}
        tone={SHADOW}
        scroll={false}
        nod={nod}
      />
    </g>
  );
};

// ------------------------------------------------------------------ the eras
type Era = { from: number; horizon: string; glow: string; glowA: number; water: number; draw: (ox: number, s: number, b: number) => React.ReactNode };
const rim = (o = 0.35, w = 2) => ({ stroke: C.gold, strokeWidth: w, fill: "none", opacity: o, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });

const palm = (x: number, h: number, lean: number, k: number) => {
  const tx = x + lean;
  const ty = GY - h;
  const fronds = [-160, -128, -96, -62, -28, 8, 36].map((a, i) => {
    const r = 100 + 22 * hash(k * 7 + i);
    const rad = (a * Math.PI) / 180;
    const ex = tx + Math.cos(rad) * r;
    const ey = ty + Math.sin(rad) * r * 0.45 + 46;
    return `M ${tx} ${ty} Q ${tx + Math.cos(rad) * r * 0.55} ${ty + Math.sin(rad) * r * 0.5 - 16} ${ex} ${ey}`;
  });
  return (
    <g key={`palm${k}`}>
      <path d={`M ${x - 8} ${GY} Q ${x + lean * 0.15} ${GY - h * 0.55} ${tx - 3} ${ty} L ${tx + 3} ${ty} Q ${x + lean * 0.15 + 12} ${GY - h * 0.55} ${x + 8} ${GY} Z`} fill={MID} />
      {fronds.map((d, i) => (
        <path key={i} d={d} stroke={MID} strokeWidth={10} fill="none" strokeLinecap="round" />
      ))}
      <path d={fronds[1]} {...rim(0.3)} />
      <path d={fronds[4]} {...rim(0.25)} />
    </g>
  );
};

// 1903: Kedah's paddy plain at night, a palace on its posts (a long Malay roof with crossed
// gable ends, no particular building: Alor Setar's landmarks that stand today are later), palms,
// a far hill under the moon
const kedah1903 = (ox: number) => {
  const x = 90;
  const w = 380;
  const fl = GY - 64;
  const wall = GY - 150;
  const ridge = GY - 290;
  return (
    <g transform={`translate(${ox} 0)`}>
      <circle cx={890} cy={GY - 600} r={150} fill="url(#lf-moon)" />
      <circle cx={890} cy={GY - 600} r={40} fill="#f1e4c2" opacity={0.92} />
      <path d={`M 300 ${GY} L 470 ${GY - 150} L 610 ${GY - 250} L 690 ${GY - 300} L 760 ${GY - 284} L 900 ${GY - 196} L 1160 ${GY - 80} L 1260 ${GY} Z`} fill={FAR} />
      <path d={`M 300 ${GY} L 470 ${GY - 150} L 610 ${GY - 250} L 690 ${GY - 300} L 760 ${GY - 284} L 900 ${GY - 196} L 1160 ${GY - 80}`} {...rim(0.22)} />
      {/* the istana */}
      <g>
        {Array.from({ length: 9 }).map((_, i) => (
          <rect key={i} x={x + 8 + (i * (w - 26)) / 8} y={fl} width={10} height={GY - fl} fill={MID} />
        ))}
        <path d={`M ${x - 70} ${GY} L ${x} ${fl + 6} L ${x + 14} ${fl + 6} L ${x - 50} ${GY} Z`} fill={MID} />
        <rect x={x} y={wall} width={w} height={fl - wall} fill={MID} />
        {Array.from({ length: 6 }).map((_, i) => (
          <rect key={i} x={x + 30 + i * 58} y={wall + 30} width={22} height={34} fill={LIT} opacity={0.4 + 0.25 * hash(i * 3.3)} />
        ))}
        <path d={`M ${x - 30} ${wall + 8} L ${x + w * 0.2} ${ridge} L ${x + w * 0.8} ${ridge} L ${x + w + 30} ${wall + 8} Z`} fill={MID} />
        <path d={`M ${x - 30} ${wall + 8} L ${x + w * 0.2} ${ridge} L ${x + w * 0.8} ${ridge} L ${x + w + 30} ${wall + 8}`} {...rim(0.5)} />
        {[x + w * 0.2, x + w * 0.8].map((cx) => (
          <path key={cx} d={`M ${cx - 18} ${ridge + 14} L ${cx + 18} ${ridge - 34} M ${cx + 18} ${ridge + 14} L ${cx - 18} ${ridge - 34}`} stroke={MID} strokeWidth={8} strokeLinecap="round" />
        ))}
        {[x + w * 0.2, x + w * 0.8].map((cx) => (
          <path key={`r${cx}`} d={`M ${cx - 18} ${ridge + 14} L ${cx + 18} ${ridge - 34} M ${cx + 18} ${ridge + 14} L ${cx - 18} ${ridge - 34}`} {...rim(0.45)} />
        ))}
      </g>
      {palm(560, 330, 40, 1)}
      {palm(1010, 380, -50, 2)}
      {palm(-10, 300, 30, 3)}
    </g>
  );
};

// 1925: Cambridge at dusk: a Gothic chapel with pinnacles and tall lit windows (no particular
// college), a stone bridge, a willow over the river
const cambridge = (ox: number, s: number) => {
  const x0 = 470;
  const x1 = 1010;
  const top = GY - 330;
  const pin = GY - 460;
  const bays = 8;
  return (
    <g transform={`translate(${ox} 0)`}>
      <rect x={x0} y={top} width={x1 - x0} height={GY - top} fill={FAR} />
      {Array.from({ length: bays }).map((_, i) => {
        const bx = x0 + ((i + 0.5) * (x1 - x0)) / bays;
        return <path key={i} d={`M ${bx - 20} ${GY - 60} L ${bx - 20} ${top + 90} Q ${bx} ${top + 40} ${bx + 20} ${top + 90} L ${bx + 20} ${GY - 60} Z`} fill={LIT} opacity={0.2 + 0.1 * Math.sin(s * 0.05 + i)} />;
      })}
      {Array.from({ length: bays + 1 }).map((_, i) => {
        const bx = x0 + (i * (x1 - x0)) / bays;
        const tower = i === 0 || i === bays;
        const h = tower ? pin : top - 30;
        return (
          <g key={i}>
            <rect x={bx - (tower ? 20 : 7)} y={h} width={tower ? 40 : 14} height={GY - h} fill={FAR} />
            <path d={`M ${bx - (tower ? 22 : 9)} ${h} L ${bx} ${h - (tower ? 70 : 34)} L ${bx + (tower ? 22 : 9)} ${h} Z`} fill={FAR} />
            <path d={`M ${bx - (tower ? 22 : 9)} ${h} L ${bx} ${h - (tower ? 70 : 34)} L ${bx + (tower ? 22 : 9)} ${h}`} {...rim(tower ? 0.45 : 0.3)} />
          </g>
        );
      })}
      <path d={`M ${x0} ${top} L ${x1} ${top}`} {...rim(0.4)} />
      {/* the bridge */}
      <path d={`M -40 ${GY - 96} L 400 ${GY - 96} L 400 ${GY} L 340 ${GY} Q 180 ${GY - 150} 20 ${GY} L -40 ${GY} Z`} fill={MID} />
      <path d={`M -40 ${GY - 96} L 400 ${GY - 96}`} {...rim(0.4)} />
      <path d={`M 340 ${GY} Q 180 ${GY - 150} 20 ${GY}`} {...rim(0.2)} />
      {/* a willow */}
      <path d={`M 420 ${GY} L 426 ${GY - 230} L 440 ${GY - 230} L 444 ${GY} Z`} fill={MID} />
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 15) * Math.PI;
        const cx = 432 + Math.cos(a) * 150;
        const len = 150 + 60 * hash(i * 2.7);
        return <path key={i} d={`M 432 ${GY - 250} Q ${cx} ${GY - 330 - 30 * Math.sin(a)} ${cx + 6 * Math.sin(s * 0.04 + i)} ${GY - 330 + len}`} stroke={MID} strokeWidth={14} fill="none" strokeLinecap="round" />;
      })}
    </g>
  );
};

// 1931: Kedah again in the afternoon haze: a district office on posts (a colonial bungalow with
// a verandah and a hipped roof), rubber trees in rows, low hills
const kedah1931 = (ox: number) => {
  const x = 590;
  const w = 380;
  return (
    <g transform={`translate(${ox} 0)`}>
      <path d={`M -60 ${GY} Q 140 ${GY - 150} 360 ${GY - 110} Q 600 ${GY - 70} 820 ${GY - 160} Q 1000 ${GY - 220} 1160 ${GY - 120} L 1160 ${GY} Z`} fill={FAR} />
      <path d={`M -60 ${GY} Q 140 ${GY - 150} 360 ${GY - 110} Q 600 ${GY - 70} 820 ${GY - 160} Q 1000 ${GY - 220} 1160 ${GY - 120}`} {...rim(0.2)} />
      {Array.from({ length: 8 }).map((_, i) => {
        const tx = -20 + i * 70 + 12 * hash(i * 5.1);
        const h = 300 + 60 * hash(i * 1.7);
        return (
          <g key={i}>
            <rect x={tx - 5} y={GY - h} width={10} height={h} fill={MID} />
            <ellipse cx={tx} cy={GY - h} rx={56} ry={40} fill={MID} />
            <ellipse cx={tx - 30} cy={GY - h + 22} rx={40} ry={28} fill={MID} />
            <ellipse cx={tx + 32} cy={GY - h + 18} rx={42} ry={30} fill={MID} />
            <path d={`M ${tx - 50} ${GY - h - 18} Q ${tx} ${GY - h - 52} ${tx + 50} ${GY - h - 14}`} {...rim(0.25)} />
          </g>
        );
      })}
      {/* the district office */}
      {Array.from({ length: 7 }).map((_, i) => (
        <rect key={i} x={x + 6 + (i * (w - 18)) / 6} y={GY - 90} width={12} height={90} fill={MID} />
      ))}
      <rect x={x} y={GY - 200} width={w} height={112} fill={MID} />
      {Array.from({ length: 5 }).map((_, i) => (
        <rect key={i} x={x + 34 + i * 70} y={GY - 176} width={30} height={46} fill={LIT} opacity={0.45} />
      ))}
      <path d={`M ${x - 10} ${GY - 112} L ${x + w + 10} ${GY - 112}`} stroke={MID} strokeWidth={6} />
      {Array.from({ length: 20 }).map((_, i) => (
        <rect key={i} x={x + i * (w / 19)} y={GY - 124} width={4} height={30} fill={MID} />
      ))}
      <path d={`M ${x - 40} ${GY - 196} L ${x + w * 0.28} ${GY - 300} L ${x + w * 0.72} ${GY - 300} L ${x + w + 40} ${GY - 196} Z`} fill={MID} />
      <path d={`M ${x - 40} ${GY - 196} L ${x + w * 0.28} ${GY - 300} L ${x + w * 0.72} ${GY - 300} L ${x + w + 40} ${GY - 196}`} {...rim(0.5)} />
    </g>
  );
};

// 1938: London in the fog: the clock tower (labelled by the card's "London"), roofs and chimney
// pots, gas lamps
const london = (ox: number, s: number) => {
  const bx = 190;
  return (
    <g transform={`translate(${ox} 0)`}>
      {Array.from({ length: 9 }).map((_, i) => {
        const hx = 300 + i * 100;
        const hh = 190 + 40 * hash(i * 4.4);
        return (
          <g key={i}>
            <path d={`M ${hx} ${GY} L ${hx} ${GY - hh} L ${hx + 50} ${GY - hh - 50} L ${hx + 100} ${GY - hh} L ${hx + 100} ${GY} Z`} fill={FAR} />
            <rect x={hx + 64} y={GY - hh - 70} width={16} height={44} fill={FAR} />
            <rect x={hx + 62} y={GY - hh - 76} width={20} height={8} fill={FAR} />
            <path d={`M ${hx} ${GY - hh} L ${hx + 50} ${GY - hh - 50} L ${hx + 100} ${GY - hh}`} {...rim(0.22)} />
            {[0, 1].map((r) => (
              <rect key={r} x={hx + 22 + 36 * ((i + r) % 2)} y={GY - hh + 40 + r * 60} width={20} height={30} fill={LIT} opacity={hash(i * 3 + r) > 0.4 ? 0.4 : 0.08} />
            ))}
          </g>
        );
      })}
      {/* the clock tower */}
      <rect x={bx - 34} y={GY - 560} width={68} height={560} fill={MID} />
      <rect x={bx - 42} y={GY - 640} width={84} height={84} fill={MID} />
      <circle cx={bx} cy={GY - 598} r={28} fill="#f3e6c4" opacity={0.85} />
      <path d={`M ${bx} ${GY - 598} L ${bx} ${GY - 618} M ${bx} ${GY - 598} L ${bx + 13} ${GY - 592}`} stroke={MID} strokeWidth={4} strokeLinecap="round" />
      <path d={`M ${bx - 44} ${GY - 640} L ${bx} ${GY - 760} L ${bx + 44} ${GY - 640} Z`} fill={MID} />
      <path d={`M ${bx - 44} ${GY - 640} L ${bx} ${GY - 760} L ${bx + 44} ${GY - 640} M ${bx - 34} ${GY - 560} L ${bx - 34} ${GY}`} {...rim(0.45)} />
      {/* gas lamps */}
      {[560, 960].map((lx) => (
        <g key={lx}>
          <rect x={lx - 4} y={GY - 210} width={8} height={210} fill={NEAR} />
          <rect x={lx - 13} y={GY - 240} width={26} height={30} fill={NEAR} />
          <circle cx={lx} cy={GY - 226} r={70} fill="url(#lf-lamp)" opacity={0.8} />
        </g>
      ))}
      {/* fog */}
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={((i * 420 + s * 0.6) % 1500) - 200} cy={GY - 120 - i * 70} rx={380} ry={60} fill="url(#lf-fog)" opacity={0.07} />
      ))}
    </g>
  );
};

// 1939–1945: war. Searchlights sweeping a red sky, ruins, smoke and embers
const war = (ox: number, s: number, b: number) => {
  const dark = easeInOut(inv(B.occupied - 0.5, B.occupied + 0.5, b)) * (1 - easeInOut(inv(B.bar - 1, B.bar, b)));
  return (
    <g transform={`translate(${ox} 0)`}>
      {[140, 560, 940].map((x, i) => {
        const a = ((-90 + 24 * Math.sin(s * 0.03 + i * 2.1)) * Math.PI) / 180;
        const L = 1500;
        const ex = x + Math.cos(a) * L;
        const ey = GY + Math.sin(a) * L;
        const px = -Math.sin(a) * 90;
        const py = Math.cos(a) * 90;
        return <path key={i} d={`M ${x - 5} ${GY} L ${ex + px} ${ey + py} L ${ex - px} ${ey - py} L ${x + 5} ${GY} Z`} fill="#fff1d0" opacity={0.07 + 0.05 * dark} filter="url(#lf-soft)" />;
      })}
      <path
        d={`M -40 ${GY} L -40 ${GY - 160} L 30 ${GY - 160} L 50 ${GY - 230} L 90 ${GY - 190} L 120 ${GY - 260} L 170 ${GY - 210} L 170 ${GY - 120} L 260 ${GY - 120} L 290 ${GY - 180} L 330 ${GY - 140} L 330 ${GY} Z`}
        fill={MID}
      />
      <path d={`M 700 ${GY} L 700 ${GY - 200} L 760 ${GY - 250} L 790 ${GY - 210} L 840 ${GY - 290} L 880 ${GY - 220} L 960 ${GY - 230} L 990 ${GY - 160} L 1120 ${GY - 160} L 1120 ${GY} Z`} fill={MID} />
      <path d={`M 700 ${GY - 200} L 760 ${GY - 250} L 790 ${GY - 210} L 840 ${GY - 290} L 880 ${GY - 220} L 960 ${GY - 230} L 990 ${GY - 160}`} {...rim(0.3)} stroke="#ff9a5a" />
      {palm(470, 300, -90, 7)}
      {Array.from({ length: 6 }).map((_, i) => {
        const y = GY - 180 - ((s * 1.3 + i * 140) % 760);
        return <ellipse key={i} cx={760 + 60 * Math.sin(i + s * 0.02) + i * 20} cy={y} rx={130 + i * 10} ry={100} fill="url(#lf-smoke)" opacity={0.45 * clamp((y - (GY - 980)) / 300)} />;
      })}
      {Array.from({ length: 34 }).map((_, i) => {
        const y = GY - ((s * (1.6 + hash(i) * 1.6) + hash(i * 3.1) * 900) % 900);
        const x = (hash(i * 7.7) * 1200 + Math.sin(s * 0.05 + i) * 20) % 1100;
        return <circle key={i} cx={x} cy={y} r={1.5 + 2 * hash(i * 2.2)} fill="#ffb070" opacity={0.7 * clamp((y - (GY - 900)) / 200)} />;
      })}
      <rect x={-200} y={0} width={1500} height={GY} fill="#000" opacity={0.25 * dark} />
    </g>
  );
};

// 1949: a lawyer at last: a colonnade at dawn (no particular court)
const court = (ox: number) => {
  const x0 = 300;
  const x1 = 900;
  const top = GY - 380;
  return (
    <g transform={`translate(${ox} 0)`}>
      <ellipse cx={600} cy={GY - 180} rx={500} ry={330} fill="url(#lf-warm)" opacity={0.2} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x0 - 30 - i * 16} y={GY - 24 - i * 0 + i * 8 - 16} width={x1 - x0 + 60 + i * 32} height={10} fill={FAR} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => {
        const cx = x0 + 30 + (i * (x1 - x0 - 60)) / 5;
        return (
          <g key={i}>
            <rect x={cx - 18} y={top + 70} width={36} height={GY - 40 - (top + 70)} fill={FAR} />
            <rect x={cx - 26} y={top + 60} width={52} height={14} fill={FAR} />
            <path d={`M ${cx - 18} ${top + 74} L ${cx - 18} ${GY - 40}`} {...rim(0.3)} />
          </g>
        );
      })}
      <rect x={x0 - 20} y={top + 16} width={x1 - x0 + 40} height={46} fill={FAR} />
      <path d={`M ${x0 - 30} ${top + 16} L ${(x0 + x1) / 2} ${top - 90} L ${x1 + 30} ${top + 16} Z`} fill={FAR} />
      <path d={`M ${x0 - 30} ${top + 16} L ${(x0 + x1) / 2} ${top - 90} L ${x1 + 30} ${top + 16} L ${x0 - 30} ${top + 16}`} {...rim(0.5)} />
    </g>
  );
};

// a crowd: rows of heads and shoulders; `raise` lifts some arms
const crowd = (rows: number, y0: number, seed: number, raise = 0) =>
  Array.from({ length: rows }).flatMap((_, r) =>
    Array.from({ length: 30 }).map((__, i) => {
      const x = -40 + i * 40 + 18 * hash(seed + r * 31 + i * 1.7) + (r % 2) * 20;
      const y = y0 + r * 46 + 8 * hash(seed + i * 5.3 + r);
      const hr = 15 + 3 * hash(seed + i * 2.9 + r * 7);
      const up = raise * (hash(seed + i * 9.1 + r * 3) > 0.45 ? 1 : 0);
      const fill = r === rows - 1 ? NEAR : MID;
      return (
        <g key={`${r}-${i}`}>
          {up > 0 ? <path d={`M ${x + 14} ${y + 26} L ${x + 22 + 6 * hash(i)} ${y + 26 - 70 * up}`} stroke={fill} strokeWidth={10} strokeLinecap="round" /> : null}
          <circle cx={x} cy={y} r={hr} fill={fill} />
          <path d={`M ${x - 32} ${y + 60} Q ${x - 30} ${y + 18} ${x} ${y + 16} Q ${x + 30} ${y + 18} ${x + 32} ${y + 60} Z`} fill={fill} />
          {r === 0 ? <path d={`M ${x - hr} ${y - 2} A ${hr} ${hr} 0 0 1 ${x + hr} ${y - 2}`} {...rim(0.22)} /> : null}
        </g>
      );
    }),
  );

// 1951: an assembly hall, its windows lit, people in front of it
const hall = (ox: number) => (
  <g transform={`translate(${ox} 0)`}>
    <rect x={120} y={GY - 360} width={860} height={360} fill={FAR} />
    <path d={`M 100 ${GY - 360} L 550 ${GY - 470} L 1000 ${GY - 360} Z`} fill={FAR} />
    <path d={`M 100 ${GY - 360} L 550 ${GY - 470} L 1000 ${GY - 360}`} {...rim(0.45)} />
    {Array.from({ length: 7 }).map((_, i) => {
      const wx = 170 + i * 118;
      return <path key={i} d={`M ${wx} ${GY - 150} L ${wx} ${GY - 270} Q ${wx + 30} ${GY - 310} ${wx + 60} ${GY - 270} L ${wx + 60} ${GY - 150} Z`} fill={LIT} opacity={0.35} />;
    })}
    {crowd(2, GY - 120, 11)}
  </g>
);

// 1955: one Alliance, 51 of 52 seats: a half circle of 52 seats lighting up, people below
const SEATS = (() => {
  const out: { x: number; y: number; a: number }[] = [];
  [10, 12, 14, 16].forEach((n, r) => {
    const R = 118 + r * 38;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / n;
      out.push({ x: 300 + Math.cos(a) * R, y: GY - 300 + Math.sin(a) * R, a });
    }
  });
  out.sort((p, q) => p.a - q.a);
  return out;
})();
const alliance = (ox: number, s: number) => (
  <g transform={`translate(${ox} 0)`}>
    {crowd(2, GY - 120, 23)}
    {SEATS.map((p, i) => {
      const lose = i === SEATS.length - 1; // the one seat the Alliance did not win
      const on = clamp((s - at(B.alliance) - (i / 51) * 22) / 3);
      return <circle key={i} cx={p.x} cy={p.y} r={11} fill={lose ? "#3a4560" : C.gold} opacity={lose ? 0.8 : 0.25 + 0.75 * on} stroke={lose ? C.faint : "none"} strokeWidth={lose ? 1.5 : 0} />;
    })}
  </g>
);

// December 1955: the jungle in the rain (the talks to end the jungle war fail)
const jungle = (ox: number, s: number) => (
  <g transform={`translate(${ox} 0)`}>
    {Array.from({ length: 14 }).map((_, i) => {
      const x = -60 + i * 90 + 30 * hash(i * 3.9);
      const h = 300 + 160 * hash(i * 1.3);
      return (
        <g key={i}>
          <rect x={x - 6} y={GY - h} width={12} height={h} fill={FAR} />
          <circle cx={x} cy={GY - h} r={70 + 40 * hash(i * 8.1)} fill={FAR} />
          <circle cx={x - 50} cy={GY - h + 40} r={50 + 20 * hash(i * 2.6)} fill={FAR} />
          <circle cx={x + 55} cy={GY - h + 30} r={55 + 25 * hash(i * 4.2)} fill={FAR} />
          <path d={`M ${x + 30} ${GY - h + 60} Q ${x + 40} ${GY - h + 160} ${x + 26} ${GY - h + 240}`} stroke={FAR} strokeWidth={4} fill="none" />
        </g>
      );
    })}
    {Array.from({ length: 12 }).map((_, i) => {
      const x = -40 + i * 100 + 40 * hash(i * 6.6);
      return <path key={i} d={`M ${x} ${GY} Q ${x - 60} ${GY - 120} ${x - 110} ${GY - 60} M ${x} ${GY} Q ${x + 50} ${GY - 130} ${x + 110} ${GY - 70} M ${x} ${GY} Q ${x} ${GY - 150} ${x + 10} ${GY - 160}`} stroke={MID} strokeWidth={14} fill="none" strokeLinecap="round" />;
    })}
    {Array.from({ length: 80 }).map((_, i) => {
      const x = ((hash(i * 3.3) * 1300 - s * 7) % 1300 + 1300) % 1300 - 100;
      const y = (hash(i * 5.9) * 1600 + s * 52) % 1600;
      return <path key={`r${i}`} d={`M ${x} ${y} L ${x - 9} ${y + 46}`} stroke="#a9c0d0" strokeWidth={2} opacity={0.22} />;
    })}
  </g>
);

// 1956: a long table (the treaty in London), then the crowd in Melaka, arms going up
const melaka = (ox: number, s: number, b: number) => {
  const table = 1 - easeInOut(inv(B.days - 1, B.days, b));
  const raise = easeOut(inv(B.days, B.days + 1.5, b));
  return (
    <g transform={`translate(${ox} 0)`}>
      <g opacity={table}>
        {/* a lamp hanging over the table */}
        <line x1={320} y1={GY - 560} x2={320} y2={GY - 330} stroke={FAR} strokeWidth={3} />
        <path d={`M ${290} ${GY - 330} L ${350} ${GY - 330} L ${336} ${GY - 352} L ${304} ${GY - 352} Z`} fill={MID} />
        <ellipse cx={320} cy={GY - 210} rx={360} ry={210} fill="url(#lf-warm)" opacity={0.24} />
        {/* five people seated behind the long table, a sheet of paper in front of each */}
        {Array.from({ length: 5 }).map((_, i) => {
          const x = 120 + i * 100;
          const y = GY - 236 + 6 * hash(i * 3.7);
          return (
            <g key={i}>
              <path d={`M ${x - 42} ${GY - 148} Q ${x - 40} ${y + 26} ${x} ${y + 24} Q ${x + 40} ${y + 26} ${x + 42} ${GY - 148} Z`} fill={MID} />
              <circle cx={x} cy={y} r={21} fill={MID} />
              <path d={`M ${x - 21} ${y - 2} A 21 21 0 0 1 ${x + 21} ${y - 2}`} {...rim(0.35)} />
              <rect x={x - 26} y={GY - 155} width={34} height={5} fill={C.cream} opacity={0.55} transform={`rotate(${-4 + 8 * hash(i * 5.1)} ${x - 9} ${GY - 152})`} />
            </g>
          );
        })}
        <rect x={60} y={GY - 150} width={520} height={18} fill={FAR} />
        <path d={`M 60 ${GY - 150} L 580 ${GY - 150}`} {...rim(0.5)} />
        <rect x={80} y={GY - 132} width={10} height={132} fill={FAR} />
        <rect x={550} y={GY - 132} width={10} height={132} fill={FAR} />
      </g>
      <g opacity={1 - table}>
        <ellipse cx={540} cy={GY - 120} rx={780} ry={300} fill="url(#lf-warm)" opacity={0.18 + 0.08 * Math.sin(s * 0.2)} />
        {crowd(3, GY - 150, 41, raise)}
      </g>
    </g>
  );
};

const ERAS: Era[] = [
  { from: B.life, horizon: "#2c2f52", glow: "#d9b27a", glowA: 0.28, water: 1, draw: (ox) => kedah1903(ox) },
  { from: B.road, horizon: "#363d58", glow: "#c9b48a", glowA: 0.3, water: 0.7, draw: (ox, s) => cambridge(ox, s) },
  { from: B.kedah, horizon: "#4a3a2a", glow: "#f0c070", glowA: 0.42, water: 1, draw: (ox) => kedah1931(ox) },
  { from: B.london, horizon: "#373c4c", glow: "#b9aa8a", glowA: 0.26, water: 0.3, draw: (ox, s) => london(ox, s) },
  { from: B.war, horizon: "#4a1a10", glow: "#ff6a3a", glowA: 0.5, water: 0, draw: (ox, s, b) => war(ox, s, b) },
  { from: B.bar, horizon: "#4b3c28", glow: "#ffd28a", glowA: 0.42, water: 0, draw: (ox) => court(ox) },
  { from: B.umno, horizon: "#45372a", glow: "#ffcf86", glowA: 0.4, water: 0, draw: (ox) => hall(ox) },
  { from: B.alliance, horizon: "#4d3b24", glow: "#ffd780", glowA: 0.5, water: 0, draw: (ox, s) => alliance(ox, s) },
  { from: B.baling, horizon: "#13282a", glow: "#5f8f7a", glowA: 0.22, water: 0.8, draw: (ox, s) => jungle(ox, s) },
  { from: B.treaty, horizon: "#5a4222", glow: "#ffd98c", glowA: 0.6, water: 0, draw: (ox, s, b) => melaka(ox, s, b) },
];
// each era fades in over the beat around its card (the first is there from the start)
const eraW = (i: number, b: number) => (i === 0 ? 1 : clamp(b - (ERAS[i].from - 0.5))) * (i + 1 < ERAS.length ? 1 - clamp(b - (ERAS[i + 1].from - 0.5)) : 1);

// ------------------------------------------------------------------ the counter and the cards
const LANDS = [...YEARS.slice(1).map((y) => y.at), B.days, ...Array.from({ length: B.day0 - B.tick }, (_, i) => B.tick + i)];
const Counter: React.FC<{ s: number; b: number }> = ({ s, b }) => {
  const landK = LANDS.reduce((acc, l) => Math.max(acc, s >= at(l) - 0.75 ? Math.exp(-(s - at(l)) / 5) : 0), 0);
  const daysOn = b >= B.days;
  // the year lands with the scene (beat 24), the days replace it (beat 102)
  const flip = whip(s - at(daysOn ? B.days : B.life), 0, 8);
  const rolling = daysOn ? b >= B.roll && b < B.tick : yearRolling(b);
  const value = daysOn ? daysAt(b) : yearAt(b);
  const last = b >= B.tick;
  // the days take a little less room than the year, so the last card keeps its space below them
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: daysOn ? 104 : 130, textAlign: "center" }}>
      <div style={{ display: "inline-block", transform: `scale(${(1 + (last ? 0.24 : 0.14) * landK) * lerp(1.3, 1, flip)}) translateY(${rolling ? -4 : 0}px)`, filter: rolling ? "blur(1.6px)" : "none", opacity: clamp(flip * 1.4) }}>
        <Serif size={daysOn ? (last ? 230 : 200) : 220} gold weight={900} style={{ lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {value}
        </Serif>
      </div>
      {daysOn ? (
        <div style={{ opacity: clamp(flip * 1.4) }}>
          <Serif size={30} weight={700} spacing={12} style={{ marginTop: 6 }}>
            {value === 1 ? TEXT.days.one : TEXT.days.en}
          </Serif>
          <Serif size={22} weight={600} spacing={4} color={C.sub} style={{ marginTop: 4 }}>
            {TEXT.days.zh} · {TEXT.days.ms}
          </Serif>
          <Serif size={26} weight={700} spacing={6} gold style={{ marginTop: 8, fontVariantNumeric: "tabular-nums", opacity: 0.85 }}>
            {dateOfDays(value)}
          </Serif>
        </div>
      ) : (
        <div style={{ width: 120, height: 3, margin: "14px auto 0", background: C.gold, opacity: 0.5 * clamp(flip * 1.4) }} />
      )}
    </div>
  );
};

const Card: React.FC<{ k: number; s: number }> = ({ k, s }) => {
  const from = at(CARDS[k]);
  const to = k + 1 < CARDS.length ? at(CARDS[k + 1]) - 7 : at(B.day0) + 2;
  const c = TEXT.life[k];
  const split = Array.isArray(c.zh);
  // the war card: its second line comes with the occupation
  const later = split ? clamp(whip(s - at(B.occupied), 0.25, 9) * 1.2) : 1;
  const part = (v: string | string[], i: number) => (Array.isArray(v) ? v[i] : i === 0 ? v : "");
  return (
    <Land s={s} from={from} to={to} x={540} y={CARD_Y}>
      <div style={{ width: 980 }}>
        {c.en.map((l, i) => (
          <Serif key={i} size={58} weight={800} gold={i === 0} style={{ lineHeight: 1.18, opacity: split && i > 0 ? later : 1, transform: split && i > 0 ? `translateY(${(1 - later) * 18}px)` : undefined }}>
            {l}
          </Serif>
        ))}
        <Serif size={34} weight={700} color={C.sub} style={{ marginTop: 18, whiteSpace: "normal" }}>
          {part(c.zh, 0)}
          {split ? <span style={{ opacity: later }}>{part(c.zh, 1)}</span> : null}
        </Serif>
        <Serif size={25} weight={600} color={C.faint} style={{ marginTop: 10, whiteSpace: "normal", lineHeight: 1.35, padding: "0 40px" }}>
          {part(c.ms, 0)}
          {split ? <span style={{ opacity: later }}> {part(c.ms, 1)}</span> : null}
        </Serif>
      </div>
    </Land>
  );
};

// ------------------------------------------------------------------ the scene
export const Life: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  const cam = camX(b);
  // in while the hook's words fade out (beats 22–24)
  const enter = easeInOut(inv(at(B.hookOut) + 6, at(B.life) + 4, s));
  const shift = -cam * K; // the ground moves at his pace
  // the sky: the glow of the era (the previous era's mixed in over the beat between them)
  let e = 0;
  while (e + 1 < ERAS.length && b >= ERAS[e + 1].from - 0.5) e++;
  const f = e === 0 ? 1 : clamp(b - (ERAS[e].from - 0.5));
  const prev = ERAS[Math.max(0, e - 1)];
  const cur = ERAS[e];
  const hz = mix(prev.horizon, cur.horizon, f);
  const gl = mix(prev.glow, cur.glow, f);
  const ga = lerp(prev.glowA, cur.glowA, f);
  const water = lerp(prev.water, cur.water, f);
  const warPulse = b >= B.occupied && b < B.bar ? 0.12 * Math.exp(-(b - Math.floor(b)) * 3) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: enter }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="lf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#03060d" />
            <stop offset="45%" stopColor={C.bgCenter} />
            <stop offset="100%" stopColor={hz} />
          </linearGradient>
          <linearGradient id="lf-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a1020" />
            <stop offset="100%" stopColor="#020308" />
          </linearGradient>
          <linearGradient id="lf-fade-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
          <mask id="lf-fade" maskUnits="userSpaceOnUse" x={0} y={GY} width={1080} height={1920 - GY}>
            <rect x={0} y={GY} width={1080} height={420} fill="url(#lf-fade-g)" />
          </mask>
          <radialGradient id="lf-moon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3d6" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#fff3d6" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="lf-lamp" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3cf" stopOpacity={0.8} />
            <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
          </radialGradient>
          {/* soft glows: radial gradients (cheaper to render than a blur over a large area) */}
          {(
            [
              ["lf-glow", gl],
              ["lf-warm", LIT],
              ["lf-smoke", "#120707"],
              ["lf-fog", "#cfd6e6"],
            ] as const
          ).map(([id, c]) => (
            <radialGradient key={id} id={id} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={c} stopOpacity={1} />
              <stop offset="45%" stopColor={c} stopOpacity={0.7} />
              <stop offset="100%" stopColor={c} stopOpacity={0} />
            </radialGradient>
          ))}
          <filter id="lf-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        <rect width={1080} height={GY} fill="url(#lf-sky)" />
        <ellipse cx={540} cy={GY} rx={1000} ry={520} fill="url(#lf-glow)" opacity={ga + warPulse} />
        {ERAS.map((e, i) => {
          const w = eraW(i, b);
          if (w <= 0.001) return null;
          // slides in from the left, then drifts with him at a twelfth of his pace
          const ox = -(cam - camX(Math.max(e.from, B.life))) * K * 0.12 - 70 * (1 - easeOut(clamp(b - (e.from - 0.5))));
          return (
            <g key={i} opacity={w}>
              {e.draw(i === 0 ? ox + 70 * (1 - enter) : ox, s, b)}
            </g>
          );
        })}
        {/* the ground: a lit edge, marks moving at his pace, water in the paddy and by the river */}
        <rect x={0} y={GY} width={1080} height={1920 - GY} fill="url(#lf-ground)" />
        {water > 0.01
          ? [16, 38, 68, 108, 160, 228, 310].map((dy, i) => (
              <path key={i} d={`M -20 ${GY + dy} L 1100 ${GY + dy}`} stroke="#2b3b60" strokeWidth={2 + i * 0.6} strokeDasharray={`${90 + i * 40} ${40 + i * 22}`} strokeDashoffset={-shift * (0.6 + i * 0.12)} opacity={0.5 * water} />
            ))
          : null}
        {Array.from({ length: 26 }).map((_, i) => {
          const span = 1560;
          const x = ((((i * 60 + 40 * hash(i * 1.9) + shift) % span) + span) % span) - 240;
          const y = GY + 6 + 22 * hash(i * 4.7);
          return <path key={i} d={`M ${x} ${y} L ${x + 10 + 14 * hash(i)} ${y}`} stroke="#2a3550" strokeWidth={3} strokeLinecap="round" opacity={0.6} />;
        })}
        <rect x={0} y={GY - 1} width={1080} height={2} fill={C.gold} opacity={0.35} />
        {/* his reflection, then him */}
        <g mask="url(#lf-fade)">
          <g transform={`translate(0 ${2 * GY}) scale(1 -1)`} opacity={0.22}>
            <Hero b={b} cam={cam} />
          </g>
        </g>
        <Hero b={b} cam={cam} />
      </svg>
      {/* a dark plate behind the cards, the year (or the days) above them */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 80, height: 860, background: "radial-gradient(ellipse 72% 58% at 50% 50%, rgba(5,8,17,0.62), rgba(5,8,17,0) 100%)" }} />
      <Counter s={s} b={b} />
      {TEXT.life.map((_, k) => (
        <Card key={k} k={k} s={s} />
      ))}
      {/* the last beat: the frame fills with light just before the cut */}
      <div style={{ position: "absolute", inset: 0, background: "#fff2d6", opacity: 0.55 * easeIn(inv(B.day0 - 0.5, B.day0, b)) }} />
    </div>
  );
};

// Beat 108: the counter's 0 stamped over the empty stage, gone before the date lands at beat 110.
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
