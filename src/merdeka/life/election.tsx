import React from "react";
import { clamp, easeIn, easeInOut, hash, inv, lerp, mix } from "../../postcode/anim.ts";
import { OTHER, Person, TUNKU, walkPose, walkSpeed } from "../person";
import { Car, camAt, Glow, Palm, Rad, Rain, type Shot, View } from "./kit";
import { Chair, SIT, Sky, Window } from "./sets";

// 1955 (Wikipedia, "Tunku Abdul Rahman", "1955 Malayan general election", "Baling Talks").
// Polling day, 27 July: he drives himself round the Kedah constituencies and on to Kuala Lumpur,
// T.H. Tan beside him, stopping at the polling stations; that night, alone in the Eastern Hotel,
// he listens to the results on the radio until the station goes off the air at 3 am (tagged
// "citation needed": weak). The Alliance wins 51 of 52 seats; he becomes chief minister.
// Baling, 28–29 December: he sits with David Marshall and Tan Cheng Lock, Chin Peng and two others
// opposite; "If you want to have peace in this country, one side must give way"; the next
// morning, within an hour, Chin Peng's group has left. The jungle war goes on until 1960.
//   340 drive   the car from the side: him at the wheel, polling stations going by
//   356 radio   the hotel room: the radio's glow on him; at 368 the station goes off the air
//   372 seats   52 seats, 51 lighting up gold
//   388 school  the English school at Baling, in the rain
//   396 table   the long table side-on, three on each side (at 404 the song falls quiet)
//   412 words   his hand as he speaks
//   420 empty   the same table: the chairs opposite are empty

// ------------------------------------------------------------------ 340 polling day: he drives
const PollingStation: React.FC<{ x: number; y: number; k: number; lit: number }> = ({ x, y, k, lit }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect x={-120} y={-150} width={240} height={150} fill="#0c0d12" />
    <path d="M -150 -150 L 0 -230 L 150 -150 Z" fill="#0c0d12" />
    <rect x={-80} y={-120} width={60} height={70} fill="#ffcf87" opacity={lit} />
    <rect x={20} y={-120} width={60} height={70} fill="#ffcf87" opacity={lit * 0.8} />
    <circle cx={0} cy={-170} r={60} fill="#ffcf87" opacity={0.12 * lit} />
    {/* people waiting to vote */}
    {[-150, -110, -70, 140, 180].map((px, i) => (
      <g key={px}>
        <circle cx={px} cy={-86 - 4 * hash(i)} r={9} fill="#0c0d12" />
        <rect x={px - 10} y={-78} width={20} height={78} rx={7} fill="#0c0d12" />
      </g>
    ))}
  </g>
);

