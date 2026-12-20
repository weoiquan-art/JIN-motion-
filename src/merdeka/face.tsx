import React from "react";
import { C } from "./style.ts";

// Tunku's face, drawn (sixth version). JIN after v5: "他的脸我觉得最重要吧，然后这样的话画面才看起来
// 会比较高级感" — he is the only figure in the film with a face; everyone else stays a silhouette.
// Likeness from the 1957 archive (his profile at the lectern, backlit, and the front shot) and his
// official portraits of the 1950s (Wikimedia Commons): a tall songkok, browline glasses (a thick dark
// top bar, a thin metal rim below), a broad nose with a round tip and wide wings, a sparse moustache,
// full lips, big ears. The three-quarter view was measured by laying it over the mirrored portrait.
// On 31 August 1957 he wore Kedah's official dress (the baju later called Muskat: black wool, gold
// thread; Wikipedia "Malaysian cultural outfits", NST 2016 "All about Tunku") and a folded songket
// tengkolok; the archive is black and white, so its colours here are inferred: black and gold. The
// 1957 photo shows a stand collar and front edge with pale piping, a pale shoulder strap and braid at
// the cuffs, no embroidery on the chest (the hibiscus of today's Muskat is later: it became the
// national flower in 1960), so the chest is left plain.
// Light: a warm key from the side he faces (left), the gold rim from behind (right), as in the film.
// Coordinates: the bridge of the nose (nasion) at (0, 0), his chin about 300 below; he faces left.

export type Age = "child" | "young" | "mid" | "older" | "elder";
export type View = "three" | "side";
export type Expr = "calm" | "smile" | "open" | "set";
export type Headwear = "none" | "songkok" | "tengkolok";
export type Wear = "none" | "suit" | "muskat" | "baju" | "kid";

export type FaceProps = {
  /** unique prefix for this face's gradients, clips and filters */
  id: string;
  age: Age;
  view: View;
  expr?: Expr;
  /** how far the expression goes: 0 (calm) … 1 (the default), for an expression that grows */
  amount?: number;
  hat?: Headwear;
  glasses?: boolean;
  wear?: Wear;
  /** where the eyes look: -1 far left (where he faces) … 1 right */
  gaze?: number;
  /** the gold rim from behind, 0…1 */
  rim?: number;
  /** degrees about the neck, the whole bust turning: positive brings his face down (a nod), negative
   *  lifts the chin (checked on the renders of the eighth version; this said "chin up" before) */
  tilt?: number;
  x?: number;
  y?: number;
  s?: number;
};

type Pt = [number, number];
const r1 = (v: number) => (Math.round(v * 10) / 10).toString();
const pt = (p: Pt) => `${r1(p[0])} ${r1(p[1])}`;

