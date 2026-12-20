import { clamp, easeInOut, inv, whip } from "../../postcode/anim.ts";
import { FPB } from "../beat.ts";
import { camAt, Glow, Hand, Rad, type Shot, View } from "./kit";

// 1955 (Wikipedia, "1955 Malayan general election", "Alliance Party (Malaysia)"): UMNO, the MCA
// and the MIC stand together as the Alliance; on 27 July it wins 51 of the 52 seats.
// Sixth version, one shot (the fifth version's drive, radio, Baling school and table are gone),
// at the seventh version's beat:
//   88 alliance  three hands land one on another, a beat each (his, with the gold rim, on top;
//                 the skin tones and sleeves are staging);
//                 the camera rises to the 52 seats, which light up on the beats, 51 of them gold

// the three hands: the MIC's from the right, lowest; the MCA's from the left; his from the right,
// on top, in the black baju with its songket cuff and the gold rim (only he has it)
const HANDS = [
  { beat: 0, x: 650, y: 1930, dir: -1, ang: -6, skin: "#7a4e33", sleeve: "#e7e1d3", cuff: undefined, rim: undefined },
  { beat: 1, x: 420, y: 1868, dir: 1, ang: 8, skin: "#d3a47c", sleeve: "#2b303c", cuff: "#ece8dc", rim: undefined },
  { beat: 2, x: 660, y: 1806, dir: -1, ang: -10, skin: "#a8724c", sleeve: "#0b0d13", cuff: "#c99a3c", rim: "#f3c978" },
];

const SEATS = (() => {
  const rows = [10, 12, 14, 16];
  const out: { x: number; y: number; k: number; i: number }[] = [];
  rows.forEach((n, r) => {
    const R = 300 + r * 70;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / n;
      out.push({ x: 540 + Math.cos(a) * R, y: 900 + Math.sin(a) * R, k: i / n, i: out.length });
    }
  });
  return out.sort((a, b) => a.k - b.k);
})();
const LOST = SEATS.findIndex((p) => p.i === 49); // one seat in the outer row

const alliance: Shot = (t) => {
  // the rise from the hands to the seats: beats 2.6–3.6
  const rise = easeInOut(inv(2.6, 3.6, t.lb));
  const cam = camAt(rise, [540, 1800, 1.15], [540, 980, 0.95], (x) => x);
  // the seats light on beats 4, 5, 6, 7, thirteen a beat, rippling left to right
  const lit = (rank: number) => clamp((t.lb - (4 + Math.floor(rank / 13)) - (rank % 13) * 0.018) * 6);
  const all = clamp(inv(7.2, 7.8, t.lb));
  return (
    <g>
      <defs>
        <Rad id="el-gold" color="#ffd88a" mid={0.3} />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0c0f1c" />
      <View cam={cam}>
        <Glow id="el-gold" x={540} y={760} rx={760} ry={560} opacity={0.15 + 0.5 * all} />
        {SEATS.map((p, rank) => {
          const on = rank === LOST ? 0 : lit(rank);
          return (
            <g key={p.i}>
              <circle cx={p.x} cy={p.y} r={22} fill="#252a3a" />
              <circle cx={p.x} cy={p.y} r={22 * (0.6 + 0.4 * on)} fill="#f3c978" opacity={on} />
              {on > 0 && on < 1 ? <circle cx={p.x} cy={p.y} r={22 + 30 * on} fill="none" stroke="#ffe7a8" strokeWidth={2} opacity={1 - on} /> : null}
            </g>
          );
        })}
        {/* the hands, a beat each, sliding in from their side */}
        <Glow id="el-gold" x={540} y={1860} rx={420} ry={200} opacity={0.25 + 0.5 * Math.exp(-Math.max(0, t.lb - 2) * 2.5) * clamp(inv(1.9, 2.05, t.lb))} />
        {HANDS.map((h, i) => {
          if (t.lb < h.beat - 0.4) return null;
          const k = whip((t.lb - h.beat) * FPB, 0.6, 6);
          const slide = (1 - k) * 700 * h.dir;
          return (
            <g key={i} transform={`translate(${(h.x - slide).toFixed(1)} ${h.y}) scale(${h.dir * 1.7} 1.7) rotate(${h.ang})`}>
              <Hand skin={h.skin} sleeve={h.sleeve} cuff={h.cuff} rim={h.rim} />
            </g>
          );
        })}
      </View>
    </g>
  );
};

export const ELECTION: Record<string, Shot> = { alliance };
