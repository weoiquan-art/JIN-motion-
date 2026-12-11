import React from "react";
import { C } from "./style.ts";

// A posable silhouette for the fifth version's scenes (his childhood and his life). JIN: keep
// the faceless silhouette with the gold outline, the child too; Tunku is the only figure with
// the gold rim (everyone else is dark), so the eye finds him in every picture.
//
// Drawn in local units with the hip at (0, 0), facing +x, y down; an adult stands about 212 units
// from the soles to the top of the songkok. Angles are degrees from straight down, positive
// towards the way he faces (arms and thighs absolute, so an arm on a table stays level whatever
// the lean; the shin is the thigh's angle minus the knee bend). The rim light: every layer is
// drawn twice, once in gold moved a few pixels towards the light, then dark on top, so a sliver
// of gold shows on the lit edges only (inner edges too: the near arm over the body).

/** A limb: a the upper bone's angle, b the bend; r shortens both bones (pointing at or away from the camera). */
export type Joint = { a: number; b: number; r?: number };
export type Dress = "baju" | "suit" | "gown" | "coat" | "shirt" | "uniform" | "kurung";
export type Hat = "songkok" | "none" | "helmet" | "scarf" | "mortar" | "cap";

type Geo = { torso: number; neck: number; headR: number; thigh: number; shin: number; ankle: number; foot: number; upper: number; fore: number; hand: number; chest: number; waist: number; limb: number };
const ADULT: Geo = { torso: 64, neck: 8, headR: 13, thigh: 50, shin: 48, ankle: 6, foot: 26, upper: 40, fore: 36, hand: 11, chest: 17, waist: 15, limb: 1 };
const CHILD: Geo = { torso: 46, neck: 6, headR: 15, thigh: 33, shin: 31, ankle: 4, foot: 18, upper: 28, fore: 24, hand: 9, chest: 13, waist: 12, limb: 0.78 };
const THIN: Geo = { ...ADULT, chest: 13, waist: 11, limb: 0.8 };

const rad = (d: number) => (d * Math.PI) / 180;
/** A point `len` along a direction `deg` from straight down (positive towards +x). */
export const polar = (len: number, deg: number): [number, number] => [len * Math.sin(rad(deg)), len * Math.cos(rad(deg))];
const add = (p: [number, number], q: [number, number]): [number, number] => [p[0] + q[0], p[1] + q[1]];
const rot = (p: [number, number], deg: number): [number, number] => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
};
const pts = (ps: [number, number][]) => ps.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");

/** Two-bone leg (hip → knee → ankle) for a foot at `f` (local units): the knee bends forward (+x). */
export const legIK = (f: [number, number], g: Geo = ADULT): Joint => {
  const h: [number, number] = [0, 4];
  const dx = f[0] - h[0];
  const dy = f[1] - h[1];
  const T = g.thigh;
  const S = g.shin;
  const d = Math.min(Math.hypot(dx, dy), T + S - 0.01);
  const toward = (Math.atan2(dx, dy) * 180) / Math.PI;
  const cosA = Math.max(-1, Math.min(1, (T * T + d * d - S * S) / (2 * T * d)));
  const al = (Math.acos(cosA) * 180) / Math.PI;
  const a = toward + al;
  const cosK = Math.max(-1, Math.min(1, (T * T + S * S - d * d) / (2 * T * S)));
  const b = 180 - (Math.acos(cosK) * 180) / Math.PI;
  return { a, b };
};