/** A smooth curve through the points (Catmull-Rom as cubic Béziers); t < 1 pulls it tighter. */
export const curve = (pts: Pt[], closed = false, t = 1): string => {
  const n = pts.length;
  const at = (i: number): Pt => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${pt(pts[0])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * t, p1[1] + ((p2[1] - p0[1]) / 6) * t];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * t, p2[1] - ((p3[1] - p1[1]) / 6) * t];
    d += ` C ${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? `${d} Z` : d;
};
const poly = (pts: Pt[]) => `M ${pts.map(pt).join(" L ")} Z`;
const ss = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const scaleAbout = (pts: Pt[], c: Pt, sx: number, sy = sx): Pt[] => pts.map(([x, y]) => [c[0] + (x - c[0]) * sx, c[1] + (y - c[1]) * sy]);

// ------------------------------------------------------------------ build by age
type Build = {
  /** nasion → chin */
  chin: number;
  /** width of the jaw and the lower face */
  jaw: number;
  /** flesh under the jaw */
  jowl: number;
  /** fullness of the cheeks */
  cheek: number;
  nose: number;
  eye: number;
  /** creases: under the eyes, nose to mouth, the second chin */
  lines: number;
  grey: number;
  stache: number;
  ear: number;
  neck: number;
};
export const BUILD: Record<Age, Build> = {
  // about 8 (1911): a round face, big eyes, a small nose
  child: { chin: 214, jaw: 0.8, jowl: 0, cheek: 1.12, nose: 0.62, eye: 1.28, lines: 0, grey: 0, stache: 0, ear: 0.9, neck: 0.66 },
  // about 20 (Cambridge, 1920s): lean
  young: { chin: 272, jaw: 0.9, jowl: 0, cheek: 0.86, nose: 0.93, eye: 1.02, lines: 0.12, grey: 0, stache: 0, ear: 1, neck: 0.86 },
  // about 35 (1938)
  mid: { chin: 286, jaw: 0.96, jowl: 0.25, cheek: 0.95, nose: 0.98, eye: 1, lines: 0.38, grey: 0.04, stache: 0.75, ear: 1, neck: 0.95 },
  // about 46 (1949)
  older: { chin: 294, jaw: 1, jowl: 0.6, cheek: 1, nose: 1, eye: 1, lines: 0.66, grey: 0.22, stache: 1, ear: 1.02, neck: 1 },
  // 53–54 (1956–57)
  elder: { chin: 305, jaw: 1.03, jowl: 1, cheek: 1.05, nose: 1.02, eye: 1, lines: 0.9, grey: 0.42, stache: 1, ear: 1.04, neck: 1.05 },
};
const DEFAULT_HAT: Record<Age, Headwear> = { child: "none", young: "none", mid: "songkok", older: "songkok", elder: "songkok" };
// glasses: seen in every photo from the early 1950s on; before that not checked (no dated photo found)
const DEFAULT_GLASSES: Record<Age, boolean> = { child: false, young: false, mid: false, older: true, elder: true };

// skin: lit, mid, shadow, deep; lips
const SKIN = { hi: "#e0ae84", light: "#bb8460", mid: "#93603f", dark: "#603827", deep: "#3a1f16", lip: "#80483a", lipHi: "#ad6c56", line: "#2a140f" };
const HAIR = { black: "#141012", grey: "#8b8682" };
const VELVET = { base: "#0c0b11", sheen: "#3a3542" };
const SONGKET = { base: "#170f1a", fold: "#09060b", gold: C.gold };

// ------------------------------------------------------------------ defs shared by a face
const Defs: React.FC<{ id: string; lightX: [number, number] }> = ({ id, lightX }) => (
  <defs>
    <linearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1={lightX[0]} y1={0} x2={lightX[1]} y2={0}>
      <stop offset="0%" stopColor={SKIN.light} />
      <stop offset="42%" stopColor={SKIN.mid} />
      <stop offset="78%" stopColor={SKIN.dark} />
      <stop offset="100%" stopColor={SKIN.deep} />
    </linearGradient>
    <linearGradient id={`${id}-neck`} gradientUnits="userSpaceOnUse" x1={0} y1={250} x2={0} y2={460}>
      <stop offset="0%" stopColor={SKIN.deep} />
      <stop offset="45%" stopColor={SKIN.dark} />
      <stop offset="100%" stopColor={SKIN.mid} />
    </linearGradient>
    <linearGradient id={`${id}-velvet`} gradientUnits="userSpaceOnUse" x1={lightX[0]} y1={0} x2={lightX[1]} y2={0}>
      <stop offset="0%" stopColor="#24212b" />
      <stop offset="18%" stopColor={VELVET.base} />
      <stop offset="100%" stopColor="#050408" />
    </linearGradient>
    <linearGradient id={`${id}-lens`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fff6dc" stopOpacity={0.32} />
      <stop offset="35%" stopColor="#fff6dc" stopOpacity={0.06} />
      <stop offset="60%" stopColor="#fff6dc" stopOpacity={0} />
      <stop offset="100%" stopColor="#fff6dc" stopOpacity={0.1} />
    </linearGradient>
    <pattern id={`${id}-songket`} width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <rect width="44" height="44" fill={SONGKET.base} />
      <path d="M 0 22 L 44 22" stroke={SONGKET.gold} strokeWidth={1} opacity={0.14} />
      <path d="M 22 15 L 29 22 L 22 29 L 15 22 Z" fill="none" stroke={SONGKET.gold} strokeWidth={1.1} opacity={0.28} />
      <circle cx="22" cy="22" r="1.6" fill={SONGKET.gold} opacity={0.5} />
      <circle cx="0" cy="0" r="1.2" fill={SONGKET.gold} opacity={0.25} />
      <circle cx="44" cy="44" r="1.2" fill={SONGKET.gold} opacity={0.25} />
    </pattern>
    <filter id={`${id}-b3`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3" />
    </filter>
    <filter id={`${id}-b8`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="8" />
    </filter>
    <filter id={`${id}-b16`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="16" />
    </filter>
    <filter id={`${id}-b28`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="28" />
    </filter>
  </defs>
);

/// ------------------------------------------------------------------ the three-quarter view
// Turned about 25° to his right (our left), as in his official portrait of the early 1950s, mirrored.
// Every point was measured by laying the drawing over that portrait (nasion at 0,0, chin 300 below):
// browline glasses with thin dark bars and end pieces that stick out past the lenses; open eyes with
// big irises; the brows showing above the bars; a round-tipped nose whose near wing reaches x 41; a
// sparse moustache; full lips (the line at y 189); a tapering jaw; the ear from x 271 to 369, y 24 to
// 195; the songkok's lower edge arching up to y -133 over the forehead, its top flat at y -360, its
// back corner well rounded.
const Three: React.FC<Required<Omit<FaceProps, "x" | "y" | "s">>> = (p) => {
  const b = BUILD[p.age];
  const { id } = p;
  const k = b.chin / 305;
  const open = p.expr === "open" ? p.amount : 0;
  const smile = p.expr === "smile" ? p.amount : 0;
  const set = p.expr === "set" ? p.amount : 0;
  const drop = 30 * open;
  // below the eyes the face is shorter when young (k)
  const Yk = ([x, y]: Pt): Pt => [x, y > 0 ? y * k : y];
  // below the cheekbones a young jaw is narrower (b.jaw); a shout drops the jaw
  const L = ([x, y]: Pt): Pt => {
    const yy = y + drop * ss(184, 204, y);
    const xx = x + (30 + (x - 30) * b.jaw - x) * ss(60, 200, y);
    return Yk([xx, yy]);
  };
  const LL = (pts: Pt[]) => pts.map(L);
  const YY = (pts: Pt[]) => pts.map(Yk);
  const cf = 0.88 + 0.12 * b.cheek;
  const jw = b.jowl;
  const sil: string[] = [];
  const child = p.age === "child";
  const hat = p.hat;

  // the head: the far side of the face, the chin, the near jaw; behind the ear; over the cranium
  const head = curve(
    [
      ...LL([[-76, -58], [-82, -20], [-90, 30], [-96 * cf, 90], [-94 * cf, 130], [-88 * cf, 165], [-78, 200], [-58, 248], [-26, 288], [8, 301], [40, 302], [100, 304 + 4 * jw], [168, 294 + 6 * jw], [228, 268 + 6 * jw], [266, 234], [282, 200]]),
      ...YY([[300, 214], [336, 206], [362, 150], [370, 60], [368, -20], [364, -110], [334, -196], [276, -254], [196, -286], [110, -294], [30, -280], [-26, -248], [-56, -196], [-70, -130]]),
    ],
    true,
  );
  sil.push(head);

  // the neck, behind the jaw
  const nw = (1 - b.neck) * 60;
  const neck = curve(
    YY([[44 + nw, 280], [32 + nw, 360], [26 + nw, 470], [160, 500], [292 - nw, 470], [300 - nw, 330], [326 - nw, 222], [250, 200], [120, 240]]),
    true,
  );
  sil.push(neck);

  // the ear: its top level with the glasses, the lobe level with the mouth
  const earC: Pt = [320, 110];
  const E = (q: Pt[]) => YY(scaleAbout(q, earC, b.ear));
  const ear = curve(E([[276, 40], [300, 24], [336, 26], [360, 46], [369, 86], [364, 130], [346, 168], [318, 192], [292, 196], [282, 180], [280, 140], [276, 100], [272, 64]]), true);
  sil.push(ear);
  const helixIn = curve(E([[284, 46], [304, 34], [334, 36], [354, 56], [361, 94], [356, 132]]));
  const antihelix = curve(E([[296, 54], [328, 50], [348, 74], [348, 114], [334, 146], [314, 162]]));
  const concha = curve(E([[288, 98], [310, 92], [326, 112], [320, 140], [298, 146], [286, 124]]), true);
  const lobe = E([[300, 182]])[0];
  const tragus = E([[281, 116]])[0];

  // hair under a hat: the grey temple and sideburn between the hat and the ear
  const hairUnder = curve(YY([[205, -108], [280, -80], [345, -35], [364, -10], [356, 18], [332, 26], [300, 28], [286, 42], [278, 84], [264, 84], [252, 34], [234, -30], [214, -80]]), true);
  // a bare head (the boy, the student): the hairline over the forehead, combed back
  const hl = child ? -150 : -165;
  const hairBare = curve(
    YY([[-72, -110], [-62, hl + 12], [-20, hl - 4], [60, hl - 10], [150, hl], [210, hl + 30], [236, -80], [250, -20], [262, 40], [278, 84], [286, 44], [300, 26], [340, 24], [368, 40], [380, 0], [386, -80], [372, -176], [334, -238], [274, -280], [190, -306], [100, -312], [16, -298], [-44, -264], [-70, -214], [-80, -160]]),
    true,
  );
  if (hat === "none") sil.push(hairBare);

  // eyes: open, the irises big; the upper lid comes down when he smiles or sets his jaw
  type Eye = { white: string; upper: string; lower: string; crease: string; bag: string; iris: Pt; r: number; rx: number };
  const eye = (up: Pt[], dn: Pt[], crease: Pt[], bag: Pt[], iris: Pt, r: number, rx: number): Eye => {
    const c: Pt = [(up[0][0] + up[up.length - 1][0]) / 2, 12];
    const S = (q: Pt[]) => YY(scaleAbout(q, c, b.eye));
    const lid = -3 * open + 3 * smile + 2.5 * set;
    const upper = S(up.map(([x, y], i): Pt => (i === 0 || i === up.length - 1 ? [x, y] : [x, y + lid])));
    const lower = S(dn.map(([x, y], i): Pt => (i === 0 || i === dn.length - 1 ? [x, y] : [x, y - 4 * smile])));
    const white = `${curve(upper)} ${curve(lower).replace(/^M [^C]+/, "")} Z`;
    const ic = S([[iris[0] + p.gaze * 7, iris[1]]])[0];
    return { white, upper: curve(upper), lower: curve(lower), crease: curve(S(crease.map(([x, y], i): Pt => [x, y + (i === 0 || i === crease.length - 1 ? 0 : lid * 0.6)]))), bag: curve(S(bag)), iris: ic, r: r * b.eye, rx };
  };
  const eF = eye(
    [[-30, 14], [-44, 2], [-60, -2], [-74, 2], [-81, 10]],
    [[-81, 10], [-68, 21], [-50, 24], [-36, 20], [-30, 14]],
    [[-32, 8], [-46, -7], [-62, -11], [-79, -2]],
    [[-34, 31], [-52, 36], [-72, 31]],
    [-58, 10],
    12,
    0.8,
  );
  const eN = eye(
    [[52, 17], [62, 5], [78, 0], [94, 4], [104, 13]],
    [[104, 13], [94, 25], [78, 29], [62, 26], [52, 17]],
    [[54, 10], [64, -5], [80, -9], [100, -1]],
    [[58, 37], [78, 42], [98, 35]],
    [77, 14],
    12.5,
    0.92,
  );

  // brows: above the bars of his glasses; up when he shouts, down at the inner end when he is set
  const browUp = -6 * open - 1 * smile;
  const brow = (pts: Pt[], wIn: number, wOut: number) => {
    const n = pts.length - 1;
    const q: Pt[] = pts.map(([x, y], i): Pt => [x, y + browUp + (i === 0 ? 3 * set : 0)]);
    const top: Pt[] = q.map(([x, y], i): Pt => [x, y - (wIn + ((wOut - wIn) * i) / n) / 2]);
    const bot: Pt[] = q.map(([x, y], i): Pt => [x, y + (wIn + ((wOut - wIn) * i) / n) / 2]).reverse();
    return `${curve(top)} L ${pt(bot[0])} ${curve(bot).replace(/^M [^C]+/, "")} Z`;
  };
  const browFPts: Pt[] = [[-26, -34], [-50, -40], [-78, -36]];
  const browNPts: Pt[] = [[18, -33], [66, -40], [116, -36]];
  const browF = brow(browFPts, 9, 5);
  const browN = brow(browNPts, 10, 5);
  // the hairs: along each brow from the inner end, rising there and lying flat towards the tail
  const browHairs = [browFPts, browNPts].flatMap((q, j) => {
    const n = j ? 30 : 18;
    const dir = j ? 1 : -1;
    return Array.from({ length: n }).map((_, i) => {
      const t = i / (n - 1);
      const x = q[0][0] + (q[2][0] - q[0][0]) * t;
      const y = (1 - t) * (1 - t) * q[0][1] + 2 * (1 - t) * t * q[1][1] + t * t * q[2][1] + browUp + (t < 0.1 ? 3 * set : 0) + (((i * 7) % 5) - 2) * 1.2;
      const len = 9 - 4 * t;
      const ang = (-60 + 50 * t) * (Math.PI / 180);
      return { d: `M ${r1(x)} ${r1(y + 3)} l ${r1(dir * Math.cos(ang) * len)} ${r1(Math.sin(ang) * len)}`, o: 0.75 - 0.35 * t };
    });
  });

  // nose: a round tip, the near wing out to x 41
  const nk = b.nose;
  const NS = (q: Pt[]) => LL(scaleAbout(q, [0, 30], nk));
  const tip = NS([[-28, 100]])[0];
  const noseFar = curve(NS([[-8, 16], [-18, 48], [-32, 78], [-44, 98], [-46, 110], [-38, 120]]));
  const noseNearPlane = curve(NS([[8, 14], [16, 40], [24, 70], [40, 92], [44, 108], [36, 122], [16, 126], [-2, 118], [2, 60]]), true);
  const alaN = curve(NS([[20, 84], [34, 86], [43, 100], [42, 116], [32, 125], [16, 128]]));
  const alaF = curve(NS([[-50, 104], [-60, 110], [-60, 120], [-50, 124]]));
  const nostrilN = curve(NS([[-22, 117], [-8, 112], [8, 114], [16, 121], [6, 127], [-12, 126]]), true);
  const nostrilF = curve(NS([[-56, 115], [-48, 111], [-42, 117], [-50, 121]]), true);
  const underNose = NS([[-6, 134]])[0];

  // mouth (the line at y 189) and the sparse moustache above it
  const corner = -6 * smile + 3 * set;
  const mouthLine = curve(LL([[-60, 191 + corner], [-30, 187], [0, 190], [34, 188], [64, 186 + corner]]));
  const upperLip = curve(LL([[-60, 191 + corner], [-34, 180], [-8, 177], [4, 175], [18, 177], [40, 179], [64, 186 + corner], [36, 189], [2, 191], [-30, 190]]), true);
  const lowerLip = curve(LL([[-52, 193], [-26, 205 - 2 * set], [6, 210 - 3 * set], [38, 205 - 2 * set], [58, 193], [34, 196], [2, 197], [-28, 196]]), true);
  const mouthOpen = curve(LL([[-50, 188], [-24, 182], [8, 183], [40, 184], [58, 190], [48, 212], [20, 224], [-14, 222], [-40, 210]]), true);
  // the upper teeth stay with the upper jaw
  const U = ([x, y]: Pt): Pt => Yk([x + (30 + (x - 30) * b.jaw - x) * ss(60, 200, y), y]);
  const teeth = curve([[-38, 184], [8, 182], [46, 185], [42, 196], [8, 197], [-34, 196]].map((q) => U(q as Pt)), true);
  const tongue = L([4, 218]);
  const lowerLipOpen = curve(LL([[-40, 212], [-10, 224], [24, 224], [52, 212], [26, 236], [-14, 236]]), true);
  const stache = curve(LL([[-62, 172], [-48, 151], [-16, 141], [20, 141], [46, 151], [58, 174], [24, 175], [0, 172], [-32, 176]]), true, 0.8);

  // creases
  const nlN = curve(LL([[42, 112], [58, 140 - 4 * smile], [72, 178], [78, 212]]));
  const nlF = curve(LL([[-58, 120], [-70, 152], [-74, 190]]));
  const chinCrease = curve(LL([[-20, 226], [8, 222], [34, 226]]));
  const dblChin = curve(LL([[44, 318], [130, 314], [220, 290]]));

  // headwear: the songkok sits low behind, its lower edge arching over the forehead
  const rimEdge: Pt[] = [[-76, -58], [-42, -100], [-4, -122], [54, -133], [104, -133], [162, -126], [212, -110], [282, -80], [340, -36], [362, -14]];
  const songkok = curve([...rimEdge, [368, -60], [367, -140], [362, -204], [350, -242], [324, -278], [288, -310], [244, -337], [196, -356], [60, -362], [-18, -360], [-30, -352], [-36, -330], [-46, -260], [-58, -180], [-70, -100]], true, 0.5);
  // the tengkolok of 1957: a band of pleated songket over the brow, the crown above, its peak behind
  const tengkolok = curve([...rimEdge, [368, -60], [372, -200], [384, -300], [424, -392], [360, -374], [180, -378], [-30, -362], [-52, -320], [-64, -200], [-70, -110]], true, 0.5);
  const tkBand = curve([...rimEdge, [368, -100], [300, -176], [140, -214], [-20, -212], [-56, -190], [-68, -120]], true, 0.6);
  const hatPath = hat === "songkok" ? songkok : hat === "tengkolok" ? tengkolok : null;
  if (hatPath) sil.push(hatPath);

  // clothes: the collar close under the jaw; higher still for a short neck (the boy)
  const wear = p.wear;
  const lift = -20 - (1 - k) * 330;
  const shoulderPts: Pt[] = [[56, 380], [-40, 420], [-190, 470], [-260, 560], [-290, 760], [700, 760], [670, 560], [600, 470], [440, 410], [334, 380], [200, 430]];
  const shoulders = curve(shoulderPts, true);
  if (wear !== "none") sil.push(curve(shoulderPts.map(([x, y]): Pt => [x, y + lift]), true));

  const ink = (o: number) => ({ stroke: SKIN.line, strokeOpacity: o, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const });
  const at = (q: Pt) => L(q);
  // the moustache's bristles: short, sparse, black and grey
  const bristles = Array.from({ length: 90 }).map((_, i) => {
    const row = i % 3;
    const x0 = -58 + (i / 3) * 3.75 + row * 1.1 + (((i * 13) % 7) - 3) * 0.5;
    const edge = Math.abs(x0 + 6) / 50; // thinner towards the corners
    const y0 = 142 + row * 8 + edge * 8 + ((i * 7) % 5);
    const lean = (x0 + 6) * 0.06;
    const grey = (i * 37) % 11 < 4 + 4 * b.grey;
    return { a: L([x0, y0]), d: [lean, 5 + ((i * 5) % 3)] as Pt, grey, o: 0.62 - 0.35 * edge };
  });

  return (
    <g>
      {/* the gold rim from behind: the whole outline in gold, shifted up and right, under everything */}
      {p.rim > 0 ? (
        <g>
          <g transform="translate(10 -6)" filter={`url(#${id}-b8)`} opacity={0.5 * p.rim}>
            {sil.map((d, i) => (
              <path key={i} d={d} fill={C.goldHi} />
            ))}
          </g>
          <g transform="translate(5 -3)" opacity={p.rim}>
            {sil.map((d, i) => (
              <path key={i} d={d} fill={C.gold} />
            ))}
          </g>
        </g>
      ) : null}

      {/* neck, in the jaw's shadow */}
      <path d={neck} fill={`url(#${id}-neck)`} />
      <clipPath id={`${id}-neckclip`}>
        <path d={neck} />
      </clipPath>
      <g clipPath={`url(#${id}-neckclip)`}>
        <path d={curve(LL([[0, 270], [100, 330], [240, 306], [420, 200], [420, 120], [0, 120]]), true)} fill={SKIN.deep} opacity={0.85} filter={`url(#${id}-b16)`} />
        <ellipse cx={110} cy={410} rx={70} ry={40} fill={SKIN.light} opacity={0.22} filter={`url(#${id}-b16)`} />
      </g>

      <g transform={`translate(0 ${r1(lift)})`}>
        {wear === "suit" ? <Suit id={id} shoulders={shoulders} /> : null}
        {wear === "muskat" ? <Muskat id={id} shoulders={shoulders} /> : null}
        {wear === "baju" ? <Baju id={id} shoulders={shoulders} cream /> : null}
        {wear === "kid" ? <Baju id={id} shoulders={shoulders} cream={false} /> : null}
      </g>

      {/* head: lit from the left, shaped by soft planes of shadow */}
      <path d={head} fill={`url(#${id}-skin)`} />
      <clipPath id={`${id}-headclip`}>
        <path d={head} />
      </clipPath>
      <g clipPath={`url(#${id}-headclip)`}>
        {/* the side of the head, from the temple down past the cheekbone to the jaw */}
        <path d={curve(LL([[150, -150], [128, -30], [146, 70], [184, 160], [214, 240], [244, 320], [460, 320], [460, -150]]), true, 0.7)} fill={SKIN.deep} opacity={0.42} filter={`url(#${id}-b16)`} />
        <ellipse cx={320} cy={Yk([0, 150])[1]} rx={50} ry={60} fill="#3d5277" opacity={0.08} filter={`url(#${id}-b16)`} />
        {/* the light on the forehead; its lines */}
        <ellipse cx={20} cy={-88} rx={110} ry={34} fill={SKIN.hi} opacity={0.32} filter={`url(#${id}-b16)`} />
        {b.lines > 0.4 ? (
          <g>
            <path d={curve([[-40, -70], [50, -80], [140, -72]])} {...ink(0.1 * b.lines)} strokeWidth={2} />
            <path d={curve([[-30, -94], [50, -104], [130, -96]])} {...ink(0.08 * b.lines)} strokeWidth={2} />
          </g>
        ) : null}
        {/* the eye sockets */}
        <ellipse cx={-56} cy={Yk([0, 8])[1]} rx={34} ry={24} fill={SKIN.deep} opacity={0.38} filter={`url(#${id}-b8)`} />
        <ellipse cx={78} cy={Yk([0, 12])[1]} rx={40} ry={26} fill={SKIN.deep} opacity={0.42} filter={`url(#${id}-b8)`} />
        {/* the cheeks: the far one in the key light, the near one catching it high */}
        <ellipse cx={at([-66, 70])[0]} cy={at([-66, 70])[1]} rx={30 * cf} ry={44 * k} fill={SKIN.hi} opacity={0.3 + 0.1 * smile} filter={`url(#${id}-b16)`} />
        <ellipse cx={at([120, 64])[0]} cy={at([120, 64])[1]} rx={46} ry={34 * k} fill={SKIN.light} opacity={0.28 + 0.12 * smile} filter={`url(#${id}-b16)`} />
        {/* the nose: its turned side, its shadow on the lip, the light on the bridge and the tip */}
        <path d={noseNearPlane} fill={SKIN.deep} opacity={0.4} filter={`url(#${id}-b3)`} />
        <ellipse cx={underNose[0]} cy={underNose[1]} rx={42 * nk} ry={7 * k} fill={SKIN.deep} opacity={0.55} filter={`url(#${id}-b3)`} />
        <path d={curve(NS([[-2, 12], [-8, 40], [-18, 72], [-26, 90]]))} stroke={SKIN.hi} strokeWidth={9} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b3)`} />
        <ellipse cx={tip[0]} cy={tip[1]} rx={22 * nk} ry={18 * nk * k} fill={SKIN.light} opacity={0.55} filter={`url(#${id}-b3)`} />
        {/* under the lower lip, the chin, under the jaw */}
        <ellipse cx={at([4, 216])[0]} cy={at([4, 216])[1]} rx={30} ry={6 * k} fill={SKIN.deep} opacity={0.3} filter={`url(#${id}-b3)`} />
        <ellipse cx={at([8, 264])[0]} cy={at([8, 264])[1]} rx={30} ry={18 * k} fill={SKIN.hi} opacity={0.28} filter={`url(#${id}-b8)`} />
        <path d={curve(LL([[-80, 236], [0, 306], [200, 292], [300, 196]]))} stroke={SKIN.deep} strokeWidth={24} strokeOpacity={0.45} fill="none" filter={`url(#${id}-b16)`} />
        {/* the far edge turns away from us */}
        <path d={curve(LL([[-82, -20], [-90, 30], [-96 * cf, 90], [-94 * cf, 130], [-88 * cf, 165], [-78, 200], [-58, 248]]))} stroke={SKIN.dark} strokeWidth={8} strokeOpacity={0.3} fill="none" filter={`url(#${id}-b3)`} />
      </g>

      {/* hair, before the ear and the hat */}
      {hat === "none" ? (
        <HairBare id={id} d={hairBare} child={child} />
      ) : (
        <g>
          <path d={hairUnder} fill="#2a2523" />
          <clipPath id={`${id}-hairclip`}>
            <path d={hairUnder} />
          </clipPath>
          <g clipPath={`url(#${id}-hairclip)`}>
            <ellipse cx={262} cy={-40} rx={60} ry={100} fill={HAIR.grey} opacity={0.12 + 0.55 * b.grey} filter={`url(#${id}-b16)`} />
            {Array.from({ length: 14 }).map((_, i) => (
              <path key={i} d={`M ${208 + i * 5} ${-120 + i * 13} q 50 ${8 + (i % 3) * 4} 140 ${40 - (i % 4) * 6}`} stroke={HAIR.grey} strokeWidth={1.4} strokeOpacity={0.08 + 0.3 * b.grey} fill="none" />
            ))}
          </g>
        </g>
      )}

      {/* the ear */}
      <path d={ear} fill={`url(#${id}-skin)`} />
      <path d={ear} fill={SKIN.mid} opacity={0.3} />
      <path d={helixIn} stroke={SKIN.deep} strokeWidth={8} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b3)`} />
      <path d={concha} fill={SKIN.deep} opacity={0.4} filter={`url(#${id}-b8)`} />
      <path d={antihelix} stroke={SKIN.light} strokeOpacity={0.45} strokeWidth={8} fill="none" filter={`url(#${id}-b3)`} />
      <path d={antihelix} {...ink(0.3)} strokeWidth={2.2} transform="translate(3 2)" />
      <ellipse cx={tragus[0]} cy={tragus[1]} rx={6} ry={11 * k} fill={SKIN.mid} />
      <ellipse cx={lobe[0]} cy={lobe[1]} rx={12} ry={8} fill={SKIN.light} opacity={0.3} filter={`url(#${id}-b3)`} />

      {/* eyes */}
      {[eF, eN].map((e, i) => (
        <g key={i}>
          <path d={e.white} fill="#c2b19a" />
          <clipPath id={`${id}-eye${i}`}>
            <path d={e.white} />
          </clipPath>
          <g clipPath={`url(#${id}-eye${i})`}>
            <ellipse cx={e.iris[0]} cy={e.iris[1]} rx={e.r * e.rx} ry={e.r} fill="#2f1b13" />
            <ellipse cx={e.iris[0]} cy={e.iris[1]} rx={e.r * e.rx * 0.48} ry={e.r * 0.5} fill="#0a0504" />
            <circle cx={e.iris[0] - e.r * 0.32} cy={e.iris[1] - e.r * 0.4} r={e.r * 0.22} fill="#fff4de" opacity={0.9} />
            <path d={e.upper} stroke={SKIN.deep} strokeWidth={10} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b3)`} />
          </g>
          <path d={e.upper} {...ink(0.95)} strokeWidth={4} />
          <path d={e.lower} {...ink(0.3)} strokeWidth={1.8} />
          <path d={e.crease} {...ink(0.45)} strokeWidth={2.2} />
          {b.lines > 0.2 ? (
            <g>
              <path d={e.bag} stroke={SKIN.deep} strokeOpacity={0.3 * b.lines} strokeWidth={7} fill="none" filter={`url(#${id}-b3)`} />
              <path d={e.bag} {...ink(0.18 * b.lines)} strokeWidth={1.8} />
            </g>
          ) : null}
        </g>
      ))}
      <path d={browF} fill="#241b18" opacity={0.6} filter={`url(#${id}-b3)`} />
      <path d={browN} fill="#241b18" opacity={0.66} filter={`url(#${id}-b3)`} />
      <path d={browF} fill="#1a1311" opacity={0.45} />
      <path d={browN} fill="#1a1311" opacity={0.5} />
      {browHairs.map((h, i) => (
        <path key={i} d={h.d} stroke="#120c0a" strokeWidth={1.6} strokeOpacity={h.o * 0.45} strokeLinecap="round" fill="none" />
      ))}

      {/* nose lines */}
      <path d={noseFar} stroke={SKIN.deep} strokeWidth={5} strokeOpacity={0.32} fill="none" filter={`url(#${id}-b3)`} />
      <path d={alaN} {...ink(0.5)} strokeWidth={2.6} />
      <path d={alaF} {...ink(0.35)} strokeWidth={2.2} />
      <path d={nostrilN} fill="#2a130d" opacity={0.75} filter={`url(#${id}-b3)`} />
      <path d={nostrilN} fill="#1b0d09" opacity={0.7} transform={`translate(${r1(-3 * nk)} ${r1(1)}) scale(1)`} clipPath={`url(#${id}-nostclip)`} />
      <clipPath id={`${id}-nostclip`}>
        <path d={curve(NS([[-18, 117], [-6, 114], [6, 116], [10, 121], [2, 125], [-10, 124]]), true)} />
      </clipPath>
      <path d={nostrilF} fill="#2a130d" opacity={0.6} filter={`url(#${id}-b3)`} />
      <ellipse cx={tip[0] - 5 * nk} cy={tip[1] - 8 * nk * k} rx={10 * nk} ry={7 * nk} fill={SKIN.hi} opacity={0.8} filter={`url(#${id}-b3)`} />

      {/* creases */}
      <path d={nlN} stroke={SKIN.deep} strokeWidth={12} strokeOpacity={0.18 + 0.25 * b.lines + 0.1 * smile} fill="none" transform="translate(6 2)" filter={`url(#${id}-b8)`} />
      <path d={nlN} {...ink(0.06 + 0.14 * b.lines + 0.12 * smile)} strokeWidth={2} />
      <path d={nlF} stroke={SKIN.deep} strokeWidth={8} strokeOpacity={0.1 + 0.15 * b.lines} fill="none" filter={`url(#${id}-b3)`} />
      {b.lines > 0.5 ? <path d={dblChin} {...ink(0.22 * b.lines)} strokeWidth={2.2} /> : null}

      {/* mouth */}
      {open ? (
        <g>
          <path d={mouthOpen} fill="#1c0b09" />
          <clipPath id={`${id}-mouthclip`}>
            <path d={mouthOpen} />
          </clipPath>
          <g clipPath={`url(#${id}-mouthclip)`}>
            <ellipse cx={tongue[0]} cy={tongue[1]} rx={34} ry={12} fill="#5e2620" opacity={0.75} />
            <path d={teeth} fill="#d6c8b2" />
            <path d={teeth} fill="none" stroke="#1c0b09" strokeWidth={2} strokeOpacity={0.35} />
          </g>
          <path d={upperLip} fill={SKIN.lip} />
          <path d={lowerLipOpen} fill={SKIN.lip} />
          <ellipse cx={at([8, 230])[0]} cy={at([8, 230])[1]} rx={18} ry={4} fill={SKIN.lipHi} opacity={0.5} filter={`url(#${id}-b3)`} />
        </g>
      ) : (
        <g>
          <path d={upperLip} fill={SKIN.lip} opacity={0.92} />
          <path d={lowerLip} fill={SKIN.lip} />
          <ellipse cx={at([8, 201])[0]} cy={at([8, 201])[1]} rx={22} ry={5} fill={SKIN.lipHi} opacity={0.5} filter={`url(#${id}-b3)`} />
          <path d={mouthLine} {...ink(0.8)} strokeWidth={3} />
          {b.lines > 0.3 ? <path d={chinCrease} {...ink(0.16 * b.lines)} strokeWidth={2} /> : null}
        </g>
      )}
      {b.stache > 0 ? (
        <g opacity={b.stache}>
          <path d={stache} fill="#231b18" opacity={0.5} filter={`url(#${id}-b8)`} />
          <path d={stache} fill="#1d1614" opacity={0.42} filter={`url(#${id}-b3)`} />
          {bristles.map((q, i) => (
            <path key={i} d={`M ${r1(q.a[0])} ${r1(q.a[1])} l ${r1(q.d[0])} ${r1(q.d[1] * k)}`} stroke={q.grey ? "#7d7773" : "#120c0a"} strokeWidth={1.4} strokeOpacity={q.o * 0.6} strokeLinecap="round" />
          ))}
        </g>
      ) : null}

      {p.glasses ? <Glasses3 id={id} k={k} /> : null}

      {hat === "songkok" ? <Songkok id={id} d={songkok} rim={rimEdge} /> : null}
      {hat === "tengkolok" ? <Tengkolok id={id} d={tengkolok} band={tkBand} rim={rimEdge} /> : null}
    </g>
  );
};

