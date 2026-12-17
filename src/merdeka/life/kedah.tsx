import React from "react";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { OTHER, Person, TUNKU } from "../person";
import { camAt, Glow, Palm, Rad, type Shot, View } from "./kit";
import { Books, Chair, Desk, DESK_TOP, OilLamp, OpenBook, Sheet, SIT, SIT_FLOOR, Sky, Window, GlassRain } from "./sets";

// 1931–1939 (Wikipedia, "Tunku Abdul Rahman"): he joins the Kedah civil service in 1931; as
// district officer he drains the swamps that bred malaria mosquitoes; his first request for the
// money is turned down and he asks again. 1938 back to London for the Bar (the year only in
// Perdana); Part One in 1939, then the war calls him home.
//   116 write   Kuala Nerang, evening: he writes for the money, by the oil lamp
//   124 reply   the answer: no (a stamped letter); he writes again
//   132 drain   the swamp: the drain is dug, the water runs out; he watches over the work
//   148 rain    London 1938: rain on the window, his law books
//   160 result  1939: the list; his finger stops on his name
//   168 recall  the recall: he reads the telegram and closes his case

const PEN = (f: string) => <rect x={-1.5} y={-16} width={3} height={22} fill={f} transform="rotate(-30)" />;

// ------------------------------------------------------------------ 116 writing for the money
const OfficeKedah: React.FC<{ t: { s: number }; dusk: number }> = ({ t, dusk }) => (
  <g>
    <rect x={-300} y={-300} width={1700} height={2600} fill="#13110f" />
    {/* louvred window: dusk, palms, mist over the swamp */}
    <Window id="kd-win" x={110} y={400} w={330} h={460} frame="#0c0a08" cols={2} rows={1}>
      <rect x={110} y={400} width={330} height={460} fill={dusk > 0.5 ? "#40476a" : "#6e7fa0"} />
      <rect x={110} y={700} width={330} height={160} fill="#8e8a84" opacity={0.35} />
      <Palm x={190} y={860} h={300} lean={20} seed={3} fill="#0e0d10" sway={t.s / 80} />
      <Palm x={380} y={860} h={240} lean={-16} seed={5} fill="#0e0d10" sway={t.s / 90} />
      {Array.from({ length: 10 }).map((_, i) => (
        <rect key={i} x={110} y={420 + i * 44} width={330} height={10} fill="#0c0a08" opacity={0.85} />
      ))}
    </Window>
    {/* the ceiling fan */}
    <rect x={697} y={-300} width={6} height={430} fill="#0b0908" />
    <ellipse cx={700} cy={134} rx={18} ry={9} fill="#0b0908" />
    <ellipse cx={700} cy={136} rx={180 * Math.abs(Math.cos(t.s * 0.45))} ry={6} fill="#0b0908" opacity={0.85} />
    <ellipse cx={700} cy={136} rx={180 * Math.abs(Math.sin(t.s * 0.45))} ry={5} fill="#0b0908" opacity={0.5} />
  </g>
);

