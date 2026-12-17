import React from "react";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp, mix } from "../../postcode/anim.ts";
import { OTHER, Person, TUNKU, walkPose, walkSpeed } from "../person";
import { camAt, Egret, Glow, Rad, type Shot, Steamer, View } from "./kit";
import { Books, Chair, Desk, DESK_TOP, DeskLamp, OpenBook, Sea, Shore, SIT, SIT_FLOOR, Sky, Window } from "./sets";

// 1920–1925: he sails for England at 17 (a state scholarship), struggles with his studies, is
// sent to a private tutor in Cambridge, and leaves college with a degree in 1925 (Wikipedia,
// "Tunku Abdul Rahman"). No ship's name or port in the sources: a generic steamer. The gown is
// an inference. In England he is bare-headed (the songkok comes back in Kedah).
//   52 sea    the first drop: the horizon becomes the sea, the horn, the ship cuts in from the right
//   60 deck   at the rail, looking back at the shore; at 68 he turns to face forward
//   72 stern  pulling back from the stern as the shore goes
//   84 lamp   England, a desk under a lamp at night: struggling
//   92 tutor  Cambridge: across the desk from his tutor, pages turning, the seasons in the window
//   104 gate  1925: out of the college gateway in a gown

const MORNING: [number, string][] = [
  [0, "#21406f"],
  [0.45, "#6f93bf"],
  [0.78, "#e9c99a"],
  [1, "#f7dfae"],
];