const HairBare: React.FC<{ id: string; d: string; child: boolean }> = ({ id, d, child }) => (
  <g>
    <path d={d} fill={HAIR.black} />
    <clipPath id={`${id}-bareclip`}>
      <path d={d} />
    </clipPath>
    <g clipPath={`url(#${id}-bareclip)`}>
      {/* sheen along the combed-back hair, lit from the left */}
      {Array.from({ length: 10 }).map((_, i) => (
        <path key={i} d={curve([[-60 + i * 6, -150 - i * 15], [80, -176 - i * 14], [240, -150 - i * 12], [400, -90 - i * 8]])} stroke="#6d6460" strokeWidth={child ? 3 : 2.4} strokeOpacity={0.22} fill="none" />
      ))}
      <ellipse cx={40} cy={-250} rx={130} ry={40} fill="#8a7f78" opacity={0.2} filter={`url(#${id}-b16)`} />
      {/* the student's parting on the far side; the boy's hair is cropped short */}
      {child ? null : <path d={curve([[-30, -176], [30, -240], [140, -290]])} stroke="#050405" strokeWidth={2} strokeOpacity={0.5} fill="none" />}
    </g>
  </g>
);

// browline glasses, as in the portrait: thin dark bars over the lenses, end pieces sticking out past
// them (with two little rivets), a thin metal rim round the rest of each lens, small nose pads
const Glasses3: React.FC<{ id: string; k: number }> = ({ id, k }) => {
  const Y = (pts: Pt[]) => pts.map(([x, y]): Pt => [x, y > 0 ? y * k : y]);
  const lensF = Y([[-25, -10], [-120, -12], [-122, 20], [-118, 58], [-104, 82], [-80, 88], [-50, 86], [-32, 76], [-26, 50], [-25, 16]]);
  const lensN = Y([[10, -7], [112, -9], [114, 24], [108, 62], [92, 88], [66, 96], [36, 92], [16, 76], [10, 48], [9, 14]]);
  const barF = curve([[-19, -18], [-60, -25], [-104, -24], [-130, -17], [-143, -8], [-144, 12], [-132, 16], [-124, 2], [-100, -10], [-60, -12], [-19, -8]], true, 0.5);
  const barN = curve([[6, -16], [50, -21], [96, -21], [122, -15], [133, -6], [134, 10], [124, 12], [118, -1], [96, -8], [50, -9], [6, -6]], true, 0.5);
  return (
    <g>
      {[lensF, lensN].map((l, i) => (
        <g key={i}>
          <path d={curve(l, true, 0.8)} fill={`url(#${id}-lens)`} />
          <path d={curve(l, true, 0.8)} stroke="#2a2520" strokeWidth={4} fill="none" opacity={0.5} />
          <path d={curve(l, true, 0.8)} stroke="#cdbb94" strokeWidth={2.2} fill="none" />
        </g>
      ))}
      {/* the nose pads */}
      <ellipse cx={-22} cy={28 * k} rx={4} ry={7} fill="#d9d2c3" opacity={0.7} />
      <ellipse cx={16} cy={31 * k} rx={4} ry={7} fill="#d9d2c3" opacity={0.6} />
      {/* the bars */}
      {[barF, barN].map((d, i) => (
        <g key={i}>
          <path d={d} fill="#0b0a0d" />
          <path d={d} fill="none" stroke="#3a3540" strokeWidth={1.4} />
        </g>
      ))}
      <path d={curve([[-22, -18], [-60, -23], [-104, -22], [-128, -16]])} stroke="#6a6474" strokeWidth={2} strokeOpacity={0.7} fill="none" />
      <path d={curve([[8, -15], [50, -19], [96, -19], [120, -14]])} stroke="#6a6474" strokeWidth={2.2} strokeOpacity={0.8} fill="none" />
      {[
        [-134, 0],
        [-126, 0],
        [112, 1],
        [120, 1],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.2} fill="#d9d2c3" />
      ))}
      {/* the bridge, and the arm back over the temple to the ear */}
      <path d={curve([[-22, -4], [-8, -10], [8, -4]])} stroke="#cdbb94" strokeWidth={3.5} fill="none" />
      <path d={curve([[133, 2], [210, 8], [290, 16 * k]])} stroke="#0b0a0d" strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* the glint */}
      <path d={`M 22 ${r1(80 * k)} l 16 ${r1(-22 * k)}`} stroke="#fff3cf" strokeWidth={4} strokeOpacity={0.28} fill="none" strokeLinecap="round" />
      <path d={`M 32 ${r1(86 * k)} l 8 ${r1(-11 * k)}`} stroke="#fff3cf" strokeWidth={3} strokeOpacity={0.2} fill="none" strokeLinecap="round" />
      <path d={`M -112 ${r1(66 * k)} l 12 ${r1(-18 * k)}`} stroke="#fff3cf" strokeWidth={3.5} strokeOpacity={0.24} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Songkok: React.FC<{ id: string; d: string; rim: Pt[] }> = ({ id, d, rim }) => (
  <g>
    <path d={d} fill={`url(#${id}-velvet)`} />
    <clipPath id={`${id}-hatclip`}>
      <path d={d} />
    </clipPath>
    <g clipPath={`url(#${id}-hatclip)`}>
      {/* velvet shines at its edges: the side in the key light, the top */}
      <path d={curve([[-26, -356], [-44, -250], [-66, -100]])} stroke={VELVET.sheen} strokeWidth={44} strokeOpacity={0.7} fill="none" filter={`url(#${id}-b16)`} />
      <path d={curve([[-20, -362], [160, -362], [300, -320]])} stroke={VELVET.sheen} strokeWidth={12} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b8)`} />
      <path d={curve(rim)} stroke="#000" strokeWidth={8} fill="none" />
    </g>
  </g>
);

const Tengkolok: React.FC<{ id: string; d: string; band: string; rim: Pt[] }> = ({ id, d, band, rim }) => (
  <g>
    <path d={d} fill={`url(#${id}-songket)`} />
    <clipPath id={`${id}-tkclip`}>
      <path d={d} />
    </clipPath>
    <g clipPath={`url(#${id}-tkclip)`}>
      {/* the crown: big soft folds running back to the peak */}
      {[0, 1, 2].map((i) => (
        <path key={i} d={curve([[-70, -330 + i * 40], [150, -344 + i * 38], [370, -360 + i * 32], [450, -390 + i * 28]])} stroke={SONGKET.fold} strokeWidth={18} strokeOpacity={0.75} fill="none" filter={`url(#${id}-b8)`} />
      ))}
      {/* the band: pleats wrapping the head, each with a gold edge */}
      <path d={band} fill={`url(#${id}-songket)`} />
      {Array.from({ length: 7 }).map((_, i) => {
        const y0 = -206 + i * 12;
        return (
          <g key={i}>
            <path d={curve([[-80, y0 + 8 + i * 4], [60, y0 - 2 + i * 2], [220, y0 + 30 + i * 6], [400, y0 + 116 + i * 8]])} stroke={SONGKET.fold} strokeWidth={7} fill="none" />
            <path d={curve([[-80, y0 + 4 + i * 4], [60, y0 - 6 + i * 2], [220, y0 + 26 + i * 6], [400, y0 + 112 + i * 8]])} stroke={C.gold} strokeWidth={1.6} strokeOpacity={0.55} fill="none" />
          </g>
        );
      })}
      {/* lit on the side towards the key light, darker behind */}
      <path d={curve([[-36, -350], [-52, -220], [-70, -90]])} stroke="#f3c978" strokeWidth={34} strokeOpacity={0.16} fill="none" filter={`url(#${id}-b16)`} />
      <path d={poly([[240, -440], [520, -440], [520, 40], [300, 40]])} fill="#000" opacity={0.45} filter={`url(#${id}-b28)`} />
      <path d={curve(rim)} stroke="#000" strokeWidth={8} fill="none" />
    </g>
  </g>
);

