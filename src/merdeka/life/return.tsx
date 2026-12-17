import React from "react";
import { clamp, easeInOut, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { OTHER, Person, TUNKU, walkPose, walkSpeed } from "../person";
import { camAt, Crowd, Glow, Palm, Rad, type Shot, Steamer, Train, View } from "./kit";
import { SIT, Sky, Window } from "./sets";

// 1946–1951 (Wikipedia, "Tunku Abdul Rahman"; Perdana for "finally qualified" in 1949). At the end
// of 1946, at 43, he goes back to London to study law; he passes his exams and in January 1949
// sails home and is met at Penang by his wife, children and friends (the exam room is an
// inference). 1951: Abdul Razak comes to his house to ask him to lead UMNO; he declines, says
// Razak is better qualified, and finally agrees; the assembly votes for him, 57 to 11 (these
// paragraphs are tagged "citation needed" on Wikipedia: weak, see the case notes).
//   276 train   a London station: the train comes in, he steps down with his case
//   284 exam    the exam hall from above: rows of desks, him among them
//   296 penang  the ship at Penang: he comes down the gangway to his family
//   308 razak   his front room at night: Razak asks
//   316 refuse  he shakes his head, points at Razak; a long pause; he nods
//   328 hall    the assembly: a hall of raised hands

// ------------------------------------------------------------------ 276 the train into London
const train: Shot = (t) => {
  const stop = easeOut(clamp(t.lb / 4));
  const trainX = lerp(1300, -120, stop);
  const plat = 1300;
  const off = easeInOut(inv(4.4, 6, t.lb));
  const S = 1.9;
  const step = Math.max(0, t.lb - 5.6) * 0.5;
  const w = walkPose(step, 44, 10);
  return (
    <g>
      <Sky
        id="rt-sky"
        stops={[
          [0, "#3c4458"],
          [1, "#8d93a0"],
        ]}
      />
      <View cam={camAt(t.u, [560, 980, 1.0], [480, 1000, 1.1])}>
        {/* the station's roof: iron arches and glass */}
        {Array.from({ length: 7 }).map((_, i) => (
          <path key={i} d={`M ${-300 + i * 300} 1100 Q ${-150 + i * 300} 260 ${i * 300} 1100`} stroke="#22262f" strokeWidth={10} fill="none" />
        ))}
        <path d="M -300 380 Q 540 40 1400 380 L 1400 300 Q 540 -40 -300 300 Z" fill="#22262f" />
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1={-300 + i * 110} y1={160} x2={-300 + i * 110} y2={1100} stroke="#22262f" strokeWidth={2} opacity={0.5} />
        ))}
        {/* steam hanging under the roof */}
        {Array.from({ length: 10 }).map((_, i) => (
          <ellipse key={i} cx={trainX + 60 + i * 120 + 30 * Math.sin(t.s * 0.04 + i)} cy={600 - 30 * i * (1 - stop)} rx={160 + 40 * hash(i)} ry={90} fill="#e4e6ec" opacity={0.18 + 0.1 * (1 - stop)} />
        ))}
        <Train x={trainX} y={plat - 40} s={1.1} fill="#12141a" lit={0.5} steam={t.b * 0.7} steamC="#dfe2e8" coaches={3} />
        {/* the platform in front of the wheels */}
        <rect x={-300} y={plat - 40} width={1700} height={900} fill="#1a1c22" />
        <rect x={-300} y={plat - 40} width={1700} height={6} fill="#c9c2b0" opacity={0.6} />
        {/* him, stepping down from the carriage with his case */}
        {off > 0 ? (
          <Person
            {...TUNKU}
            x={680 - step * walkSpeed(44) * S}
            y={lerp(plat - 104 * S - 70, plat - 40 - 104 * S, off) - (step > 0 ? w.bob : 0)}
            s={S}
            face={-1}
            hat="none"
            dress="coat"
            footN={step > 0 ? w.footN : undefined}
            footF={step > 0 ? w.footF : undefined}
            armN={{ a: 4, b: 6 }}
            armF={{ a: -6, b: 10 }}
            holdN={(f) => <rect x={-30} y={4} width={60} height={42} rx={6} fill={f} />}
            light={[1, -0.6]}
            rimW={3}
            opacity={clamp(off * 3)}
          />
        ) : null}
      </View>
    </g>
  );
};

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
  // sixth version, 4 beats: the camera comes down to him; his pen goes down on beat 2 (film beat 78)
  const done = easeInOut(inv(1.75, 2.15, t.lb));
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

