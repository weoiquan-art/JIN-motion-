import React from "react";
import { clamp, easeInOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { Face } from "../face";
import { OTHER, Person, TUNKU } from "../person";
import { B } from "../timeline.ts";
import { Mirror, sub } from "./close";
import { camAt, Glow, Lin, LowFade, Palm, Rad, type Shot, type ShotT, View } from "./kit";
import { SIT, Window } from "./sets";

// 1949–1951 (Wikipedia, "Tunku Abdul Rahman"; Perdana for "finally qualified" in 1949; the Inner
// Temple's 2013 list for 1924 and 1949). He passes the Bar in London at 45 (the exam room is an
// inference). 1951: Abdul Razak comes to his house to ask him to lead UMNO; he declines, says Razak
// should do it; Razak says he is too young; he agrees (Wikipedia, citing Miller 1959, no page:
// weak, see the case notes). Sixth version, at the seventh version's beats:
//   64 exam     the song's chorus: the exam hall from above; his pen goes down on beat 66
//   68 relief   his face: the head comes up, the smile grows
//   72 razak    his front room at night, Razak at the door; he shakes his head, points at Razak
//   80 refuse   over his shoulder: Razak shakes his head, points at himself
//   84 nod      his face: a beat, then he nods

// ------------------------------------------------------------------ 284 the exam hall, from above
const Candidate: React.FC<{ x: number; y: number; k: number; pen: number; gold?: boolean; sit?: number }> = ({ x, y, k, pen, gold, sit = 0 }) => {
  const body = (fill: string, dx: number, dy: number) => (
    <g transform={`translate(${x + dx} ${y + dy}) scale(${k})`}>
      {/* the arms to the paper (the right hand writes), the shoulders, the head (from above) */}
      <path d={`M -36 ${14 + 8 * sit} L -24 ${-26 + 8 * sit}`} stroke={fill} strokeWidth={13} strokeLinecap="round" />
      <path d={`M 36 ${14 + 8 * sit} L ${18 + pen * 6} ${-30 + 8 * sit}`} stroke={fill} strokeWidth={13} strokeLinecap="round" />
      <ellipse cx={0} cy={24 + 8 * sit} rx={44} ry={20} fill={fill} />
      <circle cx={0} cy={14 + 8 * sit} r={25} fill={fill} />
    </g>
  );
  return (
    <g>
      <rect x={x - 46 * k} y={y - 70 * k} width={92 * k} height={50 * k} fill="#efe7d4" />
      {gold ? body("#f3c978", -4, -4) : null}
      {gold ? body("#f3c978", 4, -2) : null}
      {body(gold ? "#07090f" : "#1d1e24", 0, 0)}
    </g>
  );
};

const exam: Shot = (t) => {
  // sixth version, 4 beats: the camera comes down to him; his pen goes down on beat 2 (film beat 66)
  const done = easeInOut(inv(1.6, 2, t.lb));
  const pace = (t.lb / 12) * 1.6;
  return (
    <g>
      <View cam={camAt(t.u, [540, 960, 0.85], [440, 940, 1.9])}>
        <rect x={-900} y={-900} width={2900} height={3800} fill="#5f5a52" />
        {Array.from({ length: 30 }).map((_, i) => (
          <rect key={i} x={-900} y={-900 + i * 130} width={2900} height={3} fill="#4f4a43" />
        ))}
        {Array.from({ length: 7 }).flatMap((_, r) =>
          Array.from({ length: 6 }).map((_, c) => {
            const x = 40 + c * 200;
            const y = 260 + r * 230;
            const me = r === 3 && c === 2;
            return (
              <g key={`${r}-${c}`}>
                {me ? <circle cx={x} cy={y - 20} r={150} fill="#ffe2a8" opacity={0.14} /> : null}
                <rect x={x - 70} y={y - 80} width={140} height={78} fill="#3a352e" />
                <Candidate x={x} y={y} k={1} pen={Math.sin(t.s * (0.7 + 0.2 * hash(r * 7 + c)) + c) * (me ? 1 - done : 1)} gold={me} sit={me ? done : 0} />
              </g>
            );
          }),
        )}
        {/* the invigilator walking down the aisle */}
        <g transform={`translate(${140} ${lerp(100, 1700, (pace % 1 + 1) % 1)})`}>
          <ellipse cx={0} cy={0} rx={44} ry={24} fill="#111216" />
          <circle cx={0} cy={-6} r={20} fill="#111216" />
        </g>
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 80 his face: relief
// Sixth version: after the pen goes down, the first close-up of him as a man: 46, glasses, no
// hat in London; his head comes up and the smile grows, the light from the hall's tall windows.
const relief: Shot = (t) => {
  const up = easeInOut(inv(0.15, 1.4, t.lb));
  return (
    <g>
      <defs>
        <Lin
          id="rt-hall"
          stops={[
            [0, "#2c2a2a"],
            [0.5, "#4b4540"],
            [1, "#1a1715"],
          ]}
        />
        <Rad id="rt-shaft" color="#fff1d0" mid={0.3} />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#rt-hall)" />
      {/* the tall windows of the hall behind him, out of focus */}
      {[110, 330, 880].map((x, i) => (
        <g key={x} opacity={0.5}>
          <path d={`M ${x} 1100 L ${x} 420 Q ${x + 70} 330 ${x + 140} 420 L ${x + 140} 1100 Z`} fill="#e9dcc0" opacity={0.35 + 0.1 * i} style={{ filter: "blur(10px)" }} />
        </g>
      ))}
      <Glow id="rt-shaft" x={300} y={700} rx={620} ry={760} opacity={0.35 + 0.25 * up} />
      <View cam={camAt(t.u, [560, 980, 1.0], [560, 960, 1.07])}>
        <Face id="rt-relief" age="older" view="three" wear="suit" hat="none" glasses expr="smile" amount={lerp(0.1, 1, up)} gaze={lerp(-0.2, -0.75, up)} tilt={lerp(-9, 4, up)} rim={0.9} x={470} y={700 - 18 * up} s={1.3} />
      </View>
      <LowFade y0={1120} />
    </g>
  );
};

// ------------------------------------------------------------------ 308 Razak in his front room
const FrontRoom: React.FC<{ s: number; lamp?: number }> = ({ s, lamp = 1 }) => (
  <g>
    <rect x={-300} y={-300} width={1700} height={2600} fill="#18120d" />
    <Window id="rt-win" x={380} y={360} w={320} h={420} frame="#0e0a07" cols={2} rows={2}>
      <rect x={380} y={360} width={320} height={420} fill="#121a2e" />
      <Palm x={520} y={800} h={340} lean={10} seed={71} fill="#070a12" sway={s / 120} />
    </Window>
    {/* the standard lamp between the chairs */}
    <ellipse cx={540} cy={820} rx={560} ry={520} fill="url(#rt-lamp)" opacity={lamp} />
    <rect x={537} y={880} width={6} height={420} fill="#0c0906" />
    <path d="M 500 880 L 512 820 L 568 820 L 580 880 Z" fill="#0c0906" />
    <ellipse cx={540} cy={1300} rx={46} ry={8} fill="#0c0906" />
    <rect x={-300} y={1300} width={1700} height={900} fill="#100b08" />
  </g>
);
const ARMCHAIR = (x: number, y: number, k: number, dir: number) => (
  <g transform={`translate(${x} ${y}) scale(${k * dir} ${k})`}>
    <path d="M -30 8 L -36 -66 Q -36 -76 -26 -76 L -16 -76 L -14 8 Z" fill="#0b0805" />
    <rect x={-30} y={4} width={66} height={22} rx={6} fill="#0b0805" />
    <rect x={-22} y={-22} width={58} height={10} rx={5} fill="#0b0805" />
    <rect x={-28} y={26} width={6} height={30} fill="#0b0805" />
    <rect x={28} y={26} width={6} height={30} fill="#0b0805" />
  </g>
);

/** The front door, open on the night, on the right of the room; Razak standing in it. */
const DOOR = { x0: 760, x1: 960, y0: 640, y1: 1300 };
const Doorway: React.FC<{ s: number }> = ({ s }) => (
  <g>
    <rect x={DOOR.x0 - 16} y={DOOR.y0 - 16} width={DOOR.x1 - DOOR.x0 + 32} height={DOOR.y1 - DOOR.y0 + 16} fill="#0c0805" />
    <rect x={DOOR.x0} y={DOOR.y0} width={DOOR.x1 - DOOR.x0} height={DOOR.y1 - DOOR.y0} fill="#0f1830" />
    <Palm x={DOOR.x0 + 140} y={DOOR.y1 - 40} h={420} lean={-12} seed={73} fill="#060912" sway={s / 120} />
    <rect x={DOOR.x0} y={DOOR.y1 - 60} width={DOOR.x1 - DOOR.x0} height={60} fill="#0a0d16" />
    {/* the door itself, swung open against the wall */}
    <path d={`M ${DOOR.x0} ${DOOR.y0} L ${DOOR.x0 - 70} ${DOOR.y0 + 30} L ${DOOR.x0 - 70} ${DOOR.y1 - 10} L ${DOOR.x0} ${DOOR.y1} Z`} fill="#140e09" />
  </g>
);
const RAZAK_X = 860;
const razakAt = (S: number) => DOOR.y1 - 104 * S;

/** Razak's shoulder and head from behind, close, out of focus (on the left; mirror it for the right). */
const ShoulderFromBehind: React.FC<{ id: string }> = ({ id }) => (
  <g filter={`url(#${id})`}>
    <path d="M -60 1920 L -60 1330 C -20 1210 120 1170 230 1190 C 330 1210 380 1300 390 1420 L 420 1920 Z" fill="#05070d" />
    <ellipse cx={150} cy={1010} rx={140} ry={160} fill="#05070d" />
    <path d="M 30 930 L 40 800 L 262 790 L 270 920 Z" fill="#05070d" />
  </g>
);

// eighth version: wide, Razak at the door asks (72) → over Razak's shoulder: he shakes his head and
// points at Razak (76)
const razak: Shot = (t) => (t.b >= B.over ? razakOver(sub(t, B.over - B.razak, B.refuse - B.over)) : razakWide(t));

/** Beats 76–80 (lb 0 is beat 76): over Razak's shoulder (out of focus on the right), closer on him in
 *  his armchair: he shakes his head (0.2–1.6), then points at Razak (from 1.8). */
const razakOver = (t: ShotT) => {
  const S = 3.6;
  const shakeOn = t.lb > 0.2 && t.lb < 1.6;
  const shake = shakeOn ? Math.cos((2 * Math.PI * 2 * (t.lb - 0.2)) / 1.4) : 1;
  const point = easeInOut(inv(1.8, 2.4, t.lb));
  const hy = 1300 - 58 * S;
  return (
    <g>
      <defs>
        <Rad id="rt-lamp" color="#ffcf87" mid={0.35} />
        <filter id="rt-soft2" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <View cam={camAt(t.u, [400, 950, 1.35], [405, 940, 1.42])}>
        <FrontRoom s={t.s} />
        {ARMCHAIR(250, hy, S, 1)}
        <Person
          {...TUNKU}
          {...SIT}
          x={250}
          y={hy}
          s={S}
          hat="songkok"
          dress="baju"
          lean={lerp(-4, 12, point)}
          head={6}
          turnHead={lerp(0.55, 1, (shake + 1) / 2)}
          armN={{ a: lerp(30, 86, point), b: lerp(40, 4, point) }}
          armF={{ a: 24, b: 50 }}
          light={[1, -0.3]}
          rimW={3.6}
        />
      </View>
      <g transform="translate(100 0)">
        <Mirror>
          <ShoulderFromBehind id="rt-soft2" />
        </Mirror>
      </g>
      <LowFade y0={1200} />
    </g>
  );
};

const razakWide: Shot = (t) => {
  // Razak at the door asks (beats 0–4); he shakes his head (4.2–5.6) and points at Razak (from 5.8)
  const S = 2.2;
  const talk = t.lb < 4 ? Math.sin(t.s * 0.35) : 0;
  const shake = t.lb > 4.2 && t.lb < 5.6 ? Math.cos((t.lb - 4.2) * Math.PI * 3) : 1;
  const point = easeInOut(inv(5.8, 6.4, t.lb));
  const hy = 1300 - 58 * S;
  return (
    <g>
      <defs>
        <Rad id="rt-lamp" color="#ffcf87" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [540, 1000, 1.15], [540, 990, 1.25])}>
        <FrontRoom s={t.s} />
        <Doorway s={t.s} />
        {ARMCHAIR(250, hy, S, 1)}
        <Person {...OTHER} x={RAZAK_X} y={razakAt(S)} s={S} face={-1} hat="songkok" dress="suit" lean={6} head={4 + 4 * talk} armN={{ a: 30 + 22 * Math.max(0, talk), b: 50 - 14 * talk }} armF={{ a: 18, b: 30 }} />
        <Person
          {...TUNKU}
          {...SIT}
          x={250}
          y={hy}
          s={S}
          hat="songkok"
          dress="baju"
          lean={lerp(-4, 12, point)}
          head={6}
          turnHead={lerp(0.55, 1, (shake + 1) / 2)}
          armN={{ a: lerp(30, 86, point), b: lerp(40, 4, point) }}
          armF={{ a: 24, b: 50 }}
          light={[1, -0.3]}
          rimW={3}
        />
      </View>
    </g>
  );
};

const refuse: Shot = (t) => {
  // closer on Razak in the doorway, over his shoulder (out of focus on the left): Razak puts his hand
  // on his chest, "me?" (beat 0.4), then shakes his head on the song's heavy kick (beat 82): too young
  const S = 2.2;
  const shake = t.lb > 2 && t.lb < 3.2 ? Math.cos((2 * Math.PI * 2 * (t.lb - 2)) / 1.2) : 1;
  const self = easeInOut(inv(0.4, 0.9, t.lb));
  return (
    <g>
      <defs>
        <Rad id="rt-lamp" color="#ffcf87" mid={0.35} />
        <filter id="rt-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <View cam={camAt(t.u, [820, 1010, 1.7], [835, 1000, 1.8])}>
        <FrontRoom s={t.s} />
        <Doorway s={t.s} />
        <Person {...OTHER} x={RAZAK_X} y={razakAt(S)} s={S} face={-1} hat="songkok" dress="suit" lean={4} head={6} turnHead={lerp(0.55, 1, (shake + 1) / 2)} armN={{ a: lerp(14, 4, self), b: lerp(20, 140, self) }} armF={{ a: 12, b: 20 }} />
      </View>
      {/* his shoulder and head from behind, close, on the left */}
      <g filter="url(#rt-soft)">
        <path d="M -60 1920 L -60 1330 C -20 1210 120 1170 230 1190 C 330 1210 380 1300 390 1420 L 420 1920 Z" fill="#05070d" />
        <ellipse cx={150} cy={1010} rx={140} ry={160} fill="#05070d" />
        <path d="M 30 930 L 40 800 L 262 790 L 270 920 Z" fill="#05070d" />
        <path d="M 262 790 L 270 920 C 290 980 290 1060 270 1120" stroke="#f3c978" strokeWidth={5} fill="none" opacity={0.75} />
        <path d="M 230 1190 C 330 1210 380 1300 390 1420" stroke="#f3c978" strokeWidth={5} fill="none" opacity={0.75} />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ 96 his face: he nods
const nod: Shot = (t) => {
  // he holds for a beat, then nods on beat 1, and again, smaller, on beat 2 (eighth version: down; the
  // seventh lifted his chin, the sign of face.tsx's tilt read the wrong way round)
  const dip = (k: number, depth: number) => (t.lb >= k ? Math.sin(Math.PI * clamp((t.lb - k) / 0.7)) * depth : 0);
  const tilt = -2 + dip(1, 9) + dip(2, 6);
  return (
    <g>
      <defs>
        <Rad id="rt-lamp" color="#ffcf87" mid={0.35} />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#140e0a" />
      <Glow id="rt-lamp" x={260} y={640} rx={700} ry={620} opacity={0.8} />
      <View cam={camAt(t.u, [560, 980, 1.0], [560, 970, 1.06])}>
        <Face id="rt-nod" age="older" view="three" wear="baju" hat="songkok" expr="set" amount={0.7} gaze={-0.85} tilt={tilt} rim={1} x={440} y={770} s={1.12} />
      </View>
      <LowFade y0={1100} />
    </g>
  );
};

export const RETURN: Record<string, Shot> = { exam, relief, razak, refuse, nod };
