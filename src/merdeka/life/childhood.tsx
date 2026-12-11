import React from "react";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { type Joint, Person, TUNKU } from "../person";
import { camAt, Egret, Glow, Lin, Motes, Palm, Rad, type Shot, type ShotT, View } from "./kit";

// The opening (beats 0–52), JIN: begin with his childhood, after 1903, Kedah, the boy Tunku looking
// out of a window; a whole scene with movement, so the viewer is curious about the child first.
// No Merdeka, no lectern, no crowd, nothing of independence, in picture or sound.
// The room and the view are staging (no source describes them); the mosquito net is there because
// he had malaria often as a child (Wikipedia, "Tunku Abdul Rahman": "frequent bouts of malaria").
//   0–8    a dark wooden room, light through the shutters' slats; the boy kneels at the window
//   8      he pushes the shutters open: dusk over the paddy, the song comes in, muffled
//   20     side shot: his chin on his arms on the sill, his eyes on the egrets
//   32     over his shoulder: paddy, palms, the hill, egrets; at beat 38 he reaches into the wind
//   48     the song's kick drops out: through the window, the horizon rushes up (cut to the sea at 52)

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

// ------------------------------------------------------------------ the room, looking at the window
const WIN = { x0: 330, x1: 750, y0: 690, y1: 1250 };
const FLOOR_Y = 1440;

/** The shutters: closed 0, open 1 (they swing outwards on their outer hinges). */
const Shutters: React.FC<{ open: number }> = ({ open }) => {
  const w = (WIN.x1 - WIN.x0) / 2;
  const c = Math.cos((open * Math.PI) / 2);
  const slats = 13;
  const leaf = (side: -1 | 1) => {
    const hinge = side < 0 ? WIN.x0 : WIN.x1;
    const vis = w * c;
    const x = side < 0 ? hinge : hinge - vis;
    return (
      <g key={side}>
        <rect x={x} y={WIN.y0} width={Math.max(1, vis)} height={WIN.y1 - WIN.y0} fill="#1a1310" />
        {Array.from({ length: slats }).map((_, i) => {
          const y = WIN.y0 + 30 + (i * (WIN.y1 - WIN.y0 - 60)) / (slats - 1);
          return <rect key={i} x={x + 6} y={y} width={Math.max(0, vis - 12)} height={3} fill="#ffd690" opacity={0.85 * (1 - open)} />;
        })}
        <rect x={x} y={WIN.y0} width={Math.max(1, vis)} height={WIN.y1 - WIN.y0} fill="none" stroke="#0a0706" strokeWidth={8} />
      </g>
    );
  };
  return (
    <g>
      {leaf(-1)}
      {leaf(1)}
    </g>
  );
};

/** The mosquito net over the sleeping mat, left foreground; catches the light. */
const Net: React.FC<{ s: number; light: number }> = ({ s, light }) => {
  const sw = Math.sin(s / 40) * 6 * (0.3 + light);
  const folds = 9;
  return (
    <g>
      <path d={`M 40 1700 L 420 1700 L 380 1640 L 80 1640 Z`} fill="#20160f" opacity={0.9} />
      <path d={`M 230 40 C 150 400 ${60 + sw} 1100 ${10 + sw} 1700 L ${440 + sw} 1700 C ${400 + sw} 1100 300 400 230 40 Z`} fill="#e8e2d2" opacity={0.06 + 0.1 * light} />
      {Array.from({ length: folds }).map((_, i) => {
        const x1 = lerp(14, 436, i / (folds - 1)) + sw;
        return <path key={i} d={`M 230 40 Q ${lerp(150, 310, i / (folds - 1))} 600 ${x1} 1700`} stroke="#f1e8d2" strokeWidth={1.4} fill="none" opacity={0.08 + 0.18 * light} />;
      })}
      <path d={`M ${440 + sw} 1700 C ${400 + sw} 1100 300 400 230 40`} stroke="#ffd690" strokeWidth={2} fill="none" opacity={0.35 * light} />
    </g>
  );
};

