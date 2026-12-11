import React from "react";
import { clamp, easeIn, easeInOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { OTHER, Person, TUNKU, walkPose, walkSpeed } from "../person";
import { Car, camAt, Glow, Palm, Rad, type Shot, View } from "./kit";
import { Chair, Desk, DESK_TOP, SIT, SIT_FLOOR, Sky, Window } from "./sets";

// The war (Wikipedia, "Tunku Abdul Rahman"; "Japanese occupation of Malaya"). The night of
// 8 December 1941, around 9 pm, a telephone call: the Regent has decided to send their father,
// 77 and incapacitated, to Penang; he disagrees and takes his father away on the road (how they
// travelled and where he took him are not in the sources: headlights only, no car model, no
// place). Under the occupation he reluctantly stays on as district officer and, at great risk,
// shelters and feeds men who escaped from the Siam–Burma railway works.
//   180 phone    the telephone rings in the dark; he answers
//   192 road     headlights on a night road; at 196 the song falls quiet; the car stops
//   208 father   he leads his old father away from the headlights into the dark
//   228 office   the occupation, by day: at his desk; a sentry passes the window
//   252 rice     night, the back door: rice for the escapees
//   268 door     he shuts the door

const NIGHT = "#0a0e1a";

// ------------------------------------------------------------------ 180 the telephone
const Telephone: React.FC<{ x: number; y: number; k: number; fill: string; ring: number; lifted: number }> = ({ x, y, k, fill, ring, lifted }) => {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <g transform={`rotate(${ring})`}>
        <ellipse cx={0} cy={-3} rx={16} ry={5} fill={fill} />
        <rect x={-3} y={-50} width={6} height={48} fill={fill} />
        <path d="M -8 -50 L 8 -50 L 12 -62 L -12 -62 Z" fill={fill} />
        {lifted < 0.5 ? <rect x={6} y={-44} width={6} height={22} rx={3} fill={fill} /> : null}
      </g>
    </g>
  );
};