/** A walk cycle: legs and arm swing for phase p (0–1 a stride, both feet), stride `L` units. */
export const walkPose = (p: number, L = 50, lift = 14, y = 98) => {
  const foot = (q: number): [number, number] => {
    const u = ((q % 1) + 1) % 1;
    if (u < 0.6) return [L / 2 - (L * u) / 0.6, y];
    const v = (u - 0.6) / 0.4;
    return [-L / 2 + L * (v * v * (3 - 2 * v)), y - lift * Math.sin(Math.PI * v)];
  };
  const bob = -2.5 * Math.cos(4 * Math.PI * p);
  return {
    footN: foot(p),
    footF: foot(p + 0.5),
    bob,
    armN: { a: -16 * Math.sin(2 * Math.PI * (p - 0.3)), b: 12 } as Joint,
    armF: { a: 16 * Math.sin(2 * Math.PI * (p - 0.3)), b: 12 } as Joint,
  };
};
/** How far a walker goes per cycle of walkPose (the planted foot does not slide). */
export const walkSpeed = (L = 50) => L / 0.6;
/** From the hip to the soles of a standing (or walking) figure, local units. */
export const GROUND = { man: 104, thin: 104, child: 68 } as const;

export type PersonProps = {
  x: number;
  y: number;
  /** Scale (screen px per unit). */
  s?: number;
  /** 1 faces +x, −1 faces −x; in between squashes through a turn. */
  face?: number;
  /** side (profile), front, or back (arms behind the body); front and back share the geometry. */
  view?: "side" | "front" | "back";
  /** Front or back view: kneeling, sitting on his heels (the soles towards the camera from behind). */
  kneel?: boolean;
  lean?: number;
  /** Head tilt (degrees, positive looks down), added to the lean. */
  head?: number;
  /** Side view: the head's width (1 profile; less as he turns his head towards the camera, for a shake). */
  turnHead?: number;
  armN?: Joint;
  armF?: Joint;
  legN?: Joint;
  legF?: Joint;
  /** Foot targets (local units from the hip) instead of leg angles. */
  footN?: [number, number];
  footF?: [number, number];
  /** Toe angle (degrees, negative points the toes down), per leg. */
  toeN?: number;
  toeF?: number;
  hat?: Hat;
  dress?: Dress;
  kind?: "man" | "child" | "thin";
  /** Rim colour (gold for Tunku); null for none. */
  rim?: string | null;
  rimW?: number;
  /** Unit vector towards the light, screen space. */
  light?: [number, number];
  fill?: string;
  /** Something held in the near or far hand, drawn in the hand's frame (x along the forearm). */
  holdN?: (fill: string) => React.ReactNode;
  holdF?: (fill: string) => React.ReactNode;
  opacity?: number;
};

const Layer: React.FC<{ draw: (fill: string) => React.ReactNode; rim: string | null; off: [number, number]; fill: string; local: string }> = ({ draw, rim, off, fill, local }) => (
  <>
    {rim ? (
      <g transform={`translate(${off[0].toFixed(2)} ${off[1].toFixed(2)})`}>
        <g transform={local}>{draw(rim)}</g>
      </g>
    ) : null}
    <g transform={local}>{draw(fill)}</g>
  </>
);

export const Person: React.FC<PersonProps> = (p) => {
  const g = p.kind === "child" ? CHILD : p.kind === "thin" ? THIN : ADULT;
  const s = p.s ?? 1;
  const face = p.face ?? 1;
  const fx = Math.sign(face || 1) * Math.max(0.12, Math.abs(face));
  const fill = p.fill ?? "#05070d";
  const rim = p.rim === undefined ? null : p.rim;
  const w = p.rimW ?? Math.max(1.4, Math.min(4, 3.2 * s));
  const L = p.light ?? [0.7, -0.7];
  const ln = Math.hypot(L[0], L[1]) || 1;
  const off: [number, number] = [(L[0] / ln) * w, (L[1] / ln) * w];
  const local = `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${(s * fx).toFixed(4)} ${s.toFixed(4)})`;
  const dress = p.dress ?? "suit";
  const hat = p.hat ?? "songkok";
  const lean = p.lean ?? 0;
  const k = g.limb;
  const layers = p.view === "front" || p.view === "back" ? frontLayers(p, g, dress, hat) : sideLayers(p, g, dress, hat, lean, k);
  return (
    <g opacity={p.opacity ?? 1}>
      {layers.map((draw, i) => (
        <Layer key={i} draw={draw} rim={rim} off={off} fill={fill} local={local} />
      ))}
    </g>
  );
};