// ------------------------------------------------------------------ clothes (3/4)
const Suit: React.FC<{ id: string; shoulders: string }> = ({ id, shoulders }) => (
  <g>
    <path d={shoulders} fill="#1a2133" />
    <clipPath id={`${id}-suitclip`}>
      <path d={shoulders} />
    </clipPath>
    <g clipPath={`url(#${id}-suitclip)`}>
      <path d={poly([[260, 360], [760, 360], [760, 800], [300, 800]])} fill="#000" opacity={0.35} filter={`url(#${id}-b28)`} />
      {/* shirt and tie */}
      <path d={poly([[60, 372], [334, 386], [270, 620], [150, 640]])} fill="#e6dccb" />
      <path d={poly([[60, 372], [134, 440], [180, 470], [194, 390]])} fill="#cfc4b1" />
      <path d={poly([[334, 386], [270, 470], [222, 470], [206, 396]])} fill="#bfb39f" />
      <path d={poly([[192, 430], [232, 432], [242, 470], [226, 480], [200, 476], [186, 462]])} fill="#2a2f45" />
      <path d={poly([[200, 476], [226, 480], [258, 760], [168, 760]])} fill="#2a2f45" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M ${176 + i * 4} ${520 + i * 40} l 80 -40`} stroke={C.goldLo} strokeWidth={4} strokeOpacity={0.45} />
      ))}
      {/* lapels */}
      <path d={poly([[50, 380], [-60, 470], [100, 760], [160, 760], [130, 560]])} fill="#141a29" />
      <path d={poly([[344, 380], [450, 420], [310, 760], [242, 760], [276, 560]])} fill="#10151f" />
      <path d={curve([[50, 380], [86, 520], [140, 700]])} stroke="#2c3550" strokeWidth={3} fill="none" />
      <path d={curve([[344, 384], [304, 520], [270, 700]])} stroke="#2c3550" strokeWidth={3} fill="none" />
    </g>
  </g>
);

// 1957: the black wool coat of Kedah's official dress; its stand collar, shoulder and front edged in gold
const Muskat: React.FC<{ id: string; shoulders: string }> = ({ id, shoulders }) => {
  const collar = curve([[48, 350], [190, 388], [334, 366], [338, 428], [194, 454], [54, 418]], true, 0.6);
  return (
    <g>
      <path d={shoulders} fill="#0b0c12" />
      <clipPath id={`${id}-muskclip`}>
        <path d={shoulders} />
      </clipPath>
      <g clipPath={`url(#${id}-muskclip)`}>
        <path d={poly([[-300, 420], [60, 420], [40, 800], [-300, 800]])} fill="#2a2d3d" opacity={0.5} filter={`url(#${id}-b28)`} />
        {/* the front edge, gold, from the collar down */}
        <path d={curve([[194, 454], [188, 600], [180, 770]])} stroke={C.gold} strokeWidth={7} fill="none" />
        <path d={curve([[194, 454], [188, 600], [180, 770]])} stroke={C.goldHi} strokeWidth={2} fill="none" transform="translate(-3 0)" />
        {/* the shoulder strap on the near shoulder, as in the archive (a pale strip) */}
        <path d={poly([[380, 392], [620, 470], [608, 506], [364, 428]])} fill={C.gold} opacity={0.9} />
        <path d={curve([[386, 408], [500, 444], [606, 484]])} stroke={C.goldLo} strokeWidth={3} fill="none" />
      </g>
      {/* stand collar, gold piping */}
      <path d={collar} fill="#0d0e15" />
      <path d={curve([[48, 350], [190, 388], [334, 366]])} stroke={C.gold} strokeWidth={6} fill="none" />
      <path d={curve([[54, 418], [194, 454], [338, 428]])} stroke={C.gold} strokeWidth={5} fill="none" />
      <path d={curve([[82, 382], [194, 418], [312, 400]])} stroke={C.gold} strokeWidth={2} strokeDasharray="10 8" fill="none" opacity={0.8} />
    </g>
  );
};