/** The room from behind the boy: wall, window, floor, the boy at the sill; `open` 0–1. */
const Room: React.FC<{ t: ShotT; open: number; arms: Joint }> = ({ t, open, arms }) => {
  const light = easeOut(open);
  const mid = (WIN.x0 + WIN.x1) / 2;
  const wv = WIN.x1 - WIN.x0;
  const k = wv / 1080; // the view scaled into the window
  return (
    <g>
      {/* back wall: planks */}
      <rect x={-200} y={-200} width={1480} height={FLOOR_Y + 200} fill="#0f0c0e" />
      {Array.from({ length: 16 }).map((_, i) => (
        <rect key={i} x={-200 + i * 96} y={-200} width={2} height={FLOOR_Y + 200} fill="#000" opacity={0.5} />
      ))}
      {/* the window: the view through it once open */}
      <clipPath id="ch-win">
        <rect x={WIN.x0} y={WIN.y0} width={wv} height={WIN.y1 - WIN.y0} />
      </clipPath>
      <g clipPath="url(#ch-win)">
        <rect x={WIN.x0} y={WIN.y0} width={wv} height={WIN.y1 - WIN.y0} fill="#2a1b12" />
        <g opacity={light} transform={`translate(${mid - 540 * k} ${(WIN.y0 + WIN.y1) / 2 + 40 - HORIZON * k}) scale(${k})`}>
          <Landscape s={t.s} b={t.b} />
        </g>
      </g>
      <Shutters open={open} />
      <rect x={WIN.x0 - 14} y={WIN.y0 - 14} width={wv + 28} height={WIN.y1 - WIN.y0 + 28} fill="none" stroke="#1d1410" strokeWidth={22} />
      <rect x={WIN.x0 - 40} y={WIN.y1} width={wv + 80} height={18} fill="#241912" />
      {/* the floor, its boards running to the window */}
      <rect x={-200} y={FLOOR_Y} width={1480} height={700} fill="#140e0b" />
      {Array.from({ length: 13 }).map((_, i) => {
        const x = -900 + i * 240;
        return <path key={i} d={`M ${mid + (x - mid) * 0.28} ${FLOOR_Y} L ${x} 2100`} stroke="#000" strokeWidth={3} opacity={0.6} />;
      })}
      {/* the light: a warm patch on the floor, the room lifted, dust in the beam */}
      <path d={`M ${WIN.x0} ${WIN.y1} L ${WIN.x1} ${WIN.y1} L ${WIN.x1 + 260} ${FLOOR_Y + 480} L ${WIN.x0 - 260} ${FLOOR_Y + 480} Z`} fill="url(#ch-beam)" opacity={0.75 * light} />
      <Glow id="ch-warm" x={mid} y={WIN.y1} rx={900} ry={700} opacity={0.22 * light} />
      <Motes s={t.s} x={WIN.x0 - 120} y={WIN.y0} w={wv + 240} h={FLOOR_Y - WIN.y0 + 300} n={46} a={0.5 * light} />
      <Net s={t.s} light={light} />
      {/* the boy, kneeling at the sill, seen from behind (backlit: the rim all round) */}
      <Person {...TUNKU} view="back" kneel kind="child" x={mid} y={1352} s={2.35} armN={arms} armF={arms} light={[0, -1]} rimW={2.6} hat="songkok" dress="shirt" />
    </g>
  );
};

// ------------------------------------------------------------------ the shots

// his arms from behind: hands on the sill (elbows out), up on the shutters' middle, out with them
const REST: Joint = { a: 62, b: -150, r: 0.75 };
const PUSH: Joint = { a: 168, b: 24, r: 0.85 };
const WIDE: Joint = { a: 154, b: 8, r: 0.62 };
const blend = (p: Joint, q: Joint, k: number): Joint => ({ a: lerp(p.a, q.a, k), b: lerp(p.b, q.b, k), r: lerp(p.r ?? 1, q.r ?? 1, k) });
const dark: Shot = (t) => {
  // still at the sill; over the last two beats his hands go up to the shutters
  const arms = blend(REST, PUSH, easeInOut(inv(5.5, 7.6, t.lb)));
  return (
    <g>
      <ViewDefs />
      <defs>
        <Lin id="ch-beam" stops={[[0, "#ffd690", 0.5], [1, "#ffd690", 0]]} />
      </defs>
      <View cam={camAt(t.u, [540, 1050, 1.04], [540, 1030, 1.08])}>
        <Room t={t} open={0} arms={arms} />
      </View>
    </g>
  );
};

