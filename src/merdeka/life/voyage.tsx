import React from "react";
import { clamp, easeIn, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { Person, TUNKU, walkPose, walkSpeed } from "../person";
import { B } from "../timeline.ts";
import { gateGown, lampBooks, lampFace, sub } from "./close";
import { camAt, Egret, Rad, type Shot, View } from "./kit";
import { Chair, Desk, DESK_TOP, DeskLamp, OpenBook, SIT, SIT_FLOOR, Sky, Window } from "./sets";

// 1920–1925: he goes to England at 17 (a state scholarship), struggles with his studies, is sent
// to a private tutor, and leaves Cambridge with a degree in 1925 (Wikipedia, "Tunku Abdul Rahman").
// The gown is an inference; in England he is bare-headed (the songkok comes back in Kedah).
// Seventh version (the new song; the sixth version's lamp was 12 beats, now 8):
//   24 spire  a grey Gothic spire; the camera tilts down the tower to him, small, at its foot
//   32 lamp   a desk under a lamp at night: a book lands on the pile each beat; at 38 his head goes down
//   40 gate   the doors of the college gateway open, he walks out in a gown

// ------------------------------------------------------------------ 24 England: down the spire to him
// A grey Gothic tower and spire under an English sky (no college in particular); the camera tilts
// down the tower and lands on him at its foot, small, his case in his hand, looking up.
const STONE = "#6d717c";
const STONE_HI = "#c9c6bd";
const STONE_DK = "#2b2e37";
const TIP = -1650;
const BASE = -470;
const GROUND = 1300;
const Tower: React.FC = () => {
  const needle = (v: number) => lerp(118, 6, v);
  return (
    <g>
      {/* the needle, its lit face on the left, crockets up its edges, the cross */}
      <path d={`M 422 ${BASE} L 540 ${TIP} L 658 ${BASE} Z`} fill={STONE} />
      <path d={`M 422 ${BASE} L 540 ${TIP} L 506 ${BASE} Z`} fill={STONE_HI} opacity={0.22} />
      {[0.3, 0.56, 0.8].map((v) => (
        <rect key={v} x={540 - needle(v)} y={lerp(BASE, TIP, v) - 4} width={2 * needle(v)} height={8} fill={STONE_DK} opacity={0.45} />
      ))}
      {Array.from({ length: 13 }).map((_, i) => {
        const v = (i + 1) / 14;
        const y = lerp(BASE, TIP, v);
        const h = needle(v);
        return (
          <g key={i}>
            <path d={`M ${540 - h} ${y} l -14 -10 l 10 -12 Z`} fill={STONE} />
            <path d={`M ${540 + h} ${y} l 14 -10 l -10 -12 Z`} fill={STONE} />
          </g>
        );
      })}
      <rect x={537} y={TIP - 70} width={6} height={74} fill={STONE_DK} />
      <rect x={522} y={TIP - 54} width={36} height={6} fill={STONE_DK} />
      {/* a gabled opening low on the needle */}
      <path d={`M 510 ${BASE - 40} L 510 ${BASE - 120} L 540 ${BASE - 160} L 570 ${BASE - 120} L 570 ${BASE - 40} Z`} fill={STONE} />
      <path d={`M 522 ${BASE - 46} L 522 ${BASE - 112} L 540 ${BASE - 136} L 558 ${BASE - 112} L 558 ${BASE - 46} Z`} fill={STONE_DK} />
      {/* the corner pinnacles */}
      {[392, 688].map((x) => (
        <g key={x}>
          <path d={`M ${x - 22} ${BASE + 10} L ${x} ${BASE - 300} L ${x + 22} ${BASE + 10} Z`} fill={STONE} />
          <path d={`M ${x - 22} ${BASE + 10} L ${x} ${BASE - 300} L ${x - 6} ${BASE + 10} Z`} fill={STONE_HI} opacity={0.25} />
        </g>
      ))}
      {/* the parapet with its row of small arches */}
      <rect x={370} y={BASE} width={340} height={54} fill={STONE} />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d={`M ${398 + i * 36} ${BASE + 46} L ${398 + i * 36} ${BASE + 24} Q ${410 + i * 36} ${BASE + 8} ${422 + i * 36} ${BASE + 24} L ${422 + i * 36} ${BASE + 46} Z`} fill={STONE_DK} opacity={0.75} />
      ))}
      {/* the tower, its buttresses stepping out as they go down */}
      <rect x={400} y={BASE + 54} width={280} height={GROUND - BASE - 54} fill={STONE} />
      {[-1, 1].map((side) => {
        const x = side < 0 ? 400 : 680;
        return <path key={side} d={`M ${x} ${BASE + 60} L ${x + side * 26} ${BASE + 120} L ${x + side * 26} 300 L ${x + side * 46} 360 L ${x + side * 46} 900 L ${x + side * 66} 960 L ${x + side * 66} ${GROUND} L ${x} ${GROUND} Z`} fill={side < 0 ? "#7d818b" : STONE} />;
      })}
      <rect x={400} y={BASE + 54} width={8} height={GROUND - BASE - 54} fill={STONE_HI} opacity={0.3} />
      {/* the belfry: two tall lancets with louvres */}
      {[455, 565].map((x) => (
        <g key={x}>
          <path d={`M ${x} ${BASE + 420} L ${x} ${BASE + 170} Q ${x + 30} ${BASE + 110} ${x + 60} ${BASE + 170} L ${x + 60} ${BASE + 420} Z`} fill={STONE_DK} />
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} x={x + 4} y={BASE + 190 + i * 32} width={52} height={6} fill={STONE} opacity={0.7} />
          ))}
        </g>
      ))}
      {/* the clock */}
      <circle cx={540} cy={BASE + 560} r={72} fill={STONE_DK} />
      <circle cx={540} cy={BASE + 560} r={62} fill="#e1dccd" />
      <line x1={540} y1={BASE + 560} x2={540} y2={BASE + 514} stroke={STONE_DK} strokeWidth={6} strokeLinecap="round" />
      <line x1={540} y1={BASE + 560} x2={574} y2={BASE + 574} stroke={STONE_DK} strokeWidth={6} strokeLinecap="round" />
      {/* the great window */}
      <path d="M 452 830 L 452 420 Q 540 270 628 420 L 628 830 Z" fill={STONE_DK} />
      <path d="M 496 830 L 496 410 M 540 830 L 540 372 M 584 830 L 584 410 M 452 620 L 628 620" stroke={STONE} strokeWidth={6} fill="none" />
      {/* the door */}
      <path d={`M 494 ${GROUND} L 494 1180 Q 540 1100 586 1180 L 586 ${GROUND} Z`} fill={STONE_DK} />
    </g>
  );
};
/** The low ranges of the college either side of the tower. */
const Ranges: React.FC = () => (
  <g>
    {[
      [-420, 360],
      [720, 1500],
    ].map(([x0, x1]) => (
      <g key={x0}>
        <rect x={x0} y={880} width={x1 - x0} height={GROUND - 880} fill="#5d616b" />
        {Array.from({ length: Math.floor((x1 - x0) / 60) }).map((_, i) => (
          <rect key={i} x={x0 + 8 + i * 60} y={856} width={34} height={28} fill="#5d616b" />
        ))}
        {Array.from({ length: Math.floor((x1 - x0) / 120) }).map((_, i) => (
          <path key={`w${i}`} d={`M ${x0 + 40 + i * 120} 1180 L ${x0 + 40 + i * 120} 1000 Q ${x0 + 64 + i * 120} 960 ${x0 + 88 + i * 120} 1000 L ${x0 + 88 + i * 120} 1180 Z`} fill="#33363f" />
        ))}
      </g>
    ))}
  </g>
);
const spire: Shot = (t) => {
  // the tilt down takes five beats; then a slow push in on him
  const down = inv(0.1, 5.2, t.lb);
  const cam = t.lb < 5.2 ? camAt(down, [540, -1320, 1.15], [600, 1040, 1.0]) : camAt(inv(5.2, 8, t.lb), [600, 1040, 1.0], [640, 1090, 1.12], (x) => x);
  const S = 1.0;
  return (
    <g>
      <Sky
        id="vy-eng"
        stops={[
          [0, "#7c8697"],
          [0.6, "#aeb1b4"],
          [1, "#d6cfbf"],
        ]}
      />
      {/* low cloud drifting */}
      {[0, 1, 2, 3].map((i) => (
        <ellipse key={i} cx={((i * 380 + t.s * 1.2) % 1600) - 260} cy={240 + i * 170} rx={420} ry={36} fill="#e6e2d9" opacity={0.12} />
      ))}
      <View cam={cam}>
        {/* rooks round the spire */}
        {[0, 1, 2, 3].map((i) => {
          const a = t.s / 40 + i * 1.6;
          return <Egret key={i} x={540 + Math.cos(a) * (180 + 40 * i)} y={TIP + 260 + Math.sin(a) * 70 + 90 * i} s={0.8} flap={t.s / 7 + i * 0.3} dir={Math.sin(a) > 0 ? -1 : 1} color="#2a2d35" />;
        })}
        <Ranges />
        <Tower />
        <rect x={-600} y={GROUND} width={2300} height={900} fill="#4a4e45" />
        <path d={`M 494 ${GROUND} L 586 ${GROUND} L 760 ${GROUND + 700} L 320 ${GROUND + 700} Z`} fill="#77786f" />
        <Person
          {...TUNKU}
          x={720}
          y={GROUND - 104 * S}
          s={S}
          face={-1}
          hat="none"
          dress="suit"
          head={-26}
          armN={{ a: 4, b: 6 }}
          armF={{ a: -6, b: 8 }}
          holdN={(f) => (
            <g>
              <rect x={-2} y={-5} width={9} height={10} fill={f} />
              <rect x={6} y={-24} width={30} height={48} rx={3} fill={f} />
            </g>
          )}
          light={[-0.7, -0.7]}
          rimW={2.4}
        />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 84 England: a desk at night, struggling
const ROOM_WALL = "#121827";
const lampDefs = (
  <defs>
    <Rad id="vy-lamp" color="#ffd58c" mid={0.35} />
  </defs>
);

// eighth version: wide (32) → close on the pile as the books land (33) → his face (37)
const lamp: Shot = (t) => {
  if (t.b >= B.study) return lampFace(sub(t, B.study - B.lamp, B.gate - B.study));
  if (t.b >= B.books) return lampBooks(sub(t, B.books - B.lamp, B.study - B.books));
  return lampWide(t);
};
const lampWide: Shot = (t) => {
  const S = 2.6;
  const hx = 360;
  const hy = 1130;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  // a book lands on the pile on every beat, 1 to 5 (two there at the start, seven by beat 5),
  // each dropping over the last fifth of the beat before, so it hits on the beat (the thud in the
  // mix); on beat 6 his head goes down and stays down for the last two beats
  const landed = Math.min(7, 2 + Math.max(0, Math.floor(t.lb)));
  const frac = t.lb - Math.floor(t.lb);
  const dropping = t.lb >= 0 && t.lb < 5 && frac >= 0.78;
  const nb = landed + (dropping ? 1 : 0);
  const fresh = dropping ? 1 - easeIn((frac - 0.78) / 0.22) : 0;
  const down = easeOut(inv(6, 6.45, t.lb));
  const rub = Math.sin(inv(3, 5, t.lb) * Math.PI);
  let yy = 0;
  const pile = Array.from({ length: nb }).map((_, i) => {
    const h = 6 + 4 * hash(1 + i);
    const w = 42 + 16 * hash(3 + i);
    const dx = (hash(7 + i) - 0.5) * 10;
    yy -= h;
    const fall = i === nb - 1 ? -70 * fresh : 0;
    return (
      <g key={i} transform={`translate(0 ${fall})`}>
        <rect x={-w / 2 + dx} y={yy} width={w} height={h - 0.8} fill="#0a0d16" />
        <rect x={-w / 2 + dx} y={yy} width={w} height={1} fill="#ffcf87" opacity={0.5} />
      </g>
    );
  });
  return (
    <g>
      {lampDefs}
      <View cam={camAt(t.u, [540, 1000, 1], [560, 990, 1.12])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill={ROOM_WALL} />
        {/* the window: a foggy night street, a gas lamp */}
        <Window id="vy-win" x={120} y={420} w={300} h={420} frame="#0b0f19" cols={2} rows={3}>
          <rect x={120} y={420} width={300} height={420} fill="#22304d" />
          <circle cx={330} cy={560} r={60} fill="#ffd690" opacity={0.18} />
          <circle cx={330} cy={560} r={8} fill="#ffe7b4" opacity={0.8} />
          <rect x={327} y={566} width={5} height={300} fill="#0b0f19" />
          <rect x={120} y={420} width={300} height={420} fill="#9fb0cc" opacity={0.12} />
        </Window>
        <rect x={-300} y={floor} width={1700} height={900} fill="#0b0e17" />
        <DeskLamp x={880} y={top} s={2.4} fill="#0a0d16" glowId="vy-lamp" />
        <Desk x0={hx + 34 * S} x1={1010} top={top} floor={floor} fill="#090c14" edge="#ffcf87" />
        <g transform={`translate(700 ${top}) scale(2.4)`}>{pile}</g>
        <OpenBook x={hx + 64 * S} y={top} k={2.4} fill="#0a0d16" />
        <Chair x={hx} y={hy} s={S} fill="#080b12" />
        <Person
          {...TUNKU}
          {...SIT}
          x={hx}
          y={hy}
          s={S}
          lean={lerp(14, 26, down)}
          head={lerp(30, 62, down)}
          hat="none"
          dress="suit"
          armN={{ a: lerp(8 + 4 * rub, 30, down), b: lerp(148, 120, down) }}
          armF={{ a: lerp(24, 40, down), b: lerp(64, 90, down) }}
          light={[1, -0.15]}
          rimW={3.4}
        />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 104 1925: out of the college gateway
const Gatehouse: React.FC<{ fill: string; hi: string }> = ({ fill, hi }) => (
  <g>
    {/* the range of the college either side */}
    <rect x={-300} y={760} width={1700} height={560} fill={fill} />
    {Array.from({ length: 22 }).map((_, i) => (
      <rect key={i} x={-300 + i * 80} y={736} width={44} height={30} fill={fill} />
    ))}
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={`w${i}`} d={`M ${-180 + i * 200} 1020 L ${-180 + i * 200} 900 Q ${-150 + i * 200} 860 ${-120 + i * 200} 900 L ${-120 + i * 200} 1020 Z`} fill="#2a2c38" opacity={i === 3 || i === 4 ? 0 : 0.8} />
    ))}
    {/* the towers and the arch */}
    {[330, 750].map((x) => (
      <g key={x}>
        <rect x={x - 80} y={520} width={160} height={800} fill={fill} />
        {Array.from({ length: 4 }).map((_, i) => (
          <rect key={i} x={x - 80 + i * 44} y={494} width={28} height={30} fill={fill} />
        ))}
        <path d={`M ${x - 22} 720 L ${x - 22} 640 Q ${x} 610 ${x + 22} 640 L ${x + 22} 720 Z`} fill="#2a2c38" />
        <rect x={x - 80} y={520} width={4} height={800} fill={hi} opacity={0.35} />
      </g>
    ))}
    <rect x={410} y={640} width={260} height={680} fill={fill} />
    <path d="M 440 1320 L 440 960 Q 450 830 540 780 Q 630 830 640 960 L 640 1320 Z" fill="#0b0c12" />
    <path d="M 440 960 Q 450 830 540 780 Q 630 830 640 960" stroke={hi} strokeWidth={3} fill="none" opacity={0.5} />
  </g>
);

// eighth version: wide, the doors open (40) → close on him in the gown (42) → wide, he walks on (46)
const gate: Shot = (t) => {
  if (t.b >= B.gown && t.b < B.walkOut) return gateGown(sub(t, B.gown - B.gate, B.walkOut - B.gown));
  return gateWide(t);
};
const gateWide: Shot = (t) => {
  const S = 1.5;
  const cyc = walkSpeed();
  // 8 beats: the doors swing open on the beat, he walks out of the
  // arch and on to the right, a stride every two beats; the camera rises
  const open = easeOut(clamp(t.lb / 0.7));
  const dist = (t.lb - 0.6) / 2;
  const ph = Math.max(0, dist);
  const w = walkPose(ph);
  const x = 540 + ph * cyc * S;
  const turnBack = 0;
  const hy = 1250 - 104 * S;
  const stand = dist <= 0;
  return (
    <g>
      <Sky
        id="vy-sky4"
        stops={[
          [0, "#5d6f8f"],
          [0.6, "#b9b6b2"],
          [1, "#e9d3a8"],
        ]}
      />
      <View cam={camAt(t.u, [560, 1060, 1.12], [620, 880, 1.0])}>
        <Gatehouse fill="#3b3b47" hi="#f1d9a6" />
        {/* the two doors of the arch, swinging open (seen edge-on as they turn) */}
        {[-1, 1].map((side) => {
          const w2 = 100 * Math.cos((open * Math.PI) / 2.2);
          const x0 = side < 0 ? 440 : 640 - w2;
          return <rect key={side} x={x0} y={900} width={Math.max(2, w2)} height={350} fill="#22222b" stroke="#f1d9a6" strokeOpacity={0.3} strokeWidth={2} />;
        })}
        <rect x={-300} y={1250} width={1700} height={700} fill="#2a2a33" />
        <path d="M 440 1250 L 640 1250 L 900 1920 L 180 1920 Z" fill="#3a3a44" />
        <Person
          {...TUNKU}
          x={x}
          y={hy - (stand ? 0 : w.bob)}
          s={S}
          face={lerp(1, -1, turnBack)}
          hat="mortar"
          dress="gown"
          footN={stand ? undefined : w.footN}
          footF={stand ? undefined : w.footF}
          armN={stand ? { a: 30, b: 50 } : { a: w.armN.a * 0.6 + 12, b: 50 }}
          armF={stand ? { a: -4, b: 10 } : w.armF}
          holdN={(f) => <rect x={-4} y={-30} width={8} height={56} rx={4} fill={f} />}
          light={[-0.6, -0.8]}
          rimW={2.6}
        />
      </View>
    </g>
  );
};

export const VOYAGE: Record<string, Shot> = { spire, lamp, gate };