// ------------------------------------------------------------------ 296 home: Penang, January 1949
const penang: Shot = (t) => {
  const S = 1.5;
  const quay = 1290;
  const wl = 1180;
  const down = easeInOut(inv(1, 7, t.lb));
  // the gangway: from the deck (680, wl − 70) down to the quay (420, quay)
  const gx = lerp(700, 430, down);
  const gy = lerp(wl - 78, quay, down);
  const walking = t.lb > 1 && t.lb < 7;
  const w = walkPose((t.lb - 1) * 0.5, 40, 8);
  const meet = easeInOut(inv(7, 8.5, t.lb));
  const wave = Math.sin(t.s * 0.5);
  return (
    <g>
      <Sky
        id="rt-sky2"
        stops={[
          [0, "#5f86b5"],
          [0.6, "#c9cfc6"],
          [1, "#f2d9a6"],
        ]}
      />
      <defs>
        <Rad id="rt-sun" color="#fff3cf" mid={0.25} />
      </defs>
      <View cam={camAt(t.u, [560, 1000, 1.0], [470, 1040, 1.12])}>
        <Glow id="rt-sun" x={200} y={700} rx={500} ry={300} />
        {/* Penang Hill across the water */}
        <path d="M -300 900 C -100 760 60 640 220 620 C 380 600 520 700 700 760 C 900 820 1100 860 1400 880 L 1400 960 L -300 960 Z" fill="#6f7f8f" opacity={0.8} />
        <rect x={-300} y={940} width={1700} height={400} fill="#8fa0ad" />
        {[-120, 40, 160, 1180, 1300].map((x, i) => (
          <Palm key={x} x={x} y={quay + 4} h={420 + 60 * hash(i)} lean={i % 2 ? -20 : 18} seed={i + 60} fill="#1b222c" sway={t.s / 100} />
        ))}
        {/* the ship alongside, its gangway down to the quay */}
        <Steamer x={520} y={wl} s={1.05} fill="#1b222c" deck="#e8d6a8" lit={0.2} smoke={t.b * 0.4} smokeC="#a9adb6" />
        <line x1={700} y1={wl - 78} x2={430} y2={quay} stroke="#1b222c" strokeWidth={10} />
        <line x1={700} y1={wl - 112} x2={430} y2={quay - 34} stroke="#1b222c" strokeWidth={3} />
        <rect x={-300} y={quay} width={1700} height={700} fill="#2a2f37" />
        <rect x={-300} y={quay} width={1700} height={5} fill="#e8d6a8" opacity={0.5} />
        {/* his wife, his children, friends, waving */}
        <Person {...OTHER} x={250} y={quay - 104 * S * 0.9} s={S * 0.9} face={1} hat="scarf" dress="kurung" armN={{ a: lerp(150, 40, meet) + 14 * wave * (1 - meet), b: 10 }} />
        <Person {...OTHER} kind="child" x={lerp(330, 380, meet)} y={quay - 68 * S * 0.9} s={S * 0.9} face={1} hat="none" dress="shirt" armN={{ a: lerp(150, 70, meet) - 14 * wave * (1 - meet), b: 6 }} />
        <Person {...OTHER} kind="child" x={190} y={quay - 68 * S * 0.8} s={S * 0.8} face={1} hat="none" dress="kurung" armN={{ a: 140 + 10 * wave, b: 6 }} />
        <Person {...OTHER} x={90} y={quay - 104 * S * 0.88} s={S * 0.88} face={1} hat="songkok" dress="baju" armN={{ a: 130 - 10 * wave, b: 10 }} />
        {/* him, coming down the gangway, a hand up to them */}
        <Person
          {...TUNKU}
          x={gx}
          y={gy - 104 * S - (walking ? w.bob : 0)}
          s={S}
          face={-1}
          hat="songkok"
          dress="suit"
          lean={walking ? 4 : 0}
          footN={walking ? w.footN : undefined}
          footF={walking ? w.footF : undefined}
          armN={{ a: lerp(140, 30, meet), b: 10 }}
          armF={walking ? w.armF : { a: -4, b: 10 }}
          light={[-0.8, -0.6]}
          rimW={2.6}
        />
      </View>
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

const twoChairs = (t: { s: number; lb: number }, me: Partial<React.ComponentProps<typeof Person>>, him: Partial<React.ComponentProps<typeof Person>>, S: number) => {
  const hy = 1300 - 58 * S;
  return (
    <>
      <FrontRoom s={t.s} />
      {ARMCHAIR(250, hy, S, 1)}
      {ARMCHAIR(830, hy, S, -1)}
      <Person {...OTHER} {...SIT} x={830} y={hy} s={S} face={-1} hat="songkok" dress="suit" {...him} />
      <Person {...TUNKU} {...SIT} x={250} y={hy} s={S} hat="songkok" dress="baju" light={[1, -0.3]} rimW={3} {...me} />
    </>
  );
};

const razak: Shot = (t) => {
  const S = 2.2;
  const talk = Math.sin(t.s * 0.35);
  return (
    <g>
      <defs>
        <Rad id="rt-lamp" color="#ffcf87" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [540, 1000, 1.0], [560, 1010, 1.08])}>
        {twoChairs(t, { lean: -6, head: 6, armN: { a: 30, b: 40 }, armF: { a: 24, b: 50 } }, { lean: 22, head: 4 + 4 * talk, armN: { a: 40 + 16 * talk, b: 40 - 10 * talk }, armF: { a: 30, b: 60 } }, S)}
      </View>
    </g>
  );
};