const Baju: React.FC<{ id: string; shoulders: string; cream: boolean }> = ({ id, shoulders, cream }) => (
  <g>
    <path d={shoulders} fill={cream ? "#d9ccb4" : "#e2d7c4"} />
    <clipPath id={`${id}-bajuclip`}>
      <path d={shoulders} />
    </clipPath>
    <g clipPath={`url(#${id}-bajuclip)`}>
      <path d={poly([[230, 360], [760, 360], [760, 800], [250, 800]])} fill="#3a2f2a" opacity={0.55} filter={`url(#${id}-b28)`} />
      <path d={poly([[-300, 700], [760, 700], [760, 800], [-300, 800]])} fill="#000" opacity={0.25} filter={`url(#${id}-b28)`} />
      <path d={curve([[52, 376], [192, 420], [338, 392]])} stroke="#9c8f78" strokeWidth={22} fill="none" />
      <path d={curve([[192, 420], [190, 560]])} stroke="#9c8f78" strokeWidth={3} fill="none" />
      {cream ? [0, 1, 2].map((i) => <circle key={i} cx={196} cy={450 + i * 40} r={6} fill={C.goldLo} />) : null}
    </g>
  </g>
);

/// ------------------------------------------------------------------ profile (facing left)
// Proportions match the three-quarter view (nasion at 0,0, chin 300 below, the songkok's top at -355,
// the ear's top level with the glasses and its lobe level with the mouth). The face line follows the
// archive's side shot of him at the lectern (backlit, 37.6–38.4 s): a flat forehead under the hat, a
// round-tipped nose, full lips, a round chin over a second chin; the 1957 tengkolok's front edge leans
// back to a rounded corner, its top slopes back to a peak that juts out behind.
const Side: React.FC<Required<Omit<FaceProps, "x" | "y" | "s">>> = (p) => {
  const b = BUILD[p.age];
  const { id } = p;
  const k = b.chin / 305;
  const open = p.expr === "open" ? p.amount : 0;
  const smile = p.expr === "smile" ? p.amount : 0;
  const set = p.expr === "set" ? p.amount : 0;
  // the jaw turns about the joint in front of the ear when the mouth opens
  const pivot: Pt = [196, 70];
  const jawA = (-10 * open * Math.PI) / 180;
  const J = ([x, y]: Pt): Pt => {
    const w = ss(184, 196, y);
    if (!w) return [x, y];
    const dx = x - pivot[0];
    const dy = y - pivot[1];
    const a = jawA * w;
    return [pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const Yk = ([x, y]: Pt): Pt => [x, y > 0 ? y * k : y];
  const L = (q: Pt): Pt => Yk(J(q));
  const LL = (pts: Pt[]) => pts.map(L);
  const YY = (pts: Pt[]) => pts.map(Yk);
  const nk = b.nose;
  const NS = (q: Pt[]) => scaleAbout(q, [0, 40], nk);
  const sil: string[] = [];
  const jw = b.jowl;
  const hat = p.hat;
  const child = p.age === "child";

  // the face line, top to bottom, then under the chin into the throat
  const front: Pt[] = [
    [8, -130],
    [4, -90],
    [0, -50],
    [-4, -22],
    [0, -6],
    ...NS([
      [2, 4],
      [-6, 24],
      [-20, 52],
      [-36, 80],
      [-48, 98],
      [-53, 108],
      [-50, 120],
      [-38, 128],
      [-20, 132],
    ]),
    [-21, 150],
    [-25, 170],
    [-27, 181],
    [-23, 189],
    [-27, 199 - 2 * set],
    [-24, 211],
    [-16, 221],
    [-8, 232],
    [-12, 252],
    [-16, 272],
    [-8, 292],
    [10, 302],
    [50, 310 + 6 * jw],
    [100, 320 + 14 * jw],
    [140, 340],
  ];
  // the throat, the neck, the back of the head, the crown
  const back: Pt[] = [
    [150, 470],
    [372, 470],
    [364, 330],
    [376, 230],
    [404, 140],
    [418, 40],
    [420, -60],
    [408, -170],
    [370, -240],
    [300, -284],
    [200, -300],
    [100, -278],
    [44, -226],
    [18, -172],
  ];
  const head = curve([...LL(front), ...YY(back)], true);
  sil.push(head);

  // ear: its top level with the glasses, the lobe level with the mouth
  const earC: Pt = [245, 105];
  const EA = (q: Pt[]) => YY(scaleAbout(q, earC, b.ear));
  const ear = curve(EA([[204, 34], [226, 18], [262, 18], [286, 40], [293, 84], [288, 130], [270, 170], [246, 191], [224, 192], [212, 176], [210, 140], [204, 100], [200, 60]]), true);
  const helixIn = curve(EA([[214, 40], [236, 28], [264, 30], [282, 52], [286, 94], [280, 132]]));
  const antihelix = curve(EA([[222, 50], [256, 44], [274, 70], [274, 110], [262, 144], [244, 160]]));
  const concha = curve(EA([[214, 96], [236, 90], [252, 110], [246, 138], [226, 144], [214, 124]]), true);
  const tragus = EA([[206, 116]])[0];

  // hair under a hat: the grey temple and sideburn, the short back
  const hairUnder = curve(YY([[150, -118], [220, -92], [320, -54], [420, -26], [426, 40], [410, 120], [382, 166], [330, 176], [296, 150], [293, 84], [286, 34], [256, 14], [222, 14], [204, 30], [198, 74], [184, 74], [178, 10], [166, -60]]), true);
  // a bare head: the hairline over the forehead, the hair combed back over the crown
  const hairBare = curve(
    YY([[12, child ? -152 : -166], [22, -200], [50, -246], [104, -290], [200, -312], [300, -298], [372, -254], [414, -180], [428, -60], [426, 40], [410, 130], [382, 168], [330, 176], [296, 150], [293, 84], [286, 34], [256, 14], [222, 14], [204, 30], [198, 74], [184, 74], [176, 0], [150, -100], [80, -150], [40, -162]]),
    true,
  );
  if (hat === "none") sil.push(hairBare);

  // eye, seen from the side: a narrow wedge set back from the bridge, the iris at its front
  const es = b.eye;
  const E = (q: Pt[]) => YY(scaleAbout(q, [32, 8], es));
  const lid = -3 * open + 3 * smile + 2 * set;
  const eyeUpper = curve(E([[18, 7], [26, -1 + lid], [36, -2 + lid], [46, 3]]));
  const eyeLower = curve(E([[46, 9], [30, 15 - 3 * smile], [19, 9]]));
  const eyeWhite = `${curve(E([[18, 7], [26, -1 + lid], [36, -2 + lid], [46, 3]]))} L ${pt(E([[46, 9]])[0])} ${curve(E([[46, 9], [30, 15 - 3 * smile], [19, 9]])).replace(/^M [^C]+/, "")} Z`;
  const irisC = E([[23 + 2 * p.gaze, 7]])[0];
  const browUp = -6 * open + 3 * set;
  const brow = curve([[2, -32 + browUp + 3 * set], [30, -40 + browUp], [66, -36 + browUp]]);

  // the lips and the moustache
  const mY = 189;
  const upperLip = curve(LL([[-19, 160], [-25, 170], [-27, 181], [-23, mY], [-4, mY + 1], [8, mY - 2 - 4 * smile], [-2, 176], [-12, 164]]), true);
  const lowerLip = curve(LL([[-23, mY + 1], [-27, 199 - 2 * set], [-24, 211], [-14, 219], [-2, 208], [6, mY + 2]]), true);
  const mouthLine = curve(LL([[-23, mY], [-8, mY + 1], [8, mY - 2 - 4 * smile]]));
  // open: the dark between the lips, the upper teeth just behind the upper lip
  const mouthOpen = curve([[-25, mY - 3], [-6, mY - 2], [10, mY - 2], ...LL([[12, 200], [-6, 202], [-24, 200]])], true);
  const teeth = curve([[-22, mY - 3], [-8, mY - 2], [-8, mY + 7], [-21, mY + 6]].map((q) => Yk(q as Pt)), true);
  const lowerLipOpen = curve(LL([[-23, 200], [-27, 206], [-24, 214], [-12, 220], [-4, 206]]), true);
  const stache = curve(LL([[-31, 166], [-22, 142], [-4, 146], [12, 158], [8, 170], [-12, 170]]), true, 0.8);

  // headwear
  const rim: Pt[] = [[6, -131], [120, -128], [220, -96], [320, -50], [420, -26]];
  const songkok = curve([...rim, [432, -60], [434, -200], [428, -300], [404, -340], [360, -354], [200, -358], [60, -356], [24, -346], [14, -300], [8, -200]], true, 0.5);
  const tengkolok = curve([...rim, [428, -60], [432, -150], [440, -240], [462, -282], [420, -272], [300, -288], [180, -300], [104, -296], [54, -262], [24, -214], [10, -172]], true, 0.5);
  const tkBand = curve([...rim, [430, -120], [300, -170], [120, -206], [14, -204]], true, 0.6);
  const hatPath = hat === "songkok" ? songkok : hat === "tengkolok" ? tengkolok : null;
  if (hatPath) sil.push(hatPath);

  // clothes: higher for a short neck (the boy)
  const wear = p.wear;
  const lift = -24 - (1 - k) * 330;
  const shoulderPts: Pt[] = [[150, 380], [60, 420], [-80, 500], [-130, 620], [-140, 780], [620, 780], [600, 600], [540, 470], [440, 400], [372, 370], [260, 400]];
  const shoulders = curve(shoulderPts, true);
  if (wear !== "none") sil.push(curve(shoulderPts.map(([x, y]): Pt => [x, y + lift]), true));
  const ink = (o: number) => ({ stroke: SKIN.line, strokeOpacity: o, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const });
  const at = (q: Pt) => L(q);

  return (
    <g>
      {p.rim > 0 ? (
        <g>
          <g transform="translate(12 -6)" filter={`url(#${id}-b8)`} opacity={0.55 * p.rim}>
            {sil.map((d, i) => (
              <path key={i} d={d} fill={C.goldHi} />
            ))}
          </g>
          <g transform="translate(6 -3)" opacity={p.rim}>
            {sil.map((d, i) => (
              <path key={i} d={d} fill={C.gold} />
            ))}
          </g>
        </g>
      ) : null}

      <path d={head} fill={`url(#${id}-skin)`} />
      <clipPath id={`${id}-sheadclip`}>
        <path d={head} />
      </clipPath>
      <g clipPath={`url(#${id}-sheadclip)`}>
        {/* the side of the head is in half light; the back of the head and the neck in shadow */}
        <path d={poly([[170, -400], [520, -400], [520, 520], [150, 520], [130, 320], [160, 140]])} fill={SKIN.deep} opacity={0.45} filter={`url(#${id}-b28)`} />
        <path d={curve(LL([[10, 306], [110, 324], [200, 250], [226, 190]]))} stroke={SKIN.deep} strokeWidth={36} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b16)`} />
        <ellipse cx={300} cy={Yk([0, 280])[1]} rx={60} ry={110} fill="#3d5277" opacity={0.14} filter={`url(#${id}-b16)`} />
        {/* lit: forehead, the bridge of the nose, the cheek, the upper lip, the chin */}
        <path d={curve([[18, -128], [8, -80], [2, -30]])} stroke={SKIN.hi} strokeWidth={22} strokeOpacity={0.45} fill="none" filter={`url(#${id}-b8)`} />
        <path d={curve(LL(NS([[-4, 26], [-24, 62], [-44, 96]])))} stroke={SKIN.hi} strokeWidth={14} strokeOpacity={0.55} fill="none" filter={`url(#${id}-b8)`} />
        <ellipse cx={at([70, 80])[0]} cy={at([70, 80])[1]} rx={60 * (0.9 + 0.1 * b.cheek)} ry={50 * k} fill={SKIN.light} opacity={0.32 + 0.1 * smile} filter={`url(#${id}-b16)`} />
        <ellipse cx={at([-8, 262])[0]} cy={at([-8, 262])[1]} rx={22} ry={22 * k} fill={SKIN.hi} opacity={0.3} filter={`url(#${id}-b8)`} />
        {/* eye socket, under the brow */}
        <ellipse cx={36} cy={Yk([0, 6])[1]} rx={36} ry={24} fill={SKIN.deep} opacity={0.38} filter={`url(#${id}-b8)`} />
        {/* the jaw line, the second chin */}
        <path d={curve(LL([[14, 298], [100, 304 + 10 * jw], [180, 250], [212, 190]]))} stroke={SKIN.deep} strokeWidth={8} strokeOpacity={0.25 + 0.2 * jw} fill="none" filter={`url(#${id}-b3)`} />
      </g>

      {/* clothes, over the neck */}
      <g transform={`translate(0 ${r1(lift)})`}>
        {wear === "suit" ? <SideSuit id={id} shoulders={shoulders} /> : null}
        {wear === "muskat" ? <SideMuskat id={id} shoulders={shoulders} /> : null}
        {wear === "baju" || wear === "kid" ? <SideBaju id={id} shoulders={shoulders} /> : null}
      </g>

      {/* hair */}
      {hat === "none" ? (
        <HairBare id={id} d={hairBare} child={child} />
      ) : (
        <g>
          <path d={hairUnder} fill="#2a2523" />
          <clipPath id={`${id}-shairclip`}>
            <path d={hairUnder} />
          </clipPath>
          <g clipPath={`url(#${id}-shairclip)`}>
            <ellipse cx={200} cy={-40} rx={60} ry={90} fill={HAIR.grey} opacity={0.12 + 0.55 * b.grey} filter={`url(#${id}-b16)`} />
            <ellipse cx={380} cy={40} rx={60} ry={110} fill="#000" opacity={0.35} filter={`url(#${id}-b16)`} />
          </g>
        </g>
      )}

      {/* ear */}
      <path d={ear} fill={`url(#${id}-skin)`} />
      <path d={ear} fill={SKIN.mid} opacity={0.3} />
      <path d={helixIn} stroke={SKIN.deep} strokeWidth={8} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b3)`} />
      <path d={concha} fill={SKIN.deep} opacity={0.45} filter={`url(#${id}-b8)`} />
      <path d={antihelix} stroke={SKIN.light} strokeOpacity={0.4} strokeWidth={8} fill="none" filter={`url(#${id}-b3)`} />
      <path d={antihelix} {...ink(0.3)} strokeWidth={2.2} transform="translate(3 2)" />
      <ellipse cx={tragus[0]} cy={tragus[1]} rx={6} ry={11 * k} fill={SKIN.mid} />

      {/* eye */}
      <path d={eyeWhite} fill="#b9a78f" />
      <clipPath id={`${id}-seye`}>
        <path d={eyeWhite} />
      </clipPath>
      <g clipPath={`url(#${id}-seye)`}>
        <ellipse cx={irisC[0]} cy={irisC[1]} rx={4 * es} ry={9.5 * es} fill="#2e1a12" />
        <path d={eyeUpper} stroke={SKIN.deep} strokeWidth={8} strokeOpacity={0.5} fill="none" filter={`url(#${id}-b3)`} />
      </g>
      <path d={eyeUpper} {...ink(0.95)} strokeWidth={4} />
      <path d={eyeLower} {...ink(0.3)} strokeWidth={1.8} />
      <path d={curve(E([[18, 0], [30, -10 + 2 * b.lines - 3 * open], [48, -4]]))} {...ink(0.45)} strokeWidth={2.2} />
      {b.lines > 0.2 ? <path d={curve(E([[20, 22], [32, 28 - 3 * smile], [48, 20]]))} {...ink(0.22 * b.lines)} strokeWidth={2} /> : null}
      <path d={brow} stroke="#241b18" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.75} filter={`url(#${id}-b3)`} />
      <path d={brow} stroke="#1a1311" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.6} />

      {/* nose wing and nostril */}
      <path d={curve(LL(NS([[-26, 106], [-8, 100], [0, 114], [-8, 127], [-24, 131]])))} {...ink(0.45)} strokeWidth={2.6} />
      <path d={curve(LL(NS([[-8, 100], [2, 114], [-8, 130]])))} stroke={SKIN.deep} strokeWidth={10} strokeOpacity={0.28} fill="none" transform="translate(6 0)" filter={`url(#${id}-b8)`} />
      <path d={curve(LL(NS([[-40, 126], [-30, 122], [-22, 127], [-32, 130]])), true)} fill="#2a130d" opacity={0.75} filter={`url(#${id}-b3)`} />

      {/* the fold from the nose to the mouth */}
      <path d={curve(LL([[-4, 118], [8, 150], [16, 190], [18, 214]]))} stroke={SKIN.deep} strokeWidth={10} strokeOpacity={0.15 + 0.2 * b.lines + 0.1 * smile} fill="none" transform="translate(5 2)" filter={`url(#${id}-b8)`} />
      <path d={curve(LL([[-4, 118], [8, 150], [16, 190], [18, 214]]))} {...ink(0.06 + 0.14 * b.lines + 0.12 * smile)} strokeWidth={2} />

      {/* mouth */}
      {open ? (
        <g>
          <path d={mouthOpen} fill="#1c0b09" />
          <path d={teeth} fill="#ddd0bb" opacity={0.85} />
          <path d={upperLip} fill={SKIN.lip} />
          <path d={lowerLipOpen} fill={SKIN.lip} />
        </g>
      ) : (
        <g>
          <path d={upperLip} fill={SKIN.lip} opacity={0.92} />
          <path d={lowerLip} fill={SKIN.lip} />
          <path d={mouthLine} {...ink(0.8)} strokeWidth={3} />
        </g>
      )}
      {b.stache > 0 ? (
        <g opacity={b.stache}>
          <path d={stache} fill="#231b18" opacity={0.55} filter={`url(#${id}-b3)`} />
          {Array.from({ length: 16 }).map((_, i) => {
            const q = L([-28 + i * 2.4, 150 + ((i * 7) % 5) + (i % 2) * 6]);
            return <path key={i} d={`M ${r1(q[0])} ${r1(q[1])} l ${r1(-1 + i * 0.12)} ${r1(6 * k)}`} stroke={(i * 37) % 11 < 4 + 4 * b.grey ? "#7d7773" : "#120c0a"} strokeWidth={1.4} strokeOpacity={0.45} strokeLinecap="round" />;
          })}
        </g>
      ) : null}

      {/* glasses, seen from the side: the lens on edge, the dark bar back to the hinge, the arm to the ear */}
      {p.glasses ? (
        <g>
          <path d={curve(YY([[-2, -16], [-6, 20], [-4, 60], [4, 88], [14, 92]]))} stroke="#cdbb94" strokeWidth={2.4} fill="none" />
          <path d={curve(YY([[2, -8], [-1, 30], [4, 70]]))} stroke="#fff3cf" strokeWidth={3} strokeOpacity={0.35} fill="none" />
          <path d={curve([[-6, -26], [24, -27], [56, -18], [58, -6], [30, -12], [-4, -12]], true, 0.5)} fill="#0b0a0d" />
          <path d={curve([[56, -10], [130, -4], [206, Yk([0, 22])[1]]])} stroke="#0b0a0d" strokeWidth={7} strokeLinecap="round" fill="none" />
          <path d={curve([[-2, -25], [26, -25], [52, -17]])} stroke="#6a6474" strokeWidth={2} strokeOpacity={0.7} fill="none" />
        </g>
      ) : null}

      {hat === "songkok" ? <Songkok id={id} d={songkok} rim={rim} /> : null}
      {hat === "tengkolok" ? <Tengkolok id={id} d={tengkolok} band={tkBand} rim={rim} /> : null}
    </g>
  );
};