// ------------------------------------------------------------------ side view
const sideLayers = (p: PersonProps, g: Geo, dress: Dress, hat: Hat, lean: number, k: number) => {
  const hip: [number, number] = [0, 4];
  const stand = g.thigh + g.shin;
  const legN = p.footN ? legIK(p.footN, g) : (p.legN ?? legIK([6 * k, stand], g));
  const legF = p.footF ? legIK(p.footF, g) : (p.legF ?? legIK([-6 * k, stand], g));
  const sh = rot([0, -g.torso + 4], lean);
  const neckTop = rot([0, -g.torso - g.neck], lean);
  const headDeg = lean + (p.head ?? 0);
  const leg = (j: Joint, toe: number | undefined) => (fill: string) => {
    const kn = add(hip, polar(g.thigh, j.a));
    const sAng = j.a - j.b;
    const an = add(kn, polar(g.shin, sAng));
    const t = toe ?? (sAng < -50 ? -78 : 0);
    const sole = add(an, polar(g.ankle, sAng));
    return (
      <g>
        <line x1={hip[0]} y1={hip[1]} x2={kn[0]} y2={kn[1]} stroke={fill} strokeWidth={22 * k} strokeLinecap="round" />
        <line x1={kn[0]} y1={kn[1]} x2={an[0]} y2={an[1]} stroke={fill} strokeWidth={17 * k} strokeLinecap="round" />
        <g transform={`translate(${sole[0].toFixed(2)} ${sole[1].toFixed(2)}) rotate(${(-t).toFixed(2)})`}>
          <path d={`M ${-8 * k} ${-12 * k} L ${-9 * k} 0 L ${g.foot} 0 C ${g.foot} ${-5 * k} ${g.foot - 6} ${-9 * k} ${g.foot - 14} ${-11 * k} L ${-8 * k} ${-12 * k} Z`} fill={fill} />
        </g>
      </g>
    );
  };
  const arm = (j: Joint, hold?: (fill: string) => React.ReactNode, sleeve = 1) => (fill: string) => {
    const e = add(sh, polar(g.upper, j.a));
    const fa = j.a + j.b;
    const wr = add(e, polar(g.fore, fa));
    const hd = add(wr, polar(g.hand * 0.55, fa));
    const wide = dress === "gown" ? 1 : 0;
    return (
      <g>
        <line x1={sh[0]} y1={sh[1]} x2={e[0]} y2={e[1]} stroke={fill} strokeWidth={16 * k * sleeve} strokeLinecap="round" />
        <line x1={e[0]} y1={e[1]} x2={wr[0]} y2={wr[1]} stroke={fill} strokeWidth={13 * k * sleeve} strokeLinecap="round" />
        {wide ? (
          // the gown's open sleeve hangs from the upper arm
          <path d={`M ${pts([add(sh, polar(6, j.a + 90)), add(e, polar(18, j.a + 70)), add(e, polar(30, 0)), add(e, polar(4, j.a - 90))])} Z`} fill={fill} />
        ) : null}
        <circle cx={hd[0]} cy={hd[1]} r={g.hand * 0.62} fill={fill} />
        {hold ? <g transform={`translate(${hd[0].toFixed(2)} ${hd[1].toFixed(2)}) rotate(${(90 - fa).toFixed(2)})`}>{hold(fill)}</g> : null}
      </g>
    );
  };
  const body = (fill: string) => {
    const T = g.torso;
    const cw = g.chest;
    const ww = g.waist;
    // the torso in its upright frame, then leaned about the hip
    const torso: [number, number][] = [
      [-ww - 1, 6],
      [-ww, -T * 0.3],
      [-cw, -T * 0.62],
      [-cw + 3, -T + 2],
      [-4, -T - 3],
      [5, -T - 2],
      [cw - 4, -T + 2],
      [cw, -T * 0.7],
      [ww + 2, -T * 0.3],
      [ww + 2, 6],
    ];
    const skirt: [number, number][] | null =
      dress === "baju"
        ? [
            [-ww - 2, -10],
            [ww + 3, -10],
            [ww + 9, 46],
            [-ww - 6, 46],
          ]
        : dress === "gown"
          ? [
              [-cw - 2, -T + 6],
              [cw - 2, -T + 6],
              [cw + 14, 82],
              [-cw - 16, 86],
            ]
          : dress === "coat"
            ? [
                [-ww - 2, -20],
                [ww + 3, -20],
                [ww + 12, 66],
                [-ww - 10, 66],
              ]
            : dress === "kurung"
              ? [
                  [-ww - 3, -20],
                  [ww + 4, -20],
                  [ww + 12, 104],
                  [-ww - 10, 104],
                ]
              : dress === "suit" || dress === "uniform"
                ? [
                    [-ww - 2, -6],
                    [ww + 3, -6],
                    [ww + 5, 16],
                    [-ww - 3, 16],
                  ]
                : null;
    const tr = (ps: [number, number][]) => ps.map((q) => rot(q, lean));
    const headC = add(neckTop, polar(g.headR * 0.95, 180 - headDeg));
    return (
      <g>
        {skirt ? <path d={`M ${pts(dress === "baju" || dress === "kurung" ? skirt : tr(skirt))} Z`} fill={fill} /> : null}
        <path d={`M ${pts(tr(torso))} Z`} fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth={4} />
        <line x1={sh[0]} y1={sh[1]} x2={neckTop[0]} y2={neckTop[1]} stroke={fill} strokeWidth={11 * k} strokeLinecap="round" />
        <g transform={`translate(${headC[0].toFixed(2)} ${headC[1].toFixed(2)}) rotate(${headDeg.toFixed(2)}) scale(${(p.turnHead ?? 1).toFixed(3)} 1)`}>{headSide(g.headR, hat, fill)}</g>
      </g>
    );
  };
  return [leg(legF, p.toeF), leg(legN, p.toeN), arm(p.armF ?? { a: -6, b: 10 }, p.holdF, 0.96), body, arm(p.armN ?? { a: 6, b: 10 }, p.holdN)];
};