const write: Shot = (t) => {
  const S = 2.6;
  const hx = 380;
  const hy = 1130;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  const fold = easeInOut(inv(6.2, 7.4, t.lb));
  const scrib = Math.sin(t.s * 1.1) * 4 * (1 - fold);
  return (
    <g>
      <defs>
        <Rad id="kd-lamp" color="#ffc877" mid={0.35} />
      </defs>
      <View cam={camAt(t.u, [540, 980, 1.0], [560, 990, 1.1])}>
        <OfficeKedah t={t} dusk={0.6} />
        <rect x={-300} y={floor} width={1700} height={900} fill="#0c0a08" />
        <OilLamp x={880} y={top} s={t.s} k={2.4} fill="#0b0908" glowId="kd-lamp" />
        <Desk x0={hx + 34 * S} x1={1010} top={top} floor={floor} fill="#0b0908" edge="#ffc877" />
        <Books x={760} y={top} k={2.2} fill="#0b0908" n={3} hi="#ffc877" />
        <rect x={hx + 52 * S} y={top - 2} width={70} height={3} fill="#efe6d0" opacity={0.9} transform={`rotate(${-8 * fold} ${hx + 52 * S} ${top})`} />
        <Chair x={hx} y={hy} s={S} fill="#0a0807" />
        <Person {...TUNKU} {...SIT} x={hx} y={hy} s={S} lean={16 - 6 * fold} head={30 - 10 * fold} hat="songkok" dress="suit" armN={{ a: 22 + 6 * fold, b: 66 + scrib }} armF={{ a: 30, b: 58 }} holdN={fold < 0.5 ? PEN : undefined} light={[1, -0.15]} rimW={3.4} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 124 the reply: no; he writes again
/** Two hands from the bottom of the frame, seen from above: forearm from (x0, y0) to the hand at (x, y). */
const TopHand: React.FC<{ x0: number; y0: number; x: number; y: number; side: 1 | -1; pen?: boolean }> = ({ x0, y0, x, y, side, pen }) => {
  const ang = (Math.atan2(y - y0, x - x0) * 180) / Math.PI;
  const shape = (fill: string, dx: number, dy: number) => (
    <g transform={`translate(${dx} ${dy})`}>
      <line x1={x0} y1={y0} x2={x} y2={y} stroke={fill} strokeWidth={150} strokeLinecap="round" />
      <g transform={`translate(${x} ${y}) rotate(${ang + 90}) scale(1.9)`}>
        <path d="M -34 10 C -38 -20 -30 -52 -12 -60 C 4 -64 22 -60 30 -44 C 36 -28 36 -6 30 12 Z" fill={fill} />
        <path d={`M ${side * 30} 0 C ${side * 46} -10 ${side * 54} -26 ${side * 50} -34 C ${side * 44} -36 ${side * 36} -24 ${side * 26} -14 Z`} fill={fill} />
        {pen ? <rect x={-8} y={-110} width={7} height={80} rx={3} fill={fill} transform="rotate(-20)" /> : null}
      </g>
    </g>
  );
  return (
    <g>
      {shape("#f3c978", -3, -3)}
      {shape("#07090f", 0, 0)}
    </g>
  );
};

const reply: Shot = (t) => {
  const aside = easeInOut(inv(3, 4.2, t.lb));
  const fresh = easeOut(inv(3.6, 4.6, t.lb));
  const written = inv(4.8, 8, t.lb);
  const penX = 400 + (written * 9 - Math.floor(written * 9)) * 380;
  const penY = 760 + Math.floor(Math.min(8.99, written * 9)) * 50;
  return (
    <g>
      <defs>
        <Rad id="kd-lamp2" color="#ffc877" mid={0.3} />
      </defs>
      <View cam={camAt(t.u, [540, 900, 1.0], [540, 880, 1.08])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#1a120b" />
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={-300} y={-300 + i * 200} width={1700} height={2} fill="#000" opacity={0.4} />
        ))}
        <Glow id="kd-lamp2" x={760} y={420} rx={900} ry={800} opacity={0.9} />
        {/* the letter: a crest, the lines, a stamp across them */}
        <g transform={`translate(${lerp(540, 150, aside)} ${lerp(800, 560, aside)}) rotate(${lerp(-3, -24, aside)})`}>
          <Sheet x={0} y={0} w={460} h={620} lines={8} />
          <circle cx={0} cy={-250} r={26} fill="none" stroke="#6b5d48" strokeWidth={4} />
          <g transform="rotate(-14)" opacity={clamp(0.2 + t.lb * 0.6)}>
            <rect x={-150} y={20} width={300} height={96} fill="none" stroke="#b8322b" strokeWidth={10} rx={6} />
            <rect x={-118} y={52} width={236} height={12} fill="#b8322b" />
            <rect x={-90} y={76} width={180} height={10} fill="#b8322b" />
          </g>
        </g>
        {/* a fresh sheet, his writing running down it */}
        {fresh > 0 ? (
          <g opacity={fresh} transform={`translate(${lerp(700, 590, fresh)} 0)`}>
            <Sheet x={0} y={960} w={460} h={620} lines={9} written={written} />
          </g>
        ) : null}
        {/* his hands */}
        {aside < 1 ? (
          <>
            <TopHand x0={lerp(260, 140, aside)} y0={1700} x={lerp(330, 120, aside)} y={lerp(980, 700, aside)} side={1} />
            <TopHand x0={lerp(820, 600, aside)} y0={1700} x={lerp(750, 420, aside)} y={lerp(980, 720, aside)} side={-1} />
          </>
        ) : (
          <>
            <TopHand x0={300} y0={1760} x={330} y={1160} side={1} />
            <TopHand x0={900} y0={1760} x={penX + 40 + 6 * Math.sin(t.s * 1.3)} y={penY + 250} side={-1} pen />
          </>
        )}
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 132 the swamp drained
const drain: Shot = (t) => {
  const level = easeInOut(inv(2, 15, t.lb)); // the swamp going down
  const H = 700;
  return (
    <g>
      <Sky
        id="kd-sky"
        stops={[
          [0, "#4f6c86"],
          [0.5, "#a8b9b0"],
          [1, "#f2dcaa"],
        ]}
      />
      <defs>
        <Rad id="kd-sun" color="#fff0c8" mid={0.25} />
      </defs>
      <View cam={camAt(t.u, [560, 980, 1.0], [600, 1000, 1.1])}>
        <Glow id="kd-sun" x={820} y={H - 60} rx={500} ry={300} />
        {/* the jungle's edge */}
        <path d={`M -300 ${H} ${Array.from({ length: 30 }, (_, i) => `L ${-300 + i * 60} ${H - 70 - 60 * hash(i * 1.9)}`).join(" ")} L 1500 ${H} Z`} fill="#2b3a35" />
        {[60, 210, 980, 1120].map((x, i) => (
          <Palm key={x} x={x} y={H + 10} h={260 + 40 * i} lean={i % 2 ? -18 : 16} seed={i + 11} fill="#1b2622" sway={t.s / 100} />
        ))}
        <rect x={-300} y={H} width={1700} height={1500} fill="#3d4a33" />
        {/* the swamp: still water with dead trees, shrinking */}
        <ellipse cx={560} cy={940} rx={lerp(620, 260, level)} ry={lerp(150, 60, level)} fill="#5f7470" />
        <ellipse cx={560} cy={930} rx={lerp(600, 250, level)} ry={lerp(120, 48, level)} fill="#90a39a" opacity={0.35} />
        {[380, 700, 820].map((x) => (
          <path key={x} d={`M ${x} 960 L ${x + 6} 800 M ${x + 4} 860 L ${x + 40} 820 M ${x + 4} 840 L ${x - 30} 800`} stroke="#22281f" strokeWidth={8} strokeLinecap="round" opacity={1 - level * 0.5} />
        ))}
        {/* mosquitoes over the water, thinning */}
        {Array.from({ length: 60 }).map((_, i) => {
          const live = hash(i * 3.1) > level;
          if (!live) return null;
          const x = 560 + Math.sin(t.s * 0.13 + i) * 300 * hash(i) + Math.sin(t.s * 0.4 + i * 2) * 20;
          const y = 840 + Math.cos(t.s * 0.11 + i * 1.7) * 60 * hash(i * 2.3);
          return <circle key={i} cx={x} cy={y} r={2} fill="#1a1a16" />;
        })}
        {/* the drain: a straight cut from the swamp, the water running out */}
        <path d="M 700 975 L 1120 1330 L 1060 1360 L 650 995 Z" fill="#273022" />
        <path d="M 704 984 L 1106 1330 L 1078 1344 L 676 996 Z" fill="#7d958e" opacity={0.25 + 0.6 * clamp(level * 3)} />
        {Array.from({ length: 12 }).map((_, i) => {
          const u = ((i / 12 + t.s * 0.014) % 1 + 1) % 1;
          return <line key={i} x1={690 + u * 400} y1={990 + u * 345} x2={706 + u * 400} y2={1004 + u * 345} stroke="#e8f0ea" strokeWidth={3} opacity={0.6 * clamp(level * 4)} />;
        })}
        {/* the diggers along the drain, hoes coming down on the beat */}
        {[0, 1, 2].map((i) => {
          const k = 0.8 + i * 0.12;
          const x = 820 + i * 130;
          const y = 1040 + i * 110;
          const ph = (t.b + (i % 2) * 0.5) % 1;
          const up = ph < 0.55 ? easeOut(ph / 0.55) : 1 - easeIn((ph - 0.55) / 0.45);
          return (
            <Person
              key={i}
              {...OTHER}
              kind="thin"
              x={x}
              y={y - 104 * k}
              s={k}
              face={-1}
              lean={lerp(40, 8, up)}
              head={-10}
              hat="none"
              dress="shirt"
              legN={{ a: 18, b: 24 }}
              legF={{ a: -12, b: 10 }}
              armN={{ a: lerp(60, 170, up), b: 10 }}
              armF={{ a: lerp(50, 160, up), b: 14 }}
              holdN={(f) => <path d="M 0 0 L 0 -70 M -16 -70 L 18 -64" stroke={f} strokeWidth={6} strokeLinecap="round" />}
            />
          );
        })}
        {/* him on the bank, watching over the work */}
        <rect x={-40} y={1230} width={560} height={40} fill="#2e3826" />
        <Person {...TUNKU} x={300} y={1230 - 104 * 1.55} s={1.55} hat="songkok" dress="suit" head={-4 + 4 * Math.sin(t.lb * 0.4)} armN={{ a: lerp(-30, 70, easeInOut(inv(5, 6, t.lb)) * (1 - easeInOut(inv(10, 11, t.lb)))), b: 10 }} armF={{ a: -24, b: -50 }} light={[1, -0.5]} rimW={2.8} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 148 London 1938: rain on the window
const rain: Shot = (t) => {
  const S = 2.4;
  const hx = 700; // he faces left, the window behind him to the right
  const hy = 1140;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  const page = inv(4, 5.2, t.lb);
  return (
    <g>
      <defs>
        <Rad id="ld-lamp" color="#ffd58c" mid={0.35} />
        <Rad id="ld-city" color="#ffcf87" mid={0.3} />
      </defs>
      <View cam={camAt(t.u, [540, 980, 1.0], [560, 960, 1.1])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#0f1422" />
        <Window id="ld-win" x={300} y={300} w={560} h={640} frame="#090c15" cols={2} rows={2}>
          <rect x={300} y={300} width={560} height={640} fill="#24314d" />
          {/* a clock tower through the rain, city lights */}
          <g opacity={0.75}>
            <rect x={640} y={430} width={70} height={520} fill="#121a2c" />
            <path d="M 630 430 L 675 330 L 720 430 Z" fill="#121a2c" />
            <circle cx={675} cy={480} r={22} fill="#f6dca2" opacity={0.7} />
          </g>
          {Array.from({ length: 18 }).map((_, i) => (
            <circle key={i} cx={300 + hash(i * 2.7) * 560} cy={820 + hash(i * 1.3) * 120} r={6 + 18 * hash(i)} fill="#ffcf87" opacity={0.25 + 0.3 * hash(i * 5)} />
          ))}
          <GlassRain s={t.s} x={300} y={300} w={560} h={640} a={0.7} />
        </Window>
        <rect x={-300} y={floor} width={1700} height={900} fill="#0a0d17" />
        <Desk x0={60} x1={hx - 34 * S} top={top} floor={floor} fill="#080b13" edge="#ffd58c" />
        <g transform={`translate(${2 * 0} 0)`}>
          <ellipse cx={200} cy={top - 80} rx={460} ry={380} fill="url(#ld-lamp)" />
          <rect x={186} y={top - 64} width={6} height={60} fill="#080b13" />
          <path d={`M 160 ${top - 64} L 170 ${top - 92} L 210 ${top - 92} L 220 ${top - 64} Z`} fill="#080b13" />
        </g>
        <Books x={300} y={top} k={2.2} fill="#080b13" n={5} hi="#ffd58c" />
        <OpenBook x={hx - 64 * S} y={top} k={2.3} fill="#080b13" turn={page} />
        <Chair x={hx} y={hy} s={S} fill="#070a11" dir={-1} />
        <Person {...TUNKU} {...SIT} x={hx} y={hy} s={S} face={-1} lean={14} head={26} hat="none" dress="suit" armN={{ a: 24, b: 62 }} armF={{ a: lerp(30, 44, Math.sin(page * Math.PI)), b: 56 }} light={[1, -0.4]} rimW={3.6} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 160 1939: the list
// He stands at the notice board in profile; his hand runs down the names and stops on his own.
const result: Shot = (t) => {
  const S = 3.2;
  const hx = 330;
  const hy = 1000;
  const sx = hx + 4;
  const sy = hy - 60 * S;
  const row = 8;
  const run = easeInOut(inv(0.5, 4, t.lb));
  const ty = lerp(640, 640 + row * 40, run);
  const tx = 520;
  const a = (Math.atan2(tx - sx, ty - sy) * 180) / Math.PI;
  const found = easeOut(inv(4, 4.6, t.lb));
  const back = easeInOut(inv(5.2, 6.4, t.lb));
  return (
    <g>
      <defs>
        <Rad id="ld-hall" color="#f2dfb5" mid={0.3} />
      </defs>
      <View cam={camAt(t.u, [540, 940, 1.0], [520, 900, 1.08])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#1d1a17" />
        <Glow id="ld-hall" x={700} y={820} rx={760} ry={640} />
        {/* the notice board and the list */}
        <rect x={470} y={470} width={500} height={760} fill="#3a2a1c" />
        <rect x={500} y={500} width={440} height={700} fill="#ece3cc" />
        <rect x={580} y={540} width={260} height={16} fill="#3c3a40" />
        {Array.from({ length: 13 }).map((_, i) => (
          <g key={i}>
            <rect x={540} y={634 + i * 40} width={170 + 60 * hash(i * 3.3)} height={9} fill="#3c3a40" opacity={0.75} />
            <rect x={800} y={634 + i * 40} width={90} height={9} fill="#3c3a40" opacity={0.5} />
          </g>
        ))}
        <rect x={520} y={634 + row * 40 - 12} width={400} height={32} fill="#f3c978" opacity={0.6 * found} />
        <rect x={-300} y={hy + 104 * S} width={1700} height={900} fill="#141210" />
        <Person {...TUNKU} x={hx} y={hy} s={S} hat="none" dress="suit" lean={lerp(8, 0, back)} head={lerp(a > 90 ? -10 : 14, 4, back)} armN={{ a: lerp(a, 20, back), b: lerp(6, 30, back) }} armF={{ a: -4, b: 10 }} light={[1, -0.3]} rimW={3.6} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 168 the recall: the case closes
const recall: Shot = (t) => {
  const S = 2.4;
  const hx = 420;
  const hy = 1060;
  const floor = hy + 104 * S;
  const tableTop = hy - 6 * S;
  // sixth version, 4 beats: he reads the telegram, the lid comes down on beat 2 (film beat 62)
  const read = 1 - easeInOut(inv(0.9, 1.3, t.lb));
  const close = easeIn(inv(1.4, 2, t.lb));
  const lid = lerp(-100, 0, close);
  const look = easeInOut(inv(2.6, 3.6, t.lb));
  return (
    <g>
      <View cam={camAt(t.u, [540, 980, 1.0], [520, 960, 1.08])}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#11141d" />
        {/* the window: searchlights over the city */}
        <Window id="ld-win2" x={640} y={330} w={330} h={470} frame="#090b12" cols={2} rows={2}>
          <rect x={640} y={330} width={330} height={470} fill="#141b30" />
          {[0, 1].map((i) => {
            const a = -70 + 40 * Math.sin(t.s * 0.03 + i * 2);
            return <path key={i} d={`M ${700 + i * 200} 820 L ${700 + i * 200 + 900 * Math.cos((a * Math.PI) / 180) - 30} ${820 + 900 * Math.sin((a * Math.PI) / 180)} L ${700 + i * 200 + 900 * Math.cos((a * Math.PI) / 180) + 30} ${820 + 900 * Math.sin((a * Math.PI) / 180)} Z`} fill="#dfe7ff" opacity={0.18} />;
          })}
          <rect x={640} y={740} width={330} height={60} fill="#090b12" />
        </Window>
        <rect x={-300} y={floor} width={1700} height={900} fill="#0b0d14" />
        {/* the table and the suitcase on it */}
        <rect x={560} y={tableTop} width={420} height={14} fill="#0a0c12" />
        <rect x={580} y={tableTop} width={12} height={floor - tableTop} fill="#0a0c12" />
        <rect x={950} y={tableTop} width={12} height={floor - tableTop} fill="#0a0c12" />
        <rect x={620} y={tableTop - 90} width={300} height={90} rx={8} fill="#0a0c12" />
        <rect x={620} y={tableTop - 90} width={300} height={3} fill="#f3c978" opacity={0.5} />
        <g transform={`rotate(${lid} 620 ${tableTop - 90})`}>
          <rect x={620} y={tableTop - 110} width={300} height={22} rx={6} fill="#0a0c12" />
        </g>
        <Person
          {...TUNKU}
          x={hx}
          y={hy}
          s={S}
          lean={lerp(4, 18, close)}
          head={lerp(26, 10, look) * (1 - look) + -6 * look}
          hat="none"
          dress="suit"
          armN={{ a: lerp(lerp(30, 70, close), 40, 0), b: lerp(80, 20, close) }}
          armF={{ a: lerp(24, 60, close), b: lerp(86, 24, close) }}
          holdN={read > 0.5 ? (f) => <rect x={-26} y={-34} width={52} height={36} fill="#ece3cc" stroke={f} strokeWidth={1} /> : undefined}
          light={[1, -0.3]}
          rimW={3.4}
        />
      </View>
    </g>
  );
};

export const KEDAH: Record<string, Shot> = { write, reply, drain, rain, result, recall };
