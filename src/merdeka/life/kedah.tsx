import { easeIn, easeInOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { Person, TUNKU } from "../person";
import { B } from "../timeline.ts";
import { lidSnap, pageTurn, rainFace, sub } from "./close";
import { camAt, Rad, type Shot, View } from "./kit";
import { Books, Chair, Desk, DESK_TOP, GlassRain, OpenBook, SIT, SIT_FLOOR, Window } from "./sets";

// 1938–1939 (Wikipedia, "Tunku Abdul Rahman"; Perdana): back to London for the Bar in 1938; the
// war calls him home. Seventh version (the rain is 4 beats now, 8 before):
//   48 rain    London 1938: rain on the window, his law books; he turns a page on beat 2
//   52 recall  the war: he reads the telegram and closes his case on beat 54

// ------------------------------------------------------------------ 148 London 1938: rain on the window
// eighth version: close through the rain on the glass (48) → the law book, a page turns (50)
const rain: Shot = (t) => (t.b >= B.page ? pageTurn(sub(t, B.page - B.rain, B.recall - B.page)) : rainFace(sub(t, 0, B.page - B.rain)));
// the seventh version's wide of the room (kept for reference; not drawn in the eighth)
export const rainWide: Shot = (t) => {
  const S = 2.4;
  const hx = 700; // he faces left, the window behind him to the right
  const hy = 1140;
  const top = hy + DESK_TOP * S;
  const floor = hy + SIT_FLOOR * S;
  const page = inv(2, 3.2, t.lb);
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

// ------------------------------------------------------------------ 168 the recall: the case closes
// eighth version: wide, the telegram (52) → close, the lid slams on the beat (54)
const recall: Shot = (t) => (t.b >= B.lid ? lidSnap(sub(t, B.lid - B.recall, B.war - B.lid)) : recallWide(t));
const recallWide: Shot = (t) => {
  const S = 2.4;
  const hx = 420;
  const hy = 1060;
  const floor = hy + 104 * S;
  const tableTop = hy - 6 * S;
  // 4 beats: he reads the telegram, the lid comes down on beat 2 (film beat 54)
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

export const KEDAH: Record<string, Shot> = { rain, recall };