// a head in profile, facing +x, centred at (0, 0), radius r (a nose, a chin, no face)
const headSide = (r: number, hat: Hat, fill: string) => {
  const q = r / 13;
  return (
    <g>
      <path
        d={`M ${-6 * q} ${12 * q} C ${-12 * q} ${8 * q} ${-14 * q} ${-4 * q} ${-12 * q} ${-9 * q} C ${-9 * q} ${-15 * q} ${3 * q} ${-17 * q} ${10 * q} ${-10 * q} L ${12 * q} ${-4 * q} L ${16.5 * q} ${2 * q} L ${12.5 * q} ${4 * q} L ${13 * q} ${7.5 * q} L ${11 * q} ${11 * q} C ${8 * q} ${15 * q} ${2 * q} ${15 * q} ${-6 * q} ${12 * q} Z`}
        fill={fill}
      />
      {hat === "songkok" ? <path d={`M ${-12.8 * q} ${-6 * q} L ${-11.6 * q} ${-17.6 * q} Q ${-11.4 * q} ${-18.6 * q} ${-10.2 * q} ${-18.7 * q} L ${9.6 * q} ${-19 * q} Q ${10.8 * q} ${-18.9 * q} ${11 * q} ${-17.8 * q} L ${12.2 * q} ${-7.2 * q} Z`} fill={fill} /> : null}
      {hat === "mortar" ? (
        <g>
          <path d={`M ${-12.5 * q} ${-6 * q} C ${-13 * q} ${-15 * q} ${-6 * q} ${-17 * q} ${1 * q} ${-17 * q} C ${8 * q} ${-17 * q} ${12.5 * q} ${-13 * q} ${12.5 * q} ${-7 * q} Z`} fill={fill} />
          <path d={`M ${-19 * q} ${-17 * q} L ${17 * q} ${-19.5 * q} L ${17.5 * q} ${-16.8 * q} L ${-18.5 * q} ${-14.3 * q} Z`} fill={fill} />
          <path d={`M ${-17 * q} ${-15 * q} Q ${-19 * q} ${-8 * q} ${-17.5 * q} ${-2 * q}`} stroke={fill} strokeWidth={1.4 * q} fill="none" />
        </g>
      ) : null}
      {hat === "cap" ? <path d={`M ${-13 * q} ${-5 * q} C ${-14 * q} ${-17 * q} ${-4 * q} ${-19 * q} ${5 * q} ${-17 * q} C ${10 * q} ${-16 * q} ${12 * q} ${-12 * q} ${12 * q} ${-8 * q} L ${21 * q} ${-6 * q} L ${20 * q} ${-4 * q} Z`} fill={fill} /> : null}
      {hat === "helmet" ? <path d={`M ${-15 * q} ${-1 * q} C ${-16 * q} ${-22 * q} ${14 * q} ${-22 * q} ${15 * q} ${-3 * q} L ${19 * q} ${-1 * q} L ${-16 * q} ${1 * q} Z`} fill={fill} /> : null}
      {hat === "scarf" ? <path d={`M ${-15 * q} ${16 * q} C ${-17 * q} ${-14 * q} ${-4 * q} ${-19 * q} ${9 * q} ${-14 * q} L ${12 * q} ${-6 * q} L ${4 * q} ${-8 * q} C ${-6 * q} ${-6 * q} ${-8 * q} ${8 * q} ${-4 * q} ${20 * q} Z`} fill={fill} /> : null}
    </g>
  );
};