// ------------------------------------------------------------------ 52 the sea
const sea: Shot = (t) => {
  const H = 980; // the horizon, where the window's was
  const k = 1.4;
  const arrive = easeOut(clamp(t.lb / 2.6));
  const shipX = lerp(960, 150, arrive) - 14 * t.lb;
  const wl = 1240;
  const hx = shipX + 905 * k;
  const deck = wl - 70 * k;
  const push = easeInOut(inv(2.5, 8, t.lb));
  const cam = camAt(push, [540, 960, 1], [hx - 40, deck - 70, 2.3]);
  const puff = inv(0, 1.6, t.lb);
  return (
    <g>
      <Sky id="vy-sky" stops={MORNING} y1={H + 2} />
      <defs>
        <Rad id="vy-sun" color="#fff1c8" mid={0.25} />
      </defs>
      <Glow id="vy-sun" x={820} y={H - 30} rx={520} ry={300} />
      <circle cx={820} cy={H - 26} r={30} fill="#fff6dc" />
      <Shore y={H} x0={640} x1={1140} fill="#5d6b88" k={1.2} />
      <Sea id="vy-sea" y={H} top="#c8b48f" bottom="#1d2f4f" s={t.s} drift={-1.5} glintX={820} />
      <View cam={cam}>
        <g>
          {/* the wake and the bow wave */}
          {Array.from({ length: 6 }).map((_, i) => (
            <path key={i} d={`M ${shipX + 1010 * k} ${wl + 6 + i * 7} L ${shipX + (1010 + 160 + i * 90) * k} ${wl + 10 + i * 16}`} stroke="#f4ead8" strokeWidth={3 - i * 0.35} opacity={0.5 - i * 0.07} />
          ))}
          <Steamer x={shipX} y={wl} s={k} fill="#101624" deck="#c9a36a" lit={0.15} smoke={t.b * 0.6} smokeC="#8f8f99" />
          {/* the horn: a jet of steam from the front funnel */}
          {puff > 0 && puff < 1 ? <ellipse cx={shipX + 392 * k} cy={wl - 330 * k - puff * 40} rx={20 + 50 * puff} ry={30 + 60 * puff} fill="#f6f2ea" opacity={0.85 * (1 - puff)} /> : null}
          {/* the rail along the deck */}
          <line x1={shipX - 30 * k} y1={deck - 12 * k} x2={shipX + 1010 * k} y2={deck - 12 * k} stroke="#101624" strokeWidth={2.4} />
          {Array.from({ length: 26 }).map((_, i) => (
            <line key={i} x1={shipX + (i * 40 - 20) * k} y1={deck - 12 * k} x2={shipX + (i * 40 - 20) * k} y2={deck} stroke="#101624" strokeWidth={1.6} />
          ))}
          {/* him, at the stern rail, looking back at the shore */}
          <Person {...TUNKU} x={hx} y={deck - 104 * 0.36} s={0.36} hat="none" dress="suit" armN={{ a: 40, b: 30 }} armF={{ a: 36, b: 34 }} light={[1, -0.35]} rimW={1.6} />
        </g>
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 60 at the rail; 68 he turns
const deck: Shot = (t) => {
  const H = 760;
  const S = 2.9;
  const hx = 470;
  const hy = 1010;
  const floor = hy + 104 * S;
  const turn = easeInOut(inv(8, 8.9, t.lb));
  const face = lerp(1, -1, turn);
  const off = 1 - easeInOut(inv(7.4, 8.4, t.lb)); // his hands leave the rail
  const look = -6 * Math.sin(inv(0, 7, t.lb) * Math.PI) * off;
  const shoreK = lerp(1.6, 1.05, t.u);
  const cam = camAt(t.u, [540, 960, 1], [520, 930, 1.1]);
  return (
    <g>
      <Sky id="vy-sky2" stops={MORNING} y1={H + 2} />
      <defs>
        <Rad id="vy-sun2" color="#fff1c8" mid={0.25} />
      </defs>
      <View cam={cam}>
        <Glow id="vy-sun2" x={930} y={H - 40} rx={560} ry={340} />
        <circle cx={930} cy={H - 36} r={44} fill="#fff6dc" />
        <Shore y={H} x0={620} x1={1260} fill="#56627d" k={shoreK} seed={5} />
        <Sea id="vy-sea2" y={H} top="#c9b591" bottom="#1b2c4a" s={t.s} drift={2.5} glintX={930} />
        {/* gulls following the ship */}
        {[0, 1].map((i) => (
          <Egret key={i} x={820 + 120 * i + 40 * Math.sin(t.b * 0.5 + i)} y={420 + 60 * i + 20 * Math.sin(t.b * 0.7 + i * 2)} s={1.1 - 0.3 * i} flap={t.b * 0.7 + i * 0.4} dir={-1} color="#eef0f4" />
        ))}
        {/* smoke drifting back over the top of the frame */}
        {Array.from({ length: 7 }).map((_, i) => {
          const u = ((i / 7 + t.b * 0.04) % 1 + 1) % 1;
          return <ellipse key={i} cx={-200 + u * 1500} cy={120 + 60 * Math.sin(i * 2.1) + u * 80} rx={180 + 120 * u} ry={70 + 40 * u} fill="#7c8191" opacity={0.28 * (1 - u)} />;
        })}
        {/* the deck and the stern rail */}
        <rect x={-300} y={floor} width={1700} height={600} fill="#0d121d" />
        <rect x={-300} y={floor} width={1700} height={4} fill="#c9a36a" opacity={0.6} />
        <rect x={hx + 46 * S} y={hy - 12 * S} width={900} height={10} fill="#0d121d" />
        <rect x={hx + 46 * S} y={hy - 12 * S} width={900} height={2.5} fill="#ffd89a" opacity={0.7} />
        <rect x={hx + 46 * S} y={hy + 40 * S} width={900} height={7} fill="#0d121d" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={hx + 52 * S + i * 210} y={hy - 12 * S} width={9} height={floor - hy + 12 * S} fill="#0d121d" />
        ))}
        <Person
          {...TUNKU}
          x={hx}
          y={hy}
          s={S}
          face={face}
          hat="none"
          dress="suit"
          head={look}
          armN={{ a: lerp(6, 40, off), b: lerp(10, 30, off) }}
          armF={{ a: lerp(-4, 36, off), b: lerp(12, 34, off) }}
          light={[1, -0.35]}
          rimW={3.6}
        />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 72 pulling back from the stern
const stern: Shot = (t) => {
  const H = 900;
  const e = easeInOut(t.u);
  // the camera leaves him (zoomed in on the stern) for the whole ship on the open sea
  const z = Math.exp(lerp(Math.log(6.5), Math.log(0.62), e));
  const cx = lerp(905, 470, e);
  const cy = lerp(-100, -130, e);
  // the waterline sinks towards the horizon as the ship gets small
  const wl = 0;
  const dusk = e;
  const sky: [number, string][] = [
    [0, mix("#21406f", "#1b2142", dusk)],
    [0.5, mix("#6f93bf", "#8a5a6c", dusk)],
    [0.85, mix("#e9c99a", "#e69a5c", dusk)],
    [1, mix("#f7dfae", "#f6c27e", dusk)],
  ];
  const shoreY = H + 1;
  const shoreSink = easeIn(inv(0.25, 1, t.u));
  const ty = lerp(1000, 1050, e);
  return (
    <g>
      <Sky id="vy-sky3" stops={sky} y1={H + 2} />
      <defs>
        <Rad id="vy-sun3" color="#ffe2b0" mid={0.25} />
      </defs>
      <Glow id="vy-sun3" x={760} y={H - 20} rx={600} ry={280} />
      <circle cx={760} cy={H - 10 + 20 * e} r={40} fill="#fff1d0" />
      {/* the shore going down behind the horizon */}
      <g transform={`translate(0 ${shoreSink * 40})`} opacity={1 - shoreSink * 0.85}>
        <Shore y={shoreY} x0={700} x1={1120} fill="#5b5a75" k={0.9} seed={9} />
      </g>
      <rect x={0} y={H} width={1080} height={60} fill={mix("#c8b48f", "#d49a6a", dusk)} />
      <Sea id="vy-sea3" y={H} top={mix("#c8b48f", "#d49a6a", dusk)} bottom={mix("#1d2f4f", "#2a2440", dusk)} s={t.s} drift={1.5} glintX={760} />
      <g transform={`translate(540 ${ty}) scale(${z}) translate(${-cx} ${-cy})`}>
        {/* the wake, spreading behind the stern */}
        {Array.from({ length: 7 }).map((_, i) => (
          <path key={i} d={`M ${1010} ${wl + 4 + i * 2} Q ${1300 + i * 120} ${wl + 20 + i * 14} ${1700 + i * 260} ${wl + 40 + i * 30}`} stroke="#f4ead8" strokeWidth={3 / Math.max(0.6, z) + 1} fill="none" opacity={0.42 - i * 0.05} />
        ))}
        <Steamer x={0} y={wl} s={1} fill="#0e1320" deck="#c9a36a" lit={0.4 * dusk} smoke={t.b * 0.5} smokeC="#8a8090" />
        <line x1={-30} y1={-82} x2={1010} y2={-82} stroke="#0e1320" strokeWidth={1.6} />
        {Array.from({ length: 26 }).map((_, i) => (
          <line key={i} x1={i * 40 - 20} y1={-82} x2={i * 40 - 20} y2={-70} stroke="#0e1320" strokeWidth={1.2} />
        ))}
        <Person {...TUNKU} x={905} y={-70 - 104 * 0.3} s={0.3} face={-1} hat="none" dress="suit" light={[1, -0.3]} rimW={Math.max(0.5, 3 / z)} />
      </g>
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

const lamp: Shot = (t) => {
  const S = 2.6;
  const hx = 360;
  const hy = 1130;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  // sixth version: a book lands on the pile every beat (two there at the start, ten by beat 7);
  // on the song's kick-out (beat 8) his head goes down and stays down
  const nb = Math.min(10, 2 + Math.floor(t.lb + 0.02));
  const drop = 1 - easeIn(clamp((t.lb - Math.floor(t.lb)) / 0.22));
  const fresh = t.lb < 8.02 && nb > 2 ? drop : 0;
  const down = easeOut(inv(8, 8.45, t.lb));
  const rub = Math.sin(inv(4.5, 6.5, t.lb) * Math.PI);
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

// ------------------------------------------------------------------ 92 Cambridge: with his tutor
const SEASON: { leaf: string; sky: string; fall: string; n: number }[] = [
  { leaf: "#c96a2c", sky: "#7b8aa6", fall: "#d9822f", n: 10 }, // autumn
  { leaf: "#000000", sky: "#8e9bb3", fall: "#f4f6fb", n: 40 }, // winter: snow
  { leaf: "#f0b8c8", sky: "#9fb3cf", fall: "#f7c9d6", n: 12 }, // spring: blossom
  { leaf: "#4f7d3e", sky: "#a9c1dc", fall: "#000000", n: 0 }, // summer
];
const tutor: Shot = (t) => {
  const S = 2.3;
  const tx = 300; // him
  const ux = 790; // the tutor
  const hy = 1120;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  const q = Math.min(3, Math.floor(t.lb / 3));
  const se = SEASON[q];
  const page = (t.lb % 2) / 2;
  const writing = Math.sin(t.s * 0.9) * 3;
  const point = 0.5 + 0.5 * Math.sin(t.lb * 1.3);
  return (
    <g>
      {lampDefs}
      <View cam={camAt(t.u, [540, 980, 1.04], [540, 960, 1.1])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#17150f" />
        <Window id="vy-win2" x={380} y={360} w={320} h={470} frame="#0f0d09" cols={2} rows={3}>
          <rect x={380} y={360} width={320} height={470} fill={se.sky} />
          {/* a college wall and a tree, its season changing every three beats */}
          <rect x={380} y={700} width={320} height={130} fill="#5c5a63" />
          <path d="M 540 830 L 548 600 L 560 560 M 548 640 L 600 590 M 548 680 L 500 620 M 556 600 L 520 540" stroke="#2a2420" strokeWidth={9} strokeLinecap="round" fill="none" />
          {se.n === 0 || q === 0 || q === 2
            ? Array.from({ length: 26 }).map((_, i) => <circle key={i} cx={520 + 90 * hash(i * 2.1) - 10} cy={540 + 110 * hash(i * 3.7)} r={14 + 8 * hash(i)} fill={se.leaf} opacity={q === 0 ? 0.8 : 0.9} />)
            : null}
          {Array.from({ length: se.n }).map((_, i) => {
            const fx = 380 + hash(i * 5.1 + q) * 320 + 20 * Math.sin(t.s * 0.05 + i);
            const fy = 360 + ((hash(i * 7.3 + q) * 470 + t.s * (q === 1 ? 2.2 : 3.4)) % 470);
            return <circle key={i} cx={fx} cy={fy} r={q === 1 ? 3 : 4.5} fill={se.fall} opacity={0.85} />;
          })}
          {q === 1 ? <rect x={380} y={812} width={320} height={18} fill="#f4f6fb" opacity={0.9} /> : null}
        </Window>
        <rect x={-300} y={floor} width={1700} height={900} fill="#0e0c08" />
        <DeskLamp x={540} y={top} s={2.2} fill="#0b0a07" glowId="vy-lamp" />
        <Desk x0={tx + 32 * S} x1={ux - 32 * S} top={top} floor={floor} fill="#0b0a07" edge="#ffcf87" drawers={false} />
        <OpenBook x={640} y={top} k={2.2} fill="#0b0a07" turn={page} />
        <Books x={455} y={top} k={2} fill="#0b0a07" n={3} hi="#ffcf87" />
        <Chair x={tx} y={hy} s={S} fill="#0a0906" />
        <Chair x={ux} y={hy} s={S} fill="#0a0906" dir={-1} />
        {/* the tutor (no rim), pointing at the book */}
        <Person {...OTHER} {...SIT} x={ux} y={hy} s={S} face={-1} lean={10} head={18} hat="none" dress="suit" armN={{ a: lerp(40, 60, point), b: lerp(40, 20, point) }} armF={{ a: 20, b: 70 }} />
        {/* him, taking notes */}
        <Person {...TUNKU} {...SIT} x={tx} y={hy} s={S} lean={12} head={28} hat="none" dress="suit" armN={{ a: 22, b: 66 + writing }} armF={{ a: 28, b: 60 }} light={[1, -0.2]} rimW={3.2} />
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

const gate: Shot = (t) => {
  const S = 1.5;
  const cyc = walkSpeed();
  // sixth version (8 beats, the first drop): the doors swing open on the beat, he walks out of the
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

export const VOYAGE: Record<string, Shot> = { sea, deck, stern, lamp, tutor, gate };