const refuse: Shot = (t) => {
  const S = 2.6;
  // he shakes his head (beats 0.5–2.5), points at Razak (3–6), a long pause, then nods (9.5–11)
  const shake = t.lb > 0.5 && t.lb < 2.5 ? Math.cos((t.lb - 0.5) * Math.PI * 3) : 1;
  const turnHead = lerp(0.55, 1, (shake + 1) / 2);
  const point = easeInOut(inv(3, 3.8, t.lb)) * (1 - easeInOut(inv(5.6, 6.6, t.lb)));
  const nod = t.lb > 9.5 && t.lb < 11.5 ? Math.max(0, Math.sin((t.lb - 9.5) * Math.PI * 2)) : 0;
  return (
    <g>
      <defs>
        <Rad id="rt-lamp" color="#ffcf87" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [520, 960, 1.18], [500, 950, 1.26])}>
        {twoChairs(
          t,
          { lean: lerp(-4, 14, point), head: 4 + 16 * nod, turnHead, armN: { a: lerp(30, 84, point), b: lerp(40, 4, point) }, armF: { a: 24, b: 50 } },
          { lean: 18, head: 6, armN: { a: 30, b: 50 }, armF: { a: 26, b: 56 } },
          S,
        )}
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 328 the assembly: raised hands
const hall: Shot = (t) => {
  const raise = easeOut(inv(1, 7, t.lb));
  return (
    <g>
      <defs>
        <Rad id="rt-stage" color="#ffe0a3" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [540, 900, 1.0], [540, 860, 1.12])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#1a1612" />
        {/* the stage and the table, lit */}
        <Glow id="rt-stage" x={540} y={600} rx={700} ry={420} />
        <rect x={120} y={420} width={840} height={80} fill="#3c2f22" opacity={0.6} />
        <rect x={200} y={700} width={680} height={20} fill="#0e0b08" />
        <rect x={200} y={720} width={680} height={60} fill="#0e0b08" opacity={0.8} />
        {[300, 400, 680, 780].map((x) => (
          <Person key={x} {...OTHER} {...SIT} x={x} y={700 - 4} s={0.95} face={x < 540 ? 1 : -1} hat="songkok" dress="baju" />
        ))}
        <Person {...TUNKU} x={540} y={720 - 104 * 1.05} s={1.05} hat="songkok" dress="baju" armN={{ a: lerp(10, 60, raise), b: 30 }} light={[0, -1]} rimW={2} />
        <rect x={-300} y={780} width={1700} height={30} fill="#0e0b08" />
        {/* the floor of the hall: rows of members from behind, hands going up */}
        <Crowd y0={860} rows={9} s0={0.9} s1={2.6} seed={5} raise={raise} fill="#07080b" far="#121318" wave={t.b * 0.3} hats={0.7} />
      </View>
    </g>
  );
};

export const RETURN: Record<string, Shot> = { train, exam, penang, razak, refuse, hall };