const phone: Shot = (t) => {
  const S = 2.6;
  const hx = 380;
  const hy = 1060;
  const floor = hy + 104 * S;
  const tableTop = hy - 14 * S;
  const ringing = t.lb < 3 ? Math.max(0, Math.sin(t.s * 2.6)) * (Math.floor(t.lb * 2) % 2 === 0 ? 1 : 0) : 0;
  const reach = easeInOut(inv(2.2, 3.2, t.lb));
  const listen = easeInOut(inv(3.2, 4, t.lb));
  const sink = easeInOut(inv(6, 11, t.lb));
  const step = easeInOut(inv(0, 2.2, t.lb));
  return (
    <g>
      <defs>
        <Rad id="wr-moon" color="#9fb6e8" mid={0.3} />
      </defs>
      <View cam={camAt(t.u, [540, 960, 1.0], [520, 940, 1.14])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#0b0f1b" />
        <Window id="wr-win" x={560} y={300} w={360} h={500} frame="#070a12" cols={2} rows={2}>
          <rect x={560} y={300} width={360} height={500} fill="#18223c" />
          <Glow id="wr-moon" x={820} y={420} rx={200} />
          <Palm x={640} y={820} h={360} lean={18} seed={21} fill="#070a12" sway={t.s / 120} />
          <Palm x={860} y={820} h={300} lean={-14} seed={22} fill="#070a12" sway={t.s / 110} />
        </Window>
        {/* moonlight on the floor */}
        <path d={`M 560 800 L 920 800 L 1100 ${floor + 200} L 600 ${floor + 200} Z`} fill="#9fb6e8" opacity={0.06} />
        <rect x={-300} y={floor} width={1700} height={900} fill="#080b14" />
        {/* the side table and the telephone, ringing */}
        <rect x={hx + 50 * S} y={tableTop} width={160} height={10} fill="#070a12" />
        <rect x={hx + 50 * S + 20} y={tableTop} width={8} height={floor - tableTop} fill="#070a12" />
        <rect x={hx + 50 * S + 130} y={tableTop} width={8} height={floor - tableTop} fill="#070a12" />
        <Telephone x={hx + 50 * S + 80} y={tableTop} k={2.2} fill="#070a12" ring={ringing * 5 * Math.sin(t.s * 3.1)} lifted={reach} />
        {ringing > 0
          ? [0, 1, 2].map((i) => <path key={i} d={`M ${hx + 50 * S + 80 + 40 + i * 18} ${tableTop - 120 - i * 10} q 14 18 0 36`} stroke="#f3c978" strokeWidth={4} fill="none" opacity={ringing * (1 - i * 0.25)} />)
          : null}
        <Person
          {...TUNKU}
          x={lerp(hx - 160, hx, step)}
          y={hy}
          s={S}
          hat="none"
          dress="baju"
          lean={6 * listen}
          head={lerp(0, 8, listen) + 22 * sink}
          armN={{ a: lerp(4, 150, reach) - 20 * listen, b: lerp(8, 140, listen) }}
          holdN={reach > 0.5 ? (f) => <rect x={-6} y={-26} width={12} height={40} rx={5} fill={f} /> : undefined}
          armF={{ a: -6, b: 10 }}
          light={[0.9, -0.4]}
          rimW={3.2}
        />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 192 headlights on a night road
const road: Shot = (t) => {
  // full speed, then (after the song falls quiet at beat 196) slowing to a stop at beat 200
  const V = 520;
  const d = clamp(t.lb - 3, 0, 5);
  const travel = V * Math.min(t.lb, 3) + V * (d - (d * d) / 10);
  const out = easeInOut(inv(9, 11, t.lb));
  const carX = 620;
  const gy = 1180;
  const S = 1.1;
  return (
    <g>
      <Sky
        id="wr-sky"
        stops={[
          [0, "#05070f"],
          [0.6, "#0d1426"],
          [1, "#1b2236"],
        ]}
      />
      <View cam={camAt(t.u, [560, 1000, 1.0], [620, 1010, 1.12])}>
        {/* trees passing; they slow and stop with the car */}
        {Array.from({ length: 14 }).map((_, i) => {
          const x = ((i * 170 + travel) % 2380) - 600;
          return <Palm key={i} x={x} y={gy - 40} h={300 + 120 * hash(i * 2.3)} lean={(hash(i) - 0.5) * 50} seed={i + 30} fill="#04060c" sway={t.s / 150} />;
        })}
        <rect x={-300} y={gy - 50} width={1700} height={1000} fill="#05070d" />
        <rect x={-300} y={gy - 4} width={1700} height={4} fill="#2a3040" opacity={0.6} />
        {/* the beam on the road ahead */}
        <path d={`M ${carX} ${gy - 66} L -300 ${gy - 20} L -300 ${gy + 120} Z`} fill="#ffeec4" opacity={0.16} />
        <Car x={carX} y={gy} s={S} fill="#04060b" beam={0.95} wheel={travel * 0.9} tail={0.9} />
        {/* he gets out and goes to the back door */}
        {out > 0 ? <Person {...TUNKU} x={lerp(carX + 160 * S, carX + 300 * S, easeInOut(inv(10, 12, t.lb)))} y={gy - 104 * S * 1.0} s={S * 1.0} hat="none" dress="baju" opacity={clamp(out * 2)} light={[-1, -0.3]} rimW={2.4} /> : null}
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 208 leading his father away
const father: Shot = (t) => {
  const S = 1.9;
  const gy = 1250;
  // a slow step every two beats: a quarter stride a beat
  const ph = Math.max(0, (t.lb - 1) * 0.25);
  const w = walkPose(ph, 34, 8);
  const wo = walkPose(ph + 0.5, 26, 5);
  const x = 860 - ph * walkSpeed(34) * S;
  const dark = easeIn(inv(12, 16, t.lb)) * 0.9;
  return (
    <g>
      <Sky
        id="wr-sky2"
        stops={[
          [0, "#04060c"],
          [1, "#0b1020"],
        ]}
      />
      <View cam={camAt(t.u, [620, 1010, 1.0], [470, 1030, 1.1])}>
        {/* rows of rubber trees in the dark */}
        {Array.from({ length: 18 }).map((_, i) => (
          <rect key={i} x={-260 + i * 92 + 20 * hash(i)} y={240} width={14 + 10 * hash(i * 3)} height={gy - 240} fill="#070a12" opacity={0.85} />
        ))}
        <path d={`M -300 ${gy} L 1500 ${gy} L 1500 2000 L -300 2000 Z`} fill="#06080e" />
        {/* the headlights behind them, on the right: light on the ground, their shadows long ahead */}
        <path d={`M 1400 ${gy - 90} L -300 ${gy - 300} L -300 ${gy + 300} L 1400 ${gy + 40} Z`} fill="#ffeec4" opacity={0.1} />
        <path d={`M ${x - 40} ${gy + 4} L ${x - 760} ${gy - 6} L ${x - 760} ${gy + 22} Z`} fill="#000" opacity={0.55} />
        <path d={`M ${x - 150} ${gy + 4} L ${x - 860} ${gy - 4} L ${x - 860} ${gy + 18} Z`} fill="#000" opacity={0.5} />
        <circle cx={1240} cy={gy - 70} r={26} fill="#fff6d8" />
        <circle cx={1240} cy={gy - 70} r={110} fill="#fff6d8" opacity={0.12} />
        {/* his father: old and bent, a stick in his far hand, a step ahead */}
        <Person
          {...OTHER}
          kind="thin"
          x={x - 120}
          y={gy - 104 * S * 0.92 + 6 - wo.bob * 0.4}
          s={S * 0.92}
          face={-1}
          lean={26}
          head={10}
          hat="songkok"
          dress="baju"
          footN={wo.footN}
          footF={wo.footF}
          armN={{ a: 24, b: 30 }}
          armF={{ a: 34, b: 10 }}
          holdF={(f) => <line x1={0} y1={-4} x2={4} y2={80} stroke={f} strokeWidth={6} strokeLinecap="round" />}
        />
        {/* him, on the near side, holding his father's arm */}
        <Person {...TUNKU} x={x} y={gy - 104 * S - w.bob * 0.4} s={S} face={-1} lean={8} head={12} hat="none" dress="baju" footN={w.footN} footF={w.footF} armN={{ a: 62, b: 26 }} armF={{ a: 14, b: 16 }} light={[1, -0.15]} rimW={3} />
      </View>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={dark} />
    </g>
  );
};

// ------------------------------------------------------------------ 228 the occupation: by day at his desk
const office: Shot = (t) => {
  const S = 2.4;
  const hx = 400;
  const hy = 1120;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  // a sentry passes the window twice; he looks up as it passes
  const pass = (from: number) => inv(from, from + 6, t.lb);
  const p1 = pass(3);
  const p2 = pass(14);
  const sentry = p1 > 0 && p1 < 1 ? p1 : p2 > 0 && p2 < 1 ? p2 : -1;
  const watch = Math.max(Math.sin(p1 * Math.PI), Math.sin(p2 * Math.PI)) * (p1 > 0 && p1 < 1 ? 1 : p2 > 0 && p2 < 1 ? 1 : 0);
  const sign = easeInOut(inv(20, 21, t.lb));
  return (
    <g>
      <View cam={camAt(t.u, [540, 980, 1.0], [560, 990, 1.12])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#2a2016" />
        <Window id="wr-win2" x={100} y={360} w={360} h={500} frame="#140f0a" cols={2} rows={2}>
          <rect x={100} y={360} width={360} height={500} fill="#e9d2a0" />
          <rect x={100} y={700} width={360} height={160} fill="#b9a27a" />
          {sentry >= 0 ? (
            <Person {...OTHER} x={lerp(40, 520, sentry)} y={740} s={1.3} hat="cap" dress="uniform" footN={walkPose(sentry * 3).footN} footF={walkPose(sentry * 3).footF} armN={{ a: 30, b: 40 }} holdN={(f) => <line x1={0} y1={0} x2={0} y2={-150} stroke={f} strokeWidth={5} />} />
          ) : null}
        </Window>
        {/* sunlight through the window across the floor and the desk */}
        <path d={`M 100 860 L 460 860 L 760 ${floor + 300} L 260 ${floor + 300} Z`} fill="#fff0c8" opacity={0.12} />
        <rect x={-300} y={floor} width={1700} height={900} fill="#1a130d" />
        <Desk x0={hx + 34 * S} x1={1010} top={top} floor={floor} fill="#130e09" edge="#f6d9a0" />
        <rect x={hx + 54 * S} y={top - 2} width={120} height={3} fill="#efe6d0" />
        <rect x={820} y={top - 40} width={60} height={40} fill="#130e09" />
        <Chair x={hx} y={hy} s={S} fill="#110c08" />
        <Person
          {...TUNKU}
          {...SIT}
          x={hx}
          y={hy}
          s={S}
          lean={lerp(16, 6, watch)}
          head={lerp(34, -6, watch) + 6 * sign}
          face={1}
          hat="songkok"
          dress="suit"
          armN={{ a: 22, b: 66 + 6 * Math.sin(t.s * 0.8) * (1 - watch) }}
          armF={{ a: 30, b: 58 }}
          holdN={(f) => <rect x={-1.5} y={-16} width={3} height={22} fill={f} transform="rotate(-30)" />}
          light={[-0.9, -0.5]}
          rimW={3.4}
        />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 252 night, the back door: rice for the escapees
// Seen from outside: the back of the house, its door lit by the oil lamp inside; he stands in the
// doorway and bends down to hand rice wrapped in a leaf to the men crouching at the foot of the steps.
const DOOR = { x0: 360, x1: 640, y0: 560, y1: 1150 };
const GROUND = 1330;
const BackOfHouse: React.FC<{ s: number; open: number; lamp?: number }> = ({ s, open, lamp = 1 }) => {
  const w = DOOR.x1 - DOOR.x0;
  const gap = w * open;
  return (
    <g>
      <rect x={-300} y={-300} width={1700} height={2600} fill={NIGHT} />
      {Array.from({ length: 6 }).map((_, i) => (
        <Palm key={i} x={i < 3 ? -160 + i * 120 : 860 + (i - 3) * 150} y={GROUND - 30} h={420 + 90 * hash(i)} lean={(hash(i * 3) - 0.5) * 60} seed={i + 40} fill="#04060c" sway={s / 130} />
      ))}
      {/* the house: a wooden wall on stilts, the roof's edge */}
      <rect x={60} y={380} width={860} height={DOOR.y1 - 380 + 30} fill="#0c0d14" />
      {Array.from({ length: 11 }).map((_, i) => (
        <rect key={i} x={60 + i * 80} y={380} width={3} height={DOOR.y1 - 350} fill="#000" opacity={0.6} />
      ))}
      <path d="M 0 400 L 490 250 L 980 400 L 980 420 L 0 420 Z" fill="#07080d" />
      {[90, 330, 670, 890].map((x) => (
        <rect key={x} x={x} y={DOOR.y1 + 30} width={16} height={GROUND - DOOR.y1 - 30} fill="#07080d" />
      ))}
      {/* the doorway: warm inside, the lamp on the floor */}
      <rect x={DOOR.x0} y={DOOR.y0} width={w} height={DOOR.y1 - DOOR.y0} fill="#140d08" />
      <rect x={DOOR.x0} y={DOOR.y0} width={gap} height={DOOR.y1 - DOOR.y0} fill="#6b4524" opacity={lamp} />
      <rect x={DOOR.x0} y={DOOR.y0} width={gap} height={DOOR.y1 - DOOR.y0} fill="url(#wr-in)" opacity={lamp} />
      <rect x={DOOR.x0 - 16} y={DOOR.y0 - 16} width={w + 32} height={16} fill="#06070b" />
      <rect x={DOOR.x0 - 16} y={DOOR.y0} width={16} height={DOOR.y1 - DOOR.y0} fill="#06070b" />
      <rect x={DOOR.x1} y={DOOR.y0} width={16} height={DOOR.y1 - DOOR.y0} fill="#06070b" />
      {/* the steps down to the ground */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={DOOR.x0 + 20 + i * 18} y={DOOR.y1 + 10 + i * 60} width={w - 40} height={14} fill="#08090e" />
      ))}
      <rect x={-300} y={GROUND} width={1700} height={800} fill="#05070c" />
      {/* the light from the door on the steps and the ground */}
      <path d={`M ${DOOR.x0} ${DOOR.y1} L ${DOOR.x0 + gap} ${DOOR.y1} L ${DOOR.x0 + gap + 360 * open} ${GROUND + 260} L ${DOOR.x0 - 120 * open} ${GROUND + 260} Z`} fill="#ffc877" opacity={0.14 * lamp} />
    </g>
  );
};

const Escapee: React.FC<{ x: number; k: number; reach: number; hold: boolean; stand?: number; seed: number }> = ({ x, k, reach, hold, stand = 0, seed }) => (
  <Person
    {...OTHER}
    kind="thin"
    x={x}
    y={GROUND - lerp(66, 104, stand) * k}
    s={k}
    face={-1}
    lean={lerp(26, 8, stand) - 12 * reach}
    head={-14 * reach + 6 * hash(seed)}
    hat="none"
    dress="shirt"
    legN={stand > 0.5 ? undefined : { a: 75, b: 100 }}
    legF={stand > 0.5 ? undefined : { a: 62, b: 92 }}
    armN={{ a: lerp(36, 120, reach), b: lerp(70, 10, reach) }}
    armF={{ a: 24, b: 60 }}
    holdN={hold ? (f) => <ellipse cx={0} cy={0} rx={15} ry={10} fill="#4f6a3a" stroke={f} strokeWidth={1} /> : undefined}
  />
);

const rice: Shot = (t) => {
  const S = 2.0;
  const give = easeInOut(inv(2, 4, t.lb)) * (1 - easeInOut(inv(6, 7.5, t.lb)));
  const give2 = easeInOut(inv(8, 10, t.lb)) * (1 - easeInOut(inv(12, 13.5, t.lb)));
  const g = Math.max(give, give2);
  const carrying = (t.lb > 1 && t.lb < 4.2) || (t.lb > 7 && t.lb < 10.2);
  return (
    <g>
      <defs>
        <Rad id="wr-in" color="#ffd28a" mid={0.4} />
      </defs>
      <View cam={camAt(t.u, [520, 980, 1.02], [580, 1000, 1.14])}>
        <BackOfHouse s={t.s} open={1} />
        <Escapee x={760} k={1.9} reach={give} hold={t.lb > 4.2} seed={1} />
        <Escapee x={910} k={1.85} reach={give2} hold={t.lb > 10.2} seed={2} />
        <Escapee x={1040} k={1.8} reach={0} hold={false} stand={1} seed={3} />
        {/* him in the doorway, bending down to them */}
        <Person
          {...TUNKU}
          x={560}
          y={DOOR.y1 - 104 * S}
          s={S}
          lean={lerp(4, 34, g)}
          head={lerp(12, 24, g)}
          hat="none"
          dress="baju"
          armN={{ a: lerp(14, 92, g), b: lerp(40, 4, g) }}
          armF={{ a: 4, b: 18 }}
          holdN={carrying ? () => <ellipse cx={0} cy={0} rx={15} ry={10} fill="#4f6a3a" /> : undefined}
          light={[-1, -0.3]}
          rimW={3.2}
        />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 268 he shuts the door
const door: Shot = (t) => {
  const S = 2.0;
  const close = easeIn(inv(2.5, 5.5, t.lb));
  const leave = easeInOut(inv(0, 6, t.lb));
  return (
    <g>
      <defs>
        <Rad id="wr-in" color="#ffd28a" mid={0.4} />
      </defs>
      <View cam={camAt(t.u, [580, 1000, 1.14], [540, 980, 1.0])}>
        <BackOfHouse s={t.s} open={1 - close} />
        {/* the men going into the dark */}
        {[0, 1, 2].map((i) => {
          const ph = Math.max(0, t.lb * 0.5 + i * 0.3);
          const w = walkPose(ph, 40, 10);
          return (
            <g key={i} opacity={1 - leave * 0.85}>
              <Person {...OTHER} kind="thin" x={820 + i * 120 + ph * walkSpeed(40) * 1.6} y={GROUND - 104 * 1.6 - w.bob} s={1.6} lean={10} hat="none" dress="shirt" footN={w.footN} footF={w.footF} armN={{ a: 40, b: 50 }} />
            </g>
          );
        })}
        {/* him, pulling the door to */}
        {close < 0.98 ? <Person {...TUNKU} x={lerp(560, 400, close)} y={DOOR.y1 - 104 * S} s={S} face={lerp(1, -1, easeInOut(inv(1.5, 2.5, t.lb)))} lean={6} head={8} hat="none" dress="baju" armN={{ a: 50, b: 20 }} armF={{ a: 4, b: 18 }} light={[-1, -0.3]} rimW={3.2} opacity={1 - inv(0.7, 0.98, close)} /> : null}
      </View>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.4 * easeInOut(inv(5.5, 8, t.lb))} />
    </g>
  );
};

export const WAR: Record<string, Shot> = { phone, road, father, office, rice, door };