const SideSuit: React.FC<{ id: string; shoulders: string }> = ({ id, shoulders }) => (
  <g>
    <path d={shoulders} fill="#1a2133" />
    <clipPath id={`${id}-ssuitclip`}>
      <path d={shoulders} />
    </clipPath>
    <g clipPath={`url(#${id}-ssuitclip)`}>
      <path d={poly([[260, 360], [700, 360], [700, 800], [240, 800]])} fill="#000" opacity={0.4} filter={`url(#${id}-b28)`} />
      <path d={poly([[148, 366], [210, 380], [150, 470], [96, 420]])} fill="#e6dccb" />
      <path d={poly([[100, 420], [150, 470], [60, 780], [-20, 780]])} fill="#141a29" />
    </g>
  </g>
);

const SideMuskat: React.FC<{ id: string; shoulders: string }> = ({ id, shoulders }) => (
  <g>
    <path d={shoulders} fill="#0b0c12" />
    <clipPath id={`${id}-smuskclip`}>
      <path d={shoulders} />
    </clipPath>
    <g clipPath={`url(#${id}-smuskclip)`}>
      <path d={poly([[-200, 420], [140, 420], [120, 800], [-200, 800]])} fill="#2a2d3d" opacity={0.5} filter={`url(#${id}-b28)`} />
      {/* the shoulder strap, gold (a pale strip in the archive) */}
      <path d={poly([[300, 380], [470, 410], [470, 450], [300, 424]])} fill={C.gold} opacity={0.9} />
      {/* the front edge of the coat */}
      <path d={curve([[120, 420], [70, 600], [40, 780]])} stroke={C.gold} strokeWidth={6} fill="none" />
    </g>
    {/* the stand collar, gold piping */}
    <path d={curve([[140, 344], [260, 340], [372, 330], [380, 388], [260, 404], [146, 410]], true, 0.6)} fill="#0d0e15" />
    <path d={curve([[140, 344], [260, 340], [372, 330]])} stroke={C.gold} strokeWidth={6} fill="none" />
    <path d={curve([[146, 410], [260, 404], [380, 388]])} stroke={C.gold} strokeWidth={5} fill="none" />
    <path d={curve([[150, 378], [260, 374], [370, 362]])} stroke={C.gold} strokeWidth={2} strokeDasharray="10 8" fill="none" opacity={0.8} />
  </g>
);