const back: Shot = (t) => {
  // the shutters fly open on the beat, his hands go out with them, then down to the sill
  const open = easeOut(clamp((t.lb + 0.05) / 0.55));
  const out = easeOut(clamp(t.lb / 0.5));
  const down = easeInOut(inv(1.2, 3.2, t.lb));
  const arms = blend(blend(PUSH, WIDE, out), REST, down);
  return (
    <g>
      <ViewDefs />
      <defs>
        <Lin id="ch-beam" stops={[[0, "#ffd690", 0.5], [1, "#ffd690", 0]]} />
      </defs>
      <View cam={camAt(t.u, [540, 1030, 1.08], [540, 1000, 1.22])}>
        <Room t={t} open={open} arms={arms} />
      </View>
    </g>
  );
};

// side: the boy in profile facing the window (right), kneeling, his chin on his folded arms on
// the sill, his head against the sky; his eyes follow the egrets
const SILL = 1140;
const FLOOR = 1430;
const side: Shot = (t) => {
  const look = 7 * Math.sin((t.lb / 12) * Math.PI * 2) - 5 * easeInOut(inv(6, 10, t.lb));
  const k = 0.78; // the landscape behind the window, scaled
  return (
    <g>
      <ViewDefs />
      <View cam={camAt(t.u, [600, 1080, 1.0], [640, 1060, 1.12])}>
        {/* the view through the window */}
        <clipPath id="ch-side-win">
          <rect x={560} y={300} width={800} height={SILL - 300} />
        </clipPath>
        <g clipPath="url(#ch-side-win)">
          <g transform={`translate(${640 - 200 * k} ${720 - (HORIZON - 260) * k}) scale(${k})`}>
            <Landscape s={t.s} b={t.b} />
          </g>
        </g>
        {/* the room around it: the wall left of the window, the wall under it, the floor */}
        <path d={`M -400 -200 L 560 -200 L 560 2400 L -400 2400 Z`} fill="#0e0b0d" />
        <rect x={560} y={-200} width={900} height={500} fill="#0e0b0d" />
        <rect x={524} y={-200} width={40} height={SILL + 200} fill="#1c1310" />
        <rect x={560} y={SILL + 30} width={900} height={FLOOR - SILL - 30} fill="#120d0b" />
        <rect x={500} y={SILL} width={900} height={30} fill="#2a1d14" />
        <rect x={500} y={SILL} width={900} height={3} fill="#ffcf87" opacity={0.5} />
        <rect x={-400} y={FLOOR} width={1900} height={800} fill="#1a120d" />
        <path d={`M 560 ${FLOOR} L -400 ${FLOOR + 380} L -400 ${FLOOR + 800} L 1500 ${FLOOR + 800} L 1500 ${FLOOR} Z`} fill="#3a2614" opacity={0.35} />
        {Array.from({ length: 8 }).map((_, i) => (
          <path key={i} d={`M ${-400 + i * 260} ${FLOOR} L ${-1200 + i * 420} ${FLOOR + 800}`} stroke="#000" strokeWidth={3} opacity={0.5} />
        ))}
        <Glow id="ch-warm" x={760} y={SILL - 80} rx={820} ry={640} opacity={0.3} />
        <Net s={t.s} light={0.7} />
        {/* the boy */}
        <Person
          {...TUNKU}
          kind="child"
          x={520}
          y={FLOOR - 157}
          s={3.4}
          lean={30}
          head={-30 + look}
          legN={{ a: 2, b: 92 }}
          legF={{ a: -4, b: 88 }}
          toeN={-180}
          toeF={-180}
          armN={{ a: 115, b: 155 }}
          armF={{ a: 110, b: 158 }}
          light={[1, -0.3]}
          rimW={3.2}
          dress="shirt"
        />
      </View>
    </g>
  );
};