// ------------------------------------------------------------------ front (or back) view
// armN is on the right of the picture, armF on the left; their angles are outwards from the body.
// A leg's knee bend shortens it (a step up), its angle spreads it.
const frontLayers = (p: PersonProps, g: Geo, dress: Dress, hat: Hat) => {
  const k = g.limb;
  const T = g.torso;
  const cw = g.chest + 6;
  const ww = g.waist + 3;
  const lean = p.lean ?? 0;
  const legs = (fill: string) =>
    p.kneel ? (
      <g>
        <path d={`M ${-ww - 4} 0 C ${-ww - 10} ${g.thigh * 0.5} ${-ww - 6} ${g.thigh * 0.62} ${-ww + 4} ${g.thigh * 0.66} L ${ww - 4} ${g.thigh * 0.66} C ${ww + 6} ${g.thigh * 0.62} ${ww + 10} ${g.thigh * 0.5} ${ww + 4} 0 Z`} fill={fill} />
        <ellipse cx={-ww + 2} cy={g.thigh * 0.6} rx={7 * k} ry={10 * k} fill={fill} />
        <ellipse cx={ww - 2} cy={g.thigh * 0.6} rx={7 * k} ry={10 * k} fill={fill} />
      </g>
    ) : (
    <g>
      {(
        [
          [1, p.legN ?? { a: 4, b: 0 }],
          [-1, p.legF ?? { a: 4, b: 0 }],
        ] as [number, Joint][]
      ).map(([sd, j], i) => {
        const h: [number, number] = [sd * 9 * k, 4];
        const len = (g.thigh + g.shin - 4) * Math.cos(rad(j.b * 0.5));
        const f = add(h, polar(len, sd * j.a));
        return (
          <g key={i}>
            <line x1={h[0]} y1={h[1]} x2={f[0]} y2={f[1]} stroke={fill} strokeWidth={19 * k} strokeLinecap="round" />
            <ellipse cx={f[0] + sd * 3} cy={f[1] + g.ankle} rx={11 * k} ry={6 * k} fill={fill} />
          </g>
        );
      })}
    </g>
  );
  const sh = (sd: number): [number, number] => [sd * (cw - 5), -T + 8];
  const arm = (sd: number, j: Joint, hold?: (fill: string) => React.ReactNode) => (fill: string) => {
    const s0 = sh(sd);
    const r = j.r ?? 1;
    const e = add(s0, polar(g.upper * r, sd * j.a));
    const fa = sd * (j.a + j.b);
    const wr = add(e, polar(g.fore * r, fa));
    const hd = add(wr, polar(g.hand * 0.5, fa));
    return (
      <g>
        <line x1={s0[0]} y1={s0[1]} x2={e[0]} y2={e[1]} stroke={fill} strokeWidth={16 * k} strokeLinecap="round" />
        <line x1={e[0]} y1={e[1]} x2={wr[0]} y2={wr[1]} stroke={fill} strokeWidth={13 * k} strokeLinecap="round" />
        <circle cx={hd[0]} cy={hd[1]} r={g.hand * 0.62} fill={fill} />
        {hold ? <g transform={`translate(${hd[0].toFixed(2)} ${hd[1].toFixed(2)}) rotate(${(90 - fa).toFixed(2)})`}>{hold(fill)}</g> : null}
      </g>
    );
  };
  const body = (fill: string) => {
    const hem = dress === "gown" ? 84 : dress === "coat" ? 66 : dress === "kurung" ? 104 : dress === "baju" ? 44 : 14;
    const flare = dress === "gown" || dress === "coat" || dress === "kurung" ? 10 : dress === "baju" ? 6 : 2;
    const r = g.headR;
    return (
      <g transform={`rotate(${-lean} 0 0)`}>
        <path d={`M ${pts([[-ww - flare, hem], [-ww, -T * 0.3], [-cw, -T + 10], [-cw + 8, -T], [cw - 8, -T], [cw, -T + 10], [ww, -T * 0.3], [ww + flare, hem]])} Z`} fill={fill} stroke={fill} strokeWidth={4} strokeLinejoin="round" />
        <rect x={-5 * k} y={-T - g.neck - 2} width={10 * k} height={g.neck + 6} fill={fill} />
        <g transform={`translate(0 ${-T - g.neck - r * 0.95}) rotate(${(p.head ?? 0) * 0.3})`}>
          <ellipse cx={0} cy={0} rx={r * 0.86} ry={r} fill={fill} />
          <ellipse cx={-r * 0.86} cy={r * 0.1} rx={r * 0.16} ry={r * 0.28} fill={fill} />
          <ellipse cx={r * 0.86} cy={r * 0.1} rx={r * 0.16} ry={r * 0.28} fill={fill} />
          {hat === "songkok" ? <path d={`M ${-r * 0.93} ${-r * 0.42} L ${-r * 0.84} ${-r * 1.28} Q ${-r * 0.82} ${-r * 1.36} ${-r * 0.72} ${-r * 1.37} L ${r * 0.72} ${-r * 1.37} Q ${r * 0.82} ${-r * 1.36} ${r * 0.84} ${-r * 1.28} L ${r * 0.93} ${-r * 0.42} Z`} fill={fill} /> : null}
          {hat === "helmet" ? <path d={`M ${-r * 1.15} ${-r * 0.1} C ${-r * 1.2} ${-r * 1.7} ${r * 1.2} ${-r * 1.7} ${r * 1.15} ${-r * 0.1} Z`} fill={fill} /> : null}
          {hat === "scarf" ? <path d={`M ${-r * 1.15} ${r * 1.3} C ${-r * 1.3} ${-r * 1.4} ${r * 1.3} ${-r * 1.4} ${r * 1.15} ${r * 1.3} Z`} fill={fill} /> : null}
        </g>
      </g>
    );
  };
  const armF = arm(-1, p.armF ?? { a: 8, b: 6 }, p.holdF);
  const armN = arm(1, p.armN ?? { a: 8, b: 6 }, p.holdN);
  return p.view === "back" ? [legs, armF, armN, body] : [legs, armF, body, armN];
};

/** Tunku: the only figure with the gold rim. */
export const TUNKU = { rim: C.gold, fill: "#06080f" } as const;
/** Everyone else: dark, no rim. */
export const OTHER = { rim: null, fill: "#04060b" } as const;