const SideBaju: React.FC<{ id: string; shoulders: string }> = ({ id, shoulders }) => (
  <g>
    <path d={shoulders} fill="#d9ccb4" />
    <clipPath id={`${id}-sbajuclip`}>
      <path d={shoulders} />
    </clipPath>
    <g clipPath={`url(#${id}-sbajuclip)`}>
      <path d={poly([[240, 360], [700, 360], [700, 800], [220, 800]])} fill="#3a2f2a" opacity={0.55} filter={`url(#${id}-b28)`} />
      <path d={curve([[146, 380], [260, 384], [372, 360]])} stroke="#9c8f78" strokeWidth={22} fill="none" />
    </g>
  </g>
);

// ------------------------------------------------------------------ the face
export const Face: React.FC<FaceProps> = ({ x = 0, y = 0, s = 1, ...rest }) => {
  const p: Required<Omit<FaceProps, "x" | "y" | "s">> = {
    expr: "calm",
    amount: 1,
    hat: DEFAULT_HAT[rest.age],
    glasses: DEFAULT_GLASSES[rest.age],
    wear: "none",
    gaze: -0.4,
    rim: 1,
    tilt: 0,
    ...rest,
  };
  const lightX: [number, number] = p.view === "three" ? [-130, 460] : [-90, 470];
  return (
    <g transform={`translate(${r1(x)} ${r1(y)}) scale(${s})`}>
      <Defs id={p.id} lightX={lightX} />
      <g transform={p.tilt ? `rotate(${-p.tilt} 200 330)` : undefined}>{p.view === "three" ? <Three {...p} /> : <Side {...p} />}</g>
    </g>
  );
};