/** The boy's arm out of the window, from behind: shoulder (x0, y0) to the hand (x1, y1), the hand flat. */
const WindHand: React.FC<{ x0: number; y0: number; x1: number; y1: number; reach: number; wig: number }> = ({ x0, y0, x1, y1, reach, wig }) => {
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const tilt = ang + 8 * wig;
  const arm = (fill: string, dx: number, dy: number) => (
    <g transform={`translate(${dx} ${dy})`}>
      <path d={`M ${x0 - 30} ${y0 + 10} Q ${lerp(x0, x1, 0.55) + 20} ${lerp(y0, y1, 0.55) + 40} ${x1} ${y1}`} stroke={fill} strokeWidth={lerp(66, 44, reach)} fill="none" strokeLinecap="round" />
      <g transform={`translate(${x1} ${y1}) rotate(${tilt}) scale(1.35)`}>
        {/* palm and the fingers together, the thumb a little apart */}
        <path d="M -10 -15 C 18 -20 52 -16 74 -8 C 82 -5 82 4 74 6 C 52 12 18 16 -10 15 Z" fill={fill} />
        <path d="M 8 -12 C 18 -26 30 -30 38 -26 C 40 -22 30 -16 22 -10 Z" fill={fill} />
      </g>
    </g>
  );
  return (
    <g>
      {arm("#ffcf7a", 0, -4)}
      {arm("#06080f", 0, 0)}
    </g>
  );
};

// over his shoulder: the view wide; at beat 38 his hand goes out into the wind
const view: Shot = (t) => {
  const reach = easeInOut(inv(5.5, 8.5, t.lb));
  const wig = Math.sin(t.s / 7) * reach;
  const hx = lerp(470, 700, reach);
  const hy = lerp(1600, 1290, reach) + 16 * wig;
  return (
    <g>
      <ViewDefs />
      <View cam={camAt(t.u, [540, 980, 1.0], [560, 970, 1.07])}>
        <Landscape s={t.s} b={t.b} wind={0.9} />
        {/* the window frame, close */}
        <path d="M -300 -300 L 1380 -300 L 1380 2300 L -300 2300 Z M 70 330 L 70 1390 L 1010 1390 L 1010 330 Z" fill="#0d0a0b" fillRule="evenodd" />
        <rect x={40} y={1390} width={1000} height={34} fill="#211611" />
        <rect x={40} y={300} width={1000} height={30} fill="#1a120f" />
        {/* his hand into the wind (from his near shoulder), flat, riding the air */}
        {reach > 0.01 ? <WindHand x0={440} y0={1660} x1={hx} y1={hy} reach={reach} wig={wig} /> : null}
        {/* the back of his head and shoulders, foreground left */}
        <Person {...TUNKU} view="back" kind="child" x={300} y={1790} s={7.2} armN={{ a: lerp(10, 60, reach), b: 0, r: lerp(1, 0.4, reach) }} armF={{ a: 12, b: 6 }} light={[0.35, -1]} rimW={4} dress="shirt" />
      </View>
    </g>
  );
};

// through the window: the near frame flies past, the view rushes up to the horizon
const through: Shot = (t) => {
  const e = easeIn(t.u);
  const far = 1 + 1.6 * e;
  const near = 1 + 9 * e;
  return (
    <g>
      <ViewDefs />
      <g transform={`translate(540 ${HORIZON}) scale(${far}) translate(-540 ${-HORIZON})`}>
        <Landscape s={t.s} b={t.b} wind={1.4} />
      </g>
      <g transform={`translate(540 ${HORIZON}) scale(${near}) translate(-540 ${-HORIZON})`} opacity={1 - easeIn(inv(0.5, 1, t.u))}>
        <path d="M -300 -300 L 1380 -300 L 1380 2300 L -300 2300 Z M 70 330 L 70 1390 L 1010 1390 L 1010 330 Z" fill="#0d0a0b" fillRule="evenodd" />
        <Person {...TUNKU} view="back" kind="child" x={300} y={1790} s={7.2} armN={{ a: 60, b: 0, r: 0.4 }} armF={{ a: 12, b: 6 }} light={[0.35, -1]} rimW={4} dress="shirt" />
      </g>
      <rect x={0} y={0} width={1080} height={1920} fill="#fff1d0" opacity={0.5 * easeIn(inv(0.6, 1, t.u))} />
    </g>
  );
};

export const CHILDHOOD: Record<string, Shot> = { dark, back, side, view, through };
