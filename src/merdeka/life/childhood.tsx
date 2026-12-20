import React from "react";
import { Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { FPB } from "../beat.ts";
import { Face } from "../face";
import { SERIF } from "../fonts";
import { OTHER, Person, TUNKU } from "../person";
import { C } from "../style.ts";
import { camAt, Egret, Glow, Lin, Motes, Palm, Rad, type Shot, View } from "./kit";

// The opening (sixth version, beats 0–24). JIN on the fifth: the first words came 15 s in, too late;
// the hook "no one imagined this child would change a nation" is very good; "the seventh son" over a
// ship had nothing to do with each other. Now:
//   0   window  the boy at the window turns his face to the sunset over the paddy: the first time
//               the film shows his face (face.tsx, about 8); the hook card lands on the first frame
//   8   sons    seven sons in a row in the palace; the camera steps along them, counting 1–6 on
//               the beats (10–15)
//   16  seven   the seventh, the youngest of them, lights up gold: "7"
//   20  portrait  (eighth version) on the phrase's hardest kick: his portrait behind the boy
// The room, the view and the hall are staging (no source describes them). The seven sons are a
// picture of "the seventh son" (Wikipedia, "Tunku Abdul Rahman"): the Sultan had more children
// (45 in all), so the film counts sons only, and their heights are invented.

const SKY_TOP = "#18203d";
const HORIZON = 980; // the view's horizon (it meets the sea's at the cut)

// ------------------------------------------------------------------ the view: dusk over Kedah's paddy
const ViewDefs: React.FC = () => (
  <defs>
    <Lin id="ch-sky" stops={[[0, SKY_TOP], [0.42, "#4b3f66"], [0.72, "#b5664a"], [0.9, "#eaa45c"], [1, "#f7cf86"]]} />
    <Lin id="ch-paddy" stops={[[0, "#c58a46"], [0.06, "#6a5034"], [0.3, "#2c2a2a"], [1, "#0f1218"]]} />
    <Rad id="ch-sun" color="#fff0c4" mid={0.25} />
    <Rad id="ch-warm" color="#ffcf87" mid={0.4} />
  </defs>
);

/** The landscape outside the window, in its own frame (1080 wide, horizon at y 980). */
const Landscape: React.FC<{ s: number; b: number; wind?: number }> = ({ s, b, wind = 0.6 }) => {
  const sway = s / 90;
  return (
    <g>
      <rect x={-600} y={-200} width={2280} height={HORIZON + 200} fill="url(#ch-sky)" />
      <Glow id="ch-sun" x={720} y={HORIZON - 40} rx={420} ry={260} opacity={0.9} />
      <circle cx={720} cy={HORIZON - 34} r={34} fill="#fff4d2" />
      {/* far hill on the left, low hills on the right */}
      <path d={`M -600 ${HORIZON} L -200 ${HORIZON - 120} L 40 ${HORIZON - 250} L 180 ${HORIZON - 300} L 300 ${HORIZON - 262} L 470 ${HORIZON - 150} L 620 ${HORIZON - 40} L 700 ${HORIZON} Z`} fill="#5a4c6c" opacity={0.85} />
      <path d={`M 760 ${HORIZON} L 900 ${HORIZON - 46} L 1040 ${HORIZON - 70} L 1200 ${HORIZON - 40} L 1700 ${HORIZON} Z`} fill="#5f4f69" opacity={0.7} />
      {/* clouds lit from below */}
      {[
        [160, 560, 300],
        [860, 470, 360],
        [520, 700, 220],
      ].map(([x, y, w], i) => (
        <ellipse key={i} cx={x + Math.sin(s / 200 + i) * 10} cy={y} rx={w} ry={w * 0.12} fill="#f3b37a" opacity={0.18} />
      ))}
      {/* the paddy: water and young rice, bunds running to the horizon */}
      <rect x={-600} y={HORIZON} width={2280} height={1300} fill="url(#ch-paddy)" />
      {Array.from({ length: 10 }).map((_, i) => {
        const y = HORIZON + 4 + i * i * 9;
        return <path key={i} d={`M -600 ${y} L 1700 ${y}`} stroke="#f2c27c" strokeWidth={1 + i * 0.5} strokeDasharray={`${120 + i * 50} ${60 + i * 30}`} strokeDashoffset={-s * wind * (0.6 + i * 0.25)} opacity={0.42 - i * 0.03} />;
      })}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = -400 + i * 260;
        return <path key={`bund${i}`} d={`M ${540 + (x - 540) * 0.05} ${HORIZON + 2} L ${540 + (x - 540) * 3} ${HORIZON + 900}`} stroke="#0d1016" strokeWidth={6} opacity={0.6} />;
      })}
      {/* a kampung house on stilts, far away, a lamp lit */}
      <g transform={`translate(260 ${HORIZON - 6})`}>
        <rect x={-30} y={-34} width={60} height={26} fill="#15141d" />
        <path d="M -42 -32 L 0 -62 L 42 -32 Z" fill="#15141d" />
        {[-26, -8, 10, 26].map((x) => (
          <rect key={x} x={x} y={-8} width={3} height={10} fill="#15141d" />
        ))}
        <rect x={-6} y={-28} width={8} height={9} fill="#ffcf87" opacity={0.85} />
      </g>
      {/* palms along the far bank */}
      {[
        [-120, 230, 18, 1],
        [40, 300, -30, 2],
        [120, 250, 24, 3],
        [470, 210, 14, 4],
        [880, 280, -26, 5],
        [990, 236, 20, 6],
        [1160, 300, -12, 7],
      ].map(([x, h, l, k]) => (
        <Palm key={k} x={x} y={HORIZON + 6} h={h} lean={l} seed={k} fill="#110f19" sway={sway} />
      ))}
      {/* egrets going home, low over the paddy, right to left */}
      {Array.from({ length: 5 }).map((_, i) => {
        const sp = 0.9 + 0.3 * hash(i * 3.3);
        const x = 1400 - ((b * 34 * sp + i * 260) % 2000);
        const y = HORIZON - 120 - 70 * hash(i * 1.7) + 10 * Math.sin(b * 0.6 + i);
        return <Egret key={i} x={x} y={y} s={0.9 + 0.5 * hash(i * 9.1)} flap={b * 0.9 + i * 0.37} dir={-1} />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ 0 the window: his face
const window_: Shot = (t) => {
  // he turns from the room to the window: his eyes first, then his chin, the light coming onto his face
  const turn = easeInOut(inv(0.25, 1.7, t.lb));
  const gaze = lerp(0.75, -0.95, turn);
  const tilt = lerp(-7, 3, turn);
  const lit = 0.35 + 0.65 * turn;
  return (
    <g>
      <ViewDefs />
      <defs>
        <Rad id="ch-face" color="#ffbf73" mid={0.35} />
        <Lin id="ch-low" stops={[[0, "#07060a", 0], [0.35, "#07060a", 0.72], [1, "#07060a", 0.92]]} />
      </defs>
      <View cam={camAt(t.u, [540, 980, 1.0], [600, 930, 1.16])}>
        {/* the view through the window, mirrored so the sun is on the left, where he looks */}
        <g transform="translate(980 -60) scale(-1.05 1.05)">
          <Landscape s={t.s} b={t.b} />
        </g>
        {/* the wall around the window, the frame and its bars, the sill */}
        <path d="M -400 -400 L 1480 -400 L 1480 2400 L -400 2400 Z M 70 300 L 70 1260 L 1010 1260 L 1010 300 Z" fill="#110c0a" fillRule="evenodd" />
        <rect x={52} y={282} width={976} height={996} fill="none" stroke="#24180f" strokeWidth={36} />
        <rect x={536} y={300} width={10} height={960} fill="#1d140e" />
        <rect x={70} y={772} width={940} height={9} fill="#1d140e" />
        <rect x={30} y={1258} width={1020} height={40} fill="#2a1c12" />
        <rect x={30} y={1258} width={1020} height={3} fill="#ffcf87" opacity={0.6} />
        <Motes s={t.s} x={70} y={300} w={940} h={960} n={30} a={0.45} />
        {/* the low sun on his face */}
        <Glow id="ch-face" x={330} y={830} rx={520} ry={460} opacity={0.35 * lit} />
        <Face id="ch-boy" age="child" view="three" wear="kid" expr="calm" gaze={gaze} tilt={tilt} rim={0.85} x={470} y={820} s={1.3} />
      </View>
      {/* dusk falls off below his face: his shirt in shadow, the card on dark */}
      <rect x={0} y={1060} width={1080} height={860} fill="url(#ch-low)" />
    </g>
  );
};

// ------------------------------------------------------------------ 8 and 16: the seven sons
// The hall of the palace at dusk; the sons in a row, eldest (tallest) on the left.
const SONS = [
  { k: 1, kind: "man" as const, sc: 1 },
  { k: 2, kind: "man" as const, sc: 0.985 },
  { k: 3, kind: "man" as const, sc: 0.97 },
  { k: 4, kind: "man" as const, sc: 0.95 },
  { k: 5, kind: "thin" as const, sc: 0.88 },
  { k: 6, kind: "child" as const, sc: 1.08 },
  { k: 7, kind: "child" as const, sc: 0.92 },
];
const SON_S = 2;
const SON_X = (i: number) => 140 + i * 200;
const SON_FLOOR = 1500;
const sonTop = (i: number) => SON_FLOOR - (SONS[i].kind === "child" ? 166 : SONS[i].kind === "thin" ? 205 : 212) * SON_S * SONS[i].sc;

const Hall: React.FC<{ s: number }> = ({ s }) => (
  <g>
    <rect x={-1200} y={-600} width={4000} height={3200} fill="#140e0b" />
    {/* tall arched openings onto the dusk */}
    {Array.from({ length: 9 }).map((_, i) => {
      const x = -460 + i * 300;
      return (
        <g key={i}>
          <path d={`M ${x} 1260 L ${x} 620 Q ${x + 90} 470 ${x + 180} 620 L ${x + 180} 1260 Z`} fill="url(#ch-dusk)" />
          <path d={`M ${x} 1260 L ${x} 620 Q ${x + 90} 470 ${x + 180} 620 L ${x + 180} 1260`} fill="none" stroke="#ffcf87" strokeWidth={3} opacity={0.35} />
          <Palm x={x + 60 + 40 * hash(i)} y={1262} h={300 + 80 * hash(i * 3.1)} lean={14 - 28 * hash(i * 1.7)} seed={i + 40} fill="#1a1220" sway={s / 110} />
        </g>
      );
    })}
    {/* the floor, polished, the light of the arches lying on it */}
    <rect x={-1200} y={1260} width={4000} height={1400} fill="#0d0907" />
    {Array.from({ length: 9 }).map((_, i) => (
      <path key={i} d={`M ${-460 + i * 300} 1262 L ${-280 + i * 300} 1262 L ${-200 + i * 300 + 140} 1900 L ${-540 + i * 300 - 60} 1900 Z`} fill="#ffcf87" opacity={0.07} />
    ))}
    {/* lamps hanging from the dark */}
    {[-200, 400, 1000, 1600, 2200].map((x, i) => (
      <g key={x}>
        <line x1={x} y1={-600} x2={x} y2={380 + 30 * (i % 2)} stroke="#0b0806" strokeWidth={4} />
        <circle cx={x} cy={400 + 30 * (i % 2)} r={18} fill="#ffe2a8" />
        <Glow id="ch-lamp" x={x} y={400 + 30 * (i % 2)} rx={200} />
      </g>
    ))}
  </g>
);
const HallDefs: React.FC = () => (
  <defs>
    <Lin id="ch-dusk" stops={[[0, "#2b2b4f"], [0.55, "#9a5a4b"], [1, "#f0a95c"]]} />
    <Rad id="ch-lamp" color="#ffd28a" mid={0.3} />
    <Rad id="ch-gold" color="#ffd88a" mid={0.3} />
  </defs>
);
const Son: React.FC<{ i: number; gold?: number }> = ({ i, gold = 0 }) => {
  const son = SONS[i];
  const S = SON_S * son.sc;
  const hip = SON_FLOOR - (son.kind === "child" ? 74 : 104) * S;
  const pose = { view: "front" as const, x: SON_X(i), y: hip, s: S, kind: son.kind, hat: "songkok" as const, dress: "baju" as const, armN: { a: 6, b: 4 }, armF: { a: 6, b: 4 } };
  return (
    <g>
      <Person {...OTHER} {...pose} />
      {gold > 0 ? <Person {...TUNKU} {...pose} light={[0, -1]} rimW={6} opacity={gold} /> : null}
    </g>
  );
};
/** A son's number above his head, popping on its beat. */
const Count: React.FC<{ i: number; t: number; size?: number; dy?: number }> = ({ i, t, size = 120, dy = 70 }) => {
  if (t < -0.75) return null;
  const k = whip(t, 0.35, 8);
  return (
    <text x={SON_X(i)} y={sonTop(i) - dy} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={size} fill={C.gold} opacity={clamp(k * 1.4)} transform={`translate(${SON_X(i)} ${sonTop(i) - dy - size * 0.35}) scale(${lerp(1.6, 1, k)}) translate(${-SON_X(i)} ${-(sonTop(i) - dy - size * 0.35)})`} style={{ filter: "drop-shadow(0 0 18px rgba(255,200,110,0.55))" }}>
      {SONS[i].k}
    </text>
  );
};

const sons: Shot = (t) => {
  // a wide look at the row, then the camera steps from son to son, a number on each beat (lb 2–7)
  const wide: [number, number, number] = [740, 1180, 0.8];
  const at = (i: number): [number, number, number] => [SON_X(i), 1150, 1.65];
  let cam: [number, number, number];
  if (t.lb < 2) cam = camAt(inv(1.35, 2, t.lb), wide, at(0));
  else {
    const k = Math.min(5, Math.floor(t.lb - 2));
    const f = t.lb - 2 - k;
    cam = k >= 5 && f > 0.5 ? camAt(inv(0.5, 1, f), at(5), at(6)) : camAt(inv(0.55, 1, f), at(k), at(Math.min(6, k + 1)));
  }
  return (
    <g>
      <HallDefs />
      <View cam={cam}>
        <Hall s={t.s} />
        {SONS.map((_, i) => (
          <Son key={i} i={i} />
        ))}
        {SONS.slice(0, 6).map((_, i) => (
          <Count key={i} i={i} t={(t.lb - 2 - i) * FPB} />
        ))}
      </View>
    </g>
  );
};

const seven: Shot = (t) => {
  // the cut lands on him: he lights up gold, the "7" over him, the camera pushing in
  const gold = easeOut(clamp(t.lb / 0.5));
  return (
    <g>
      <HallDefs />
      <View cam={camAt(easeOut(t.u), [SON_X(6) - 120, 1340, 1.6], [SON_X(6) - 30, 1370, 1.95])}>
        <Hall s={t.s} />
        <Glow id="ch-gold" x={SON_X(6)} y={1330} rx={420 * (0.6 + 0.4 * gold)} ry={560} opacity={0.95 * gold} />
        {SONS.map((_, i) => (
          <Son key={i} i={i} gold={i === 6 ? gold : 0} />
        ))}
        {SONS.slice(0, 6).map((_, i) => (
          <Count key={i} i={i} t={99} />
        ))}
        <Count i={6} t={t.lb * FPB} size={230} dy={60} />
      </View>
    </g>
  );
};

// ------------------------------------------------------------------ 20: his portrait behind the boy
// JIN after the seventh version: once the count reaches the seventh son, his portrait appears behind
// him, suddenly, for authority: black and white, like an ID photo, a little side-on. JIN chose the
// formal portrait on Wikimedia Commons, "File:Tunku_abd_rahman.jpg" (1957 or earlier; found in
// J. S. Jessy's "History of Malaya (1400-1959)", 1960; PD-UKGov there). tunku-2x.png is that photo
// with its top and sides padded with the backdrop (the photo's top edge cuts the songkok), a soft
// oval alpha and a 2x Lanczos upscale (case record, eighth version); public/merdeka/ is not committed.
const PORTRAIT = { src: "merdeka/portrait/tunku-2x.png", w: 1288, h: 1406, face: [575, 761] };
/** The portrait in screen space: its face (between the eyes and the mouth) at (x, y), `k` times its 2x size. */
const Portrait: React.FC<{ x: number; y: number; k: number; a: number }> = ({ x, y, k, a }) => {
  const w = PORTRAIT.w * k;
  const h = PORTRAIT.h * k;
  return (
    <foreignObject x={x - PORTRAIT.face[0] * k} y={y - PORTRAIT.face[1] * k} width={w} height={h}>
      <Img src={staticFile(PORTRAIT.src)} style={{ display: "block", width: w, height: h, opacity: a, filter: "sepia(0.4) brightness(0.8) contrast(1.12)" }} />
    </foreignObject>
  );
};

const portrait: Shot = (t) => {
  // a hard cut on the kick to a wider look: the hall falls dark, the portrait fills the back of the
  // frame, the boy alone in front of it in gold; the camera eases in, the portrait (far) slower
  const e = easeInOut(t.u);
  const cam: [number, number, number] = [SON_X(6), lerp(1300, 1292, e), lerp(1.25, 1.33, e)];
  const pop = whip(t.lb * FPB, 0.3, 8);
  return (
    <g>
      <HallDefs />
      <View cam={cam}>
        <Hall s={t.s} />
        {SONS.slice(0, 6).map((_, i) => (
          <Son key={i} i={i} />
        ))}
      </View>
      <rect width={1080} height={1920} fill="#05070c" opacity={0.74} />
      <Portrait x={600} y={lerp(590, 582, e)} k={lerp(1, 1.025, e) * lerp(1.06, 1, pop)} a={clamp(pop * 1.6)} />
      <View cam={cam}>
        <Glow id="ch-gold" x={SON_X(6)} y={1340} rx={300} ry={420} opacity={0.75} />
        <Son i={6} gold={1} />
      </View>
    </g>
  );
};

export const CHILDHOOD: Record<string, Shot> = { window: window_, sons, seven, portrait };