const drive: Shot = (t) => {
  const gy = 1200;
  const S = 2.1;
  const carX = 70;
  const travel = t.lb * 230;
  const dusk = t.u;
  const sky: [number, string][] = [
    [0, mix("#4a5f86", "#1a1d36", dusk)],
    [0.6, mix("#e4a86a", "#8a4f5a", dusk)],
    [1, mix("#f6d29a", "#e08a52", dusk)],
  ];
  // the car faces right (front at carX + 430·S); local x from its front maps to carX + (430 − x)·S
  const X = (lx: number) => carX + (430 - lx) * S;
  const Y = (ly: number) => gy + ly * S;
  return (
    <g>
      <Sky id="el-sky" stops={sky} />
      <View cam={camAt(t.u, [560, 1000, 1.0], [600, 980, 1.1])}>
        {/* the road's edge going by: palms, and a polling station every four beats */}
        {Array.from({ length: 12 }).map((_, i) => {
          const x = ((i * 210 - travel) % 2520 + 2520) % 2520 - 600;
          return <Palm key={i} x={x} y={gy - 70} h={330 + 120 * hash(i * 1.3)} lean={(hash(i) - 0.5) * 50} seed={i + 80} fill="#0b0c12" sway={t.s / 120} />;
        })}
        {Array.from({ length: 4 }).map((_, i) => {
          const x = 1500 + i * 920 - travel;
          return x > -500 && x < 1700 ? <PollingStation key={i} x={x} y={gy - 70} k={1.1} lit={0.4 + 0.6 * dusk} /> : null;
        })}
        <rect x={-300} y={gy - 70} width={1700} height={900} fill="#090a0f" />
        <rect x={-300} y={gy - 4} width={1700} height={4} fill="#c9a36a" opacity={0.25} />
        <Car x={X(0)} y={gy} s={S} fill="#07080c" glass={mix("#8a8fa6", "#3a3f58", dusk)} dir={-1} beam={0.3 + 0.6 * dusk} wheel={-travel * 0.6} tail={0.6 * dusk} />
        {/* through the front window: T.H. Tan beyond him, him at the wheel */}
        <clipPath id="el-glass">
          <path d={`M ${X(138)} ${Y(-96)} C ${X(160)} ${Y(-134)} ${X(190)} ${Y(-140)} ${X(238)} ${Y(-140)} L ${X(238)} ${Y(-96)} Z M ${X(250)} ${Y(-140)} C ${X(300)} ${Y(-140)} ${X(330)} ${Y(-128)} ${X(352)} ${Y(-96)} L ${X(250)} ${Y(-96)} Z`} />
        </clipPath>
        <g clipPath="url(#el-glass)">
          {/* head and shoulders fill the side window (head centre 84 figure units above the hip) */}
          <Person {...OTHER} {...SIT} x={X(170)} y={Y(-55)} s={1.5} hat="none" dress="suit" opacity={0.8} />
          <ellipse cx={X(146)} cy={Y(-92)} rx={6 * S} ry={14 * S} fill="#07080c" />
          <Person {...TUNKU} {...SIT} x={X(198)} y={Y(-53)} s={1.6} hat="songkok" dress="suit" head={-2} armN={{ a: 64, b: 36 }} armF={{ a: 60, b: 40 }} light={[1, -0.4]} rimW={2.8} />
        </g>
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 356 election night: the radio
const radio: Shot = (t) => {
  const S = 2.6;
  const hx = 380;
  const hy = 1100;
  const floor = hy + 58 * S;
  const off = t.lb >= 12 ? 1 : 0;
  const flick = off ? 0.15 + 0.25 * Math.max(0, Math.sin(t.s * 2.3) * Math.sin(t.s * 0.7)) * (1 - inv(12, 15, t.lb)) : 0.9 + 0.1 * Math.sin(t.s * 0.4);
  const lean = off ? lerp(24, 0, easeInOut(inv(12, 14, t.lb))) : lerp(8, 24, easeInOut(inv(0, 6, t.lb)));
  const tableTop = hy - 16 * S;
  return (
    <g>
      <defs>
        <Rad id="el-dial" color="#ffb85c" mid={0.3} />
      </defs>
      <View cam={camAt(t.u, [540, 980, 1.0], [520, 960, 1.14])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#0d0f18" />
        <Window id="el-win" x={100} y={340} w={300} h={460} frame="#07080d" cols={2} rows={3}>
          <rect x={100} y={340} width={300} height={460} fill="#101830" />
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={i} x={110 + hash(i) * 280} y={640 + hash(i * 2) * 140} width={8} height={10} fill="#ffcf87" opacity={0.3 + 0.4 * hash(i * 5)} />
          ))}
        </Window>
        <rect x={-300} y={floor} width={1700} height={900} fill="#090a11" />
        {/* the table and the radio, its dial glowing */}
        <ellipse cx={760} cy={tableTop - 80} rx={620} ry={520} fill="url(#el-dial)" opacity={flick} />
        <rect x={600} y={tableTop} width={360} height={12} fill="#07080d" />
        <rect x={620} y={tableTop} width={10} height={floor - tableTop} fill="#07080d" />
        <rect x={930} y={tableTop} width={10} height={floor - tableTop} fill="#07080d" />
        <rect x={660} y={tableTop - 170} width={220} height={170} rx={30} fill="#07080d" />
        <rect x={690} y={tableTop - 140} width={160} height={50} rx={8} fill="#ffc26a" opacity={flick} />
        <circle cx={720} cy={tableTop - 50} r={12} fill="#1b1d26" />
        <circle cx={820} cy={tableTop - 50} r={12} fill="#1b1d26" />
        <Chair x={hx} y={hy} s={S} fill="#07080d" />
        <Person {...TUNKU} {...SIT} x={hx} y={hy} s={S} lean={lean} head={lerp(4, 16, off ? 1 - easeInOut(inv(12, 14, t.lb)) : easeInOut(inv(0, 6, t.lb)))} hat="songkok" dress="suit" armN={{ a: 40, b: 50 }} armF={{ a: 34, b: 60 }} light={[1, -0.2]} rimW={3.2} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 372 51 of 52 seats
const seats: Shot = (t) => {
  const rows = [10, 12, 14, 16];
  const order: { x: number; y: number; k: number }[] = [];
  rows.forEach((n, r) => {
    const R = 300 + r * 70;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / n;
      order.push({ x: 540 + Math.cos(a) * R, y: 900 + Math.sin(a) * R, k: i / n });
    }
  });
  const seq = order.map((p, i) => ({ ...p, i })).sort((a, b) => a.k - b.k);
  const lost = seq.findIndex((p) => p.i === 49); // one seat in the outer row
  const lit = (rank: number) => clamp((t.lb - 0.5 - rank * (7 / 52)) * 3);
  const up = easeInOut(inv(8.5, 10, t.lb));
  return (
    <g>
      <defs>
        <Rad id="el-gold" color="#ffd88a" mid={0.3} />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0c0f1c" />
      <View cam={camAt(t.u, [540, 980, 1.0], [540, 940, 1.1])}>
        <Glow id="el-gold" x={540} y={760} rx={760} ry={560} opacity={0.6 * up + 0.2} />
        {seq.map((p, rank) => {
          const on = rank === lost ? 0 : lit(rank);
          return (
            <g key={p.i}>
              <circle cx={p.x} cy={p.y} r={22} fill="#252a3a" />
              <circle cx={p.x} cy={p.y} r={22 * (0.6 + 0.4 * on)} fill="#f3c978" opacity={on} />
              {on > 0 && on < 1 ? <circle cx={p.x} cy={p.y} r={22 + 30 * on} fill="none" stroke="#ffe7a8" strokeWidth={2} opacity={1 - on} /> : null}
            </g>
          );
        })}
        <Person {...TUNKU} view="back" x={540} y={1330 - 104 * 2.2} s={2.2} hat="songkok" dress="suit" head={-6 * up} armN={{ a: 10, b: 8 }} armF={{ a: 10, b: 8 }} light={[0, -1]} rimW={3.4} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 388 Baling: the school
const School: React.FC<{ fill: string }> = ({ fill }) => (
  <g>
    <rect x={120} y={640} width={840} height={560} fill={fill} />
    <path d="M 80 650 L 540 470 L 1000 650 Z" fill={fill} />
    {Array.from({ length: 7 }).map((_, i) => (
      <g key={i}>
        <path d={`M ${170 + i * 115} 1200 L ${170 + i * 115} 1010 Q ${207 + i * 115} 960 ${245 + i * 115} 1010 L ${245 + i * 115} 1200 Z`} fill="#0b0d10" />
        <rect x={175 + i * 115} y={720} width={60} height={160} fill="#c9b98c" opacity={0.35} />
      </g>
    ))}
    <rect x={120} y={920} width={840} height={14} fill="#0b0d10" />
  </g>
);
const school: Shot = (t) => {
  const S = 1.3;
  const ph = Math.max(0, (t.lb - 0.5) * 0.5);
  const w = walkPose(ph);
  const x = 300 + ph * walkSpeed() * S;
  return (
    <g>
      <Sky
        id="el-sky2"
        stops={[
          [0, "#3d4650"],
          [1, "#8a9496"],
        ]}
      />
      <View cam={camAt(t.u, [540, 980, 1.0], [600, 1000, 1.1])}>
        <path d="M -300 760 C 0 620 200 560 420 600 C 640 640 800 540 1100 580 L 1400 620 L 1400 800 L -300 800 Z" fill="#4d5a55" opacity={0.8} />
        <School fill="#2d3236" />
        <rect x={-300} y={1200} width={1700} height={800} fill="#1f2326" />
        {/* police at the door */}
        {[480, 600].map((px) => (
          <Person key={px} {...OTHER} x={px} y={1200 - 104 * S * 0.95} s={S * 0.95} face={px < 540 ? 1 : -1} hat="cap" dress="uniform" armN={{ a: 10, b: 30 }} holdN={(f) => <line x1={0} y1={0} x2={0} y2={-120} stroke={f} strokeWidth={4} />} />
        ))}
        {/* David Marshall and Tan Cheng Lock beside him (dark), him a step ahead */}
        {[-70, -140].map((dx, i) => (
          <Person key={i} {...OTHER} x={x + dx} y={1260 - 104 * S - w.bob} s={S} hat="none" dress="suit" footN={walkPose(ph + 0.15 * (i + 1)).footN} footF={walkPose(ph + 0.15 * (i + 1)).footF} armN={{ a: 8, b: 10 }} />
        ))}
        <Person {...TUNKU} x={x} y={1260 - 104 * S - w.bob} s={S} hat="songkok" dress="suit" footN={w.footN} footF={w.footF} armN={w.armN} armF={w.armF} light={[1, -0.5]} rimW={2.4} />
        <Rain s={t.s} x={-300} y={0} w={1700} h={1900} n={140} a={0.32} speed={50} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 396 the table; 420 empty chairs
const TableRoom: React.FC<{ s: number; grey?: number }> = ({ s, grey = 0 }) => (
  <g>
    <rect x={-300} y={-300} width={1700} height={2600} fill={mix("#191b1f", "#24272c", grey)} />
    <Window id="el-win2" x={360} y={360} w={360} h={420} frame="#0b0c0f" cols={3} rows={2}>
      <rect x={360} y={360} width={360} height={420} fill={mix("#59646a", "#8a9599", grey)} />
      <Rain s={s} x={360} y={360} w={360} h={420} n={40} a={0.4} />
    </Window>
    <rect x={-300} y={1290} width={1700} height={900} fill="#0f1013" />
    {/* the long table, end on: a slab between the two sides */}
    <rect x={330} y={1030} width={420} height={18} fill="#0b0c0f" />
    <rect x={350} y={1048} width={380} height={250} fill="#0b0c0f" opacity={0.85} />
  </g>
);
const SIDE_HY = 1290 - 58 * 2.0;
const sideL = [180, 250];
const table: Shot = (t) => {
  const S = 2.0;
  const talk = Math.sin(t.s * 0.3);
  return (
    <g>
      <View cam={camAt(t.u, [540, 1000, 1.0], [540, 990, 1.06])}>
        <TableRoom s={t.s} />
        {/* the far chair on each side, then the near: three a side, overlapping */}
        {[0, 1].map((i) => (
          <Person key={`l${i}`} {...OTHER} {...SIT} x={sideL[0] - 60 + i * 40} y={SIDE_HY - 10 - i * 4} s={S * 0.92} hat="none" dress="suit" lean={6} opacity={0.9} />
        ))}
        {[0, 1].map((i) => (
          <Person key={`r${i}`} {...OTHER} {...SIT} x={900 - i * 40} y={SIDE_HY - 10 - i * 4} s={S * 0.92} face={-1} hat="none" dress="shirt" lean={6} opacity={0.9} />
        ))}
        <Person {...OTHER} {...SIT} x={830} y={SIDE_HY} s={S} face={-1} hat="none" dress="shirt" lean={10} head={6} armN={{ a: 40 + 10 * talk, b: 50 }} />
        <Person {...TUNKU} {...SIT} x={sideL[1]} y={SIDE_HY} s={S} hat="songkok" dress="suit" lean={12} head={6} armN={{ a: 40, b: 50 }} light={[1, -0.3]} rimW={3} />
      </View>
    </g>
  );
};

const words: Shot = (t) => {
  const S = 2.8;
  // the hand: open, out, and down on "give way"
  const beat = (b0: number) => Math.sin(clamp((t.lb - b0) / 1.5) * Math.PI);
  const g = Math.max(beat(0.5), beat(4.5)) * (t.lb > 0.5 ? 1 : 0);
  const hy = 1290 - 58 * S;
  const top = hy - 23 * S;
  return (
    <g>
      <View cam={camAt(t.u, [520, 960, 1.0], [540, 940, 1.06])}>
        <TableRoom s={t.s} />
        <rect x={-300} y={-300} width={1700} height={2600} fill="#000" opacity={0.25} />
        {/* his end of the table: papers, a glass of water */}
        <rect x={330 + 34 * S} y={top} width={700} height={16} fill="#0b0c0f" />
        <rect x={330 + 34 * S} y={top} width={700} height={2} fill="#cfd6d8" opacity={0.4} />
        <rect x={330 + 50 * S} y={top - 3} width={110} height={4} fill="#d9dcd6" opacity={0.8} />
        <rect x={760} y={top - 44} width={26} height={44} fill="#9fb0b6" opacity={0.35} />
        <Person {...TUNKU} {...SIT} x={330} y={hy} s={S} hat="songkok" dress="suit" lean={lerp(14, 24, g)} head={lerp(4, 10, g)} armN={{ a: lerp(40, 80, g), b: lerp(50, 10, g) }} armF={{ a: 30, b: 60 }} light={[1, -0.3]} rimW={3.6} />
        {/* across the table, the edge of a shoulder, out of focus */}
        <ellipse cx={1060} cy={980} rx={150} ry={240} fill="#050608" opacity={0.9} />
      </View>
    </g>
  );
};

const empty: Shot = (t) => {
  const S = 2.0;
  const stand = easeInOut(inv(8, 10, t.lb));
  const dim = easeIn(inv(11, 16, t.lb));
  return (
    <g>
      <View cam={camAt(t.u, [540, 1000, 1.06], [540, 1000, 1.0])}>
        <TableRoom s={t.s} grey={1} />
        {/* the chairs opposite, pushed back and empty */}
        {[0, 1, 2].map((i) => (
          <g key={i} opacity={i === 2 ? 1 : 0.85}>
            <Chair x={900 - i * 40 + (i === 2 ? -70 : 0) + 30} y={SIDE_HY - 10 - i * 4 + (i === 2 ? 14 : 0)} s={S * (i === 2 ? 1 : 0.92)} fill="#0b0c0f" dir={-1} />
          </g>
        ))}
        {[0, 1].map((i) => (
          <Person key={`l${i}`} {...OTHER} {...SIT} x={sideL[0] - 60 + i * 40} y={SIDE_HY - 10 - i * 4} s={S * 0.92} hat="none" dress="suit" lean={6} opacity={0.9} />
        ))}
        {stand > 0 ? (
          <Person {...TUNKU} x={sideL[1] + 20 * stand} y={lerp(SIDE_HY, 1290 - 104 * S, stand)} s={S} legN={stand > 0.6 ? undefined : SIT.legN} legF={stand > 0.6 ? undefined : SIT.legF} hat="songkok" dress="suit" lean={lerp(12, 2, stand)} head={8} armN={{ a: 6, b: 10 }} light={[1, -0.3]} rimW={3} />
        ) : (
          <Person {...TUNKU} {...SIT} x={sideL[1]} y={SIDE_HY} s={S} hat="songkok" dress="suit" lean={12} head={10} armN={{ a: 40, b: 50 }} light={[1, -0.3]} rimW={3} />
        )}
      </View>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.5 * dim} />
    </g>
  );
};

export const ELECTION: Record<string, Shot> = { drive, radio, seats, school, table, words, empty };
