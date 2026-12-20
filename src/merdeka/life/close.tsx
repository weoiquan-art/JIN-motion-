import React from "react";
import { clamp, easeIn, easeInOut, easeOut, hash, inv, lerp } from "../../postcode/anim.ts";
import { Face } from "../face";
import { Glow, LowFade, Rad, type ShotT } from "./kit";

// Eighth version: the close shots cut into the wide scenes of his life. JIN after the seventh: the
// events were shown in wide shots; cut some to close-ups and others to other sizes, to focus on him
// doing what he did, the cuts on the drums, wide and close crossing (only the scenes that were wide).
// Each function draws one sub-shot in screen space; `t` is the shot's clock re-based by `sub`.

/** The shot clock re-based to a cut `from` beats into the shot, lasting `len` beats. */
export const sub = (t: ShotT, from: number, len: number): ShotT => ({ ...t, lb: t.lb - from, len, u: clamp((t.lb - from) / len) });

/** Draws its children mirrored left to right (a face drawn facing left then faces right, the way he faces in the wide). */
export const Mirror: React.FC<{ children: React.ReactNode }> = ({ children }) => <g transform="translate(1080 0) scale(-1 1)">{children}</g>;

/** A small shake that dies away after a hit `dt` beats ago (screen px). */
const jolt = (dt: number, s: number, amp = 6) => (dt >= 0 && dt < 0.5 ? amp * Math.exp(-dt * 9) * Math.sin(s * 2.7) : 0);

// ------------------------------------------------------------------ 33 the pile of books, close
// The desk under the lamp, close on the pile: a book slams down on each of beats 33–36 (the thuds
// in the mix), the pile jumping, dust off the boards. Two books there before the first lands.
const BOOK_COVERS = ["#5a2320", "#22392c", "#1e2944", "#4b3423", "#3a2238", "#2b3a3f"];
const DESK_Y = 1200;
type BookSpec = { w: number; h: number; dx: number; rot: number; cover: string; spine: boolean };
const bookSpec = (i: number): BookSpec => ({
  w: 560 + 180 * hash(i * 3.7 + 1),
  h: 76 + 34 * hash(i * 5.3 + 2),
  dx: (hash(i * 7.1 + 3) - 0.5) * 90,
  rot: (hash(i * 2.9 + 4) - 0.5) * 4,
  cover: BOOK_COVERS[Math.floor(hash(i * 1.9 + 5) * BOOK_COVERS.length)],
  spine: hash(i * 4.3 + 6) > 0.45,
});
/** One book lying flat, its spine (or its page edges) to the camera, its top lit by the lamp on the right. */
const Book: React.FC<{ b: BookSpec; x: number; y: number; squash?: number }> = ({ b, x, y, squash = 1 }) => {
  const { w, h } = b;
  const top = 22;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${b.rot.toFixed(2)}) scale(1 ${squash.toFixed(3)})`}>
      {/* the top board, seen a little from above, lit from the lamp (right) */}
      <path d={`M ${-w / 2} ${-h} L ${-w / 2 + 22} ${-h - top} L ${w / 2 + 22} ${-h - top} L ${w / 2} ${-h} Z`} fill={b.cover} />
      <path d={`M ${-w / 2} ${-h} L ${-w / 2 + 22} ${-h - top} L ${w / 2 + 22} ${-h - top} L ${w / 2} ${-h} Z`} fill="#ffcf87" opacity={0.28} />
      {/* the side to the camera */}
      {b.spine ? (
        <g>
          <rect x={-w / 2} y={-h} width={w} height={h} rx={6} fill={b.cover} />
          {[0.12, 0.88].map((f) => (
            <g key={f}>
              <rect x={-w / 2 + w * f - 3} y={-h + 4} width={3} height={h - 8} fill="#d8b46a" opacity={0.7} />
              <rect x={-w / 2 + w * f + 4} y={-h + 4} width={2} height={h - 8} fill="#d8b46a" opacity={0.55} />
            </g>
          ))}
          <rect x={-w * 0.16} y={-h * 0.72} width={w * 0.32} height={h * 0.44} fill="#d8b46a" opacity={0.22} />
          <rect x={-w * 0.16} y={-h * 0.72} width={w * 0.32} height={h * 0.44} fill="none" stroke="#d8b46a" strokeWidth={1.5} opacity={0.6} />
        </g>
      ) : (
        <g>
          <rect x={-w / 2} y={-h} width={w} height={7} fill={b.cover} />
          <rect x={-w / 2} y={-7} width={w} height={7} fill={b.cover} />
          <rect x={-w / 2 + 6} y={-h + 7} width={w - 12} height={h - 14} fill="#e6d9bd" />
          {Array.from({ length: Math.floor((h - 14) / 4) }).map((_, j) => (
            <rect key={j} x={-w / 2 + 6} y={-h + 9 + j * 4} width={w - 12} height={1} fill="#a8987a" opacity={0.35} />
          ))}
        </g>
      )}
      {/* light from the lamp on the right end, shade under the left */}
      <rect x={-w / 2} y={-h} width={w} height={h} fill="url(#cl-bookshade)" />
      <rect x={-w / 2} y={-h} width={w} height={2} fill="#ffe2ad" opacity={0.6} />
    </g>
  );
};

/** Beats 33–37, close on the pile (t re-based: lb 0 is beat 33). */
export const lampBooks = (t: ShotT) => {
  // book i (0-based) of the pile; books 0 and 1 were there before; book 2 lands on lb 0, 3 on 1 …
  const landed = 3 + Math.max(0, Math.floor(t.lb));
  const frac = t.lb - Math.floor(t.lb);
  const falling = t.lb < 4 && frac >= 0.7 ? landed : -1; // the next one, from 0.7 of the beat (the last lands on the cut to his face)
  const lastHit = t.lb - Math.max(0, Math.floor(t.lb));
  const shake = jolt(lastHit, t.s, 5);
  // the pile, bottom up; the newest book squashes as it lands
  let y = DESK_Y;
  const books: React.ReactNode[] = [];
  const n = falling >= 0 ? landed + 1 : landed;
  for (let i = 0; i < n; i++) {
    const b = bookSpec(i);
    const land = y;
    y -= b.h + 4;
    if (i === falling) {
      const k = easeIn(inv(0.7, 1, frac));
      const yy = lerp(-420, land, k);
      books.push(<Book key={i} b={{ ...b, rot: b.rot + 9 * (1 - k) }} x={540 + b.dx} y={yy} squash={1 + 0.12 * (1 - k)} />);
    } else {
      const fresh = i === landed - 1 ? clamp(lastHit / 0.12) : 1;
      books.push(<Book key={i} b={b} x={540 + b.dx} y={land} squash={lerp(0.9, 1, easeOut(fresh))} />);
    }
  }
  // dust off the top of the pile on each landing
  const pileTop = y + 4;
  const dust = lastHit < 0.9 && t.lb >= 0 ? (
    <g>
      {Array.from({ length: 22 }).map((_, j) => {
        const side = j % 2 ? 1 : -1;
        const sp = 140 + 260 * hash(j * 3.3 + Math.floor(t.lb));
        const d = easeOut(clamp(lastHit / 0.9));
        return <circle key={j} cx={540 + side * (220 + sp * d)} cy={pileTop + 30 - 60 * d * hash(j * 1.7) - 12 * j * 0} r={2 + 3 * hash(j * 2.1)} fill="#f3dfb4" opacity={0.6 * (1 - d)} />;
      })}
    </g>
  ) : null;
  const camY = lerp(0, 60, easeInOut(clamp((t.lb + 1) / 5)));
  return (
    <g>
      <defs>
        <Rad id="cl-lamp" color="#ffd58c" mid={0.32} />
        <linearGradient id="cl-bookshade" x1="0" y1="0" x2="1" y2="0">
          <stop offset={0} stopColor="#000" stopOpacity={0.5} />
          <stop offset={0.55} stopColor="#000" stopOpacity={0.05} />
          <stop offset={1} stopColor="#ffd58c" stopOpacity={0.16} />
        </linearGradient>
        <linearGradient id="cl-desk" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#2a1f17" />
          <stop offset={0.25} stopColor="#120d0a" />
          <stop offset={1} stopColor="#07080c" />
        </linearGradient>
      </defs>
      <g transform={`translate(${shake.toFixed(1)} ${(camY + shake * 0.6).toFixed(1)})`}>
        <rect x={-60} y={-300} width={1200} height={2600} fill="#121827" />
        {/* the lamp's pool of light from up on the right */}
        <Glow id="cl-lamp" x={860} y={DESK_Y - 520} rx={900} ry={780} opacity={0.95} />
        {/* the desk top, its lit front edge */}
        <rect x={-60} y={DESK_Y} width={1200} height={900} fill="url(#cl-desk)" />
        <rect x={-60} y={DESK_Y} width={1200} height={3} fill="#ffcf87" opacity={0.45} />
        <ellipse cx={560} cy={DESK_Y + 16} rx={330} ry={22} fill="#000" opacity={0.45} />
        {books}
        {dust}
      </g>
      <LowFade y0={1250} />
    </g>
  );
};

// ------------------------------------------------------------------ 37 his face under the lamp
/** Beats 37–40 (lb 0 is beat 37): his face, young, the lamp in front of him; on beat 38 his head goes down. */
export const lampFace = (t: ShotT) => {
  const down = easeOut(inv(1, 1.45, t.lb));
  const bump = jolt(t.lb, t.s, 3);
  return (
    <g>
      <defs>
        <Rad id="cl-lamp2" color="#ffd58c" mid={0.3} />
        <Rad id="cl-win" color="#7f95c4" mid={0.35} />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0f1422" />
      <Mirror>
        {/* drawn facing left: the lamp on the left, the night window behind him on the right */}
        <Glow id="cl-win" x={930} y={620} rx={330} ry={480} opacity={0.5} />
        <Glow id="cl-lamp2" x={60} y={980} rx={720} ry={700} opacity={0.95} />
        <g transform={`translate(${bump.toFixed(1)} 0)`}>
          {/* face.tsx turns the bust by rotate(-tilt) about the neck: a positive tilt brings his face down */}
          <Face id="cl-study" age="young" view="three" wear="suit" hat="none" expr="set" amount={lerp(0.45, 0.8, down)} gaze={-0.55} tilt={lerp(3, 13, down)} rim={0.75} x={500} y={800 + 14 * down} s={1.25} />
        </g>
      </Mirror>
      <LowFade y0={1150} />
    </g>
  );
};

// ------------------------------------------------------------------ 42 Cambridge: him in the gown, close
// The academic cap and gown over his suit (the gown is an inference, as in the wide). The cap is
// drawn over the face in the face's own coordinates (nasion at 0, 0; he faces left; face.tsx).
const CAP = "#0b0b10";
const CapAndGown: React.FC<{ x: number; y: number; s: number; tilt: number; swing: number }> = ({ x, y, s, tilt, swing }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${-tilt} 200 330)`}>
    {/* the gown: black over the shoulders, open down the front over the suit */}
    <path d="M -300 820 L -280 560 C -250 470 -150 440 -40 420 L 10 470 L -60 820 Z" fill={CAP} />
    <path d="M 760 820 L 720 560 C 690 470 560 420 430 400 L 360 440 L 450 820 Z" fill={CAP} />
    <path d="M -40 420 L 10 470 L -60 820" stroke="#f3c978" strokeOpacity={0.25} strokeWidth={4} fill="none" />
    <path d="M 430 400 L 360 440 L 450 820" stroke="#f3c978" strokeOpacity={0.2} strokeWidth={4} fill="none" />
    {/* the cap over the hair, snug, a shade lighter than the hair; its band low over the brow and above the ear */}
    <path d="M -64 -118 C -88 -232 -12 -326 180 -336 C 330 -332 424 -272 434 -150 C 350 -128 262 -142 180 -144 C 90 -144 8 -136 -64 -118 Z" fill="#202029" />
    <path d="M -64 -118 C 8 -136 90 -144 180 -144 C 262 -142 350 -128 434 -150" stroke="#f3c978" strokeOpacity={0.32} strokeWidth={4} fill="none" />
    <path d="M -52 -200 C -14 -280 70 -318 180 -330" stroke="#545462" strokeOpacity={0.5} strokeWidth={9} fill="none" />
    {/* the board, seen from a little below: its underside and its front edge */}
    <path d="M -190 -314 L 520 -358 L 542 -330 L -168 -284 Z" fill={CAP} />
    <path d="M -190 -312 L 520 -356" stroke="#f3c978" strokeOpacity={0.55} strokeWidth={4} fill="none" />
    {/* the tassel from the button, over the edge on the far side, swinging */}
    <path d={`M 190 -332 L 470 -348 Q ${478 + 6 * swing} -300 ${486 + 14 * swing} -240`} stroke="#c9a24f" strokeWidth={6} fill="none" />
    <rect x={474 + 14 * swing} y={-246} width={24} height={74} rx={8} fill="#c9a24f" transform={`rotate(${-8 * swing} ${486 + 14 * swing} -240)`} />
  </g>
);

/** Beats 42–46 (lb 0 is beat 42): close on him walking out of the gateway in the cap and gown, into the light. */
export const gateGown = (t: ShotT) => {
  const step = t.lb + 0.4;
  const bob = 7 * Math.abs(Math.sin(step * Math.PI));
  const swing = Math.sin(step * Math.PI);
  const pass = t.lb / t.len;
  const fx = 560;
  const fy = 820 + bob;
  const fs = 1.2;
  const tilt = -4;
  return (
    <g>
      <defs>
        <linearGradient id="cl-quad" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#7d8db0" />
          <stop offset={0.55} stopColor="#e8d2a6" />
          <stop offset={1} stopColor="#f6e2b8" />
        </linearGradient>
        <Rad id="cl-sun" color="#fff1cc" mid={0.3} />
      </defs>
      {/* behind him: the bright court beyond the gate; the stone of the arch sliding away to the left */}
      <rect x={0} y={0} width={1080} height={1920} fill="url(#cl-quad)" />
      <Glow id="cl-sun" x={900} y={520} rx={700} ry={640} opacity={0.9} />
      <g transform={`translate(${(-520 * pass).toFixed(1)} 0)`} opacity={0.9}>
        <path d="M -200 0 L 330 0 L 330 1920 L -200 1920 Z" fill="#3b3b47" />
        <path d="M 330 0 L 330 1920" stroke="#f1d9a6" strokeWidth={6} opacity={0.6} />
        {Array.from({ length: 9 }).map((_, i) => (
          <rect key={i} x={-200} y={i * 220 + 60} width={530} height={4} fill="#2a2a33" />
        ))}
      </g>
      <g transform={`translate(${(-140 * pass).toFixed(1)} 0)`}>
        <rect x={420} y={1180} width={900} height={760} fill="#4a4652" />
        {Array.from({ length: 7 }).map((_, i) => (
          <path key={i} d={`M ${470 + i * 140} 1300 L ${470 + i * 140} 1230 Q ${500 + i * 140} 1196 ${530 + i * 140} 1230 L ${530 + i * 140} 1300 Z`} fill="#2a2a33" />
        ))}
      </g>
      <Mirror>
        <Face id="cl-grad" age="young" view="three" wear="suit" hat="none" expr="smile" amount={0.55} gaze={-0.75} tilt={tilt} rim={1} x={1080 - fx - 200 * fs} y={fy} s={fs} />
        <CapAndGown x={1080 - fx - 200 * fs} y={fy} s={fs} tilt={tilt} swing={swing} />
      </Mirror>
      <LowFade y0={1150} />
    </g>
  );
};

// ------------------------------------------------------------------ 48 London 1938: through the rain on the glass
/** Rain on a pane, close: drops that sit, drops that run down leaving a trail (screen space). */
const PaneRain: React.FC<{ s: number; seed?: number; a?: number }> = ({ s, seed = 5, a = 1 }) => (
  <g opacity={a}>
    {Array.from({ length: 70 }).map((_, i) => {
      const x = hash(seed + i * 1.7) * 1080;
      const y = hash(seed + i * 3.1) * 1920;
      const r = 3 + 9 * hash(seed + i * 5.3) ** 2;
      return (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="#cfe0ff" opacity={0.16} />
          <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill="#ffffff" opacity={0.5} />
        </g>
      );
    })}
    {Array.from({ length: 16 }).map((_, i) => {
      const x = hash(seed * 7 + i * 2.3) * 1080;
      const sp = 9 + 16 * hash(seed + i * 4.1);
      const y = ((hash(seed * 3 + i * 1.9) * 2400 + s * sp) % 2400) - 240;
      const r = 6 + 5 * hash(i * 2.2 + seed);
      const wob = 4 * Math.sin(y / 60 + i);
      return (
        <g key={`r${i}`}>
          <path d={`M ${x} ${y - 260} Q ${x + wob} ${y - 120} ${x + wob * 0.5} ${y}`} stroke="#cfe0ff" strokeWidth={r * 0.55} strokeLinecap="round" fill="none" opacity={0.14} />
          <circle cx={x + wob * 0.5} cy={y} r={r} fill="#dbe7ff" opacity={0.22} />
          <circle cx={x + wob * 0.5 - r * 0.3} cy={y - r * 0.35} r={r * 0.3} fill="#ffffff" opacity={0.6} />
        </g>
      );
    })}
  </g>
);

/** Beats 48–50 (lb 0 is beat 48): close, from outside: rain on the window, his face behind it, reading under the lamp. */
export const rainFace = (t: ShotT) => {
  const push = easeInOut(t.u);
  return (
    <g>
      <defs>
        <Rad id="cl-lamp3" color="#ffd58c" mid={0.3} />
        <Rad id="cl-bokeh" color="#ffcf87" mid={0.2} />
      </defs>
      {/* the room behind the glass: dark, the lamp low on the left */}
      <rect x={0} y={0} width={1080} height={1920} fill="#0d111c" />
      <Glow id="cl-lamp3" x={120} y={1120} rx={760} ry={680} opacity={0.9} />
      <g transform={`translate(540 960) scale(${lerp(1, 1.05, push)}) translate(-540 -960)`}>
        <Face id="cl-rain" age="mid" view="three" wear="suit" hat="none" glasses={false} expr="set" amount={0.5} gaze={-0.7} tilt={7} rim={0.55} x={420} y={800} s={1.2} />
      </g>
      {/* the glass: cold night on it, the city's lights in it, the frame, the rain */}
      <rect x={0} y={0} width={1080} height={1920} fill="#4a6390" opacity={0.2} />
      {Array.from({ length: 9 }).map((_, i) => (
        <Glow key={i} id="cl-bokeh" x={hash(i * 4.4 + 2) * 1080} y={hash(i * 2.6 + 9) * 1500} rx={30 + 50 * hash(i)} opacity={0.18 + 0.2 * hash(i * 3.3)} />
      ))}
      {/* the window's frame: the upright clear of his head, on the right */}
      <rect x={905} y={-20} width={30} height={1960} fill="#070a12" />
      <rect x={-20} y={300} width={1120} height={26} fill="#070a12" />
      <PaneRain s={t.s} />
      <LowFade y0={1150} />
    </g>
  );
};

// ------------------------------------------------------------------ 50 the law book: a page turns
/** An open book from above at an angle, a page turning from right to left over `turn` 0–1 (screen
 *  space): the page flips about the spine (its text foreshortening), the pages under it change. */
const LawBook: React.FC<{ turn: number }> = ({ turn }) => {
  const lines = (x0: number, x1: number, seed: number) =>
    Array.from({ length: 30 }).map((_, i) => {
      const w = i % 9 === 8 ? 0.45 + 0.3 * hash(seed + i) : 0.92 + 0.08 * hash(seed + i);
      return <rect key={i} x={x0} y={380 + i * 26} width={(x1 - x0) * w} height={7} rx={2} fill="#6f6556" opacity={0.55} />;
    });
  const page = (side: number) => `M 540 300 L ${540 + side * 420} ${300 - 10} L ${540 + side * 440} ${1210} L 540 1230 Z`;
  const fx = Math.cos(Math.PI * clamp(turn)); // the turning page: 1 lying on the right … −1 on the left
  const lift = Math.sin(Math.PI * clamp(turn));
  const turning = turn > 0.001 && turn < 0.999;
  return (
    <g>
      <path d="M 70 270 L 1010 270 L 1050 1260 L 30 1260 Z" fill="#2c1d14" />
      <path d={page(-1)} fill="#ece2cb" />
      <path d={page(1)} fill="#efe6d0" />
      <rect x={530} y={300} width={20} height={930} fill="#000" opacity={0.18} />
      {/* left: page 1 until the turning page lands on it as page 3; right: page 2, then page 4 under it */}
      <g>{turn >= 0.999 ? lines(150, 500, 23) : lines(150, 500, 3)}</g>
      {turn < 0.999 ? <rect x={150} y={330} width={220} height={14} rx={3} fill="#4a4236" opacity={0.6} /> : null}
      <g>{turn > 0.001 ? lines(590, 950, 31) : lines(590, 950, 11)}</g>
      {turning ? (
        <g transform={`translate(540 ${(-50 * lift).toFixed(1)}) scale(${fx.toFixed(4)} 1) translate(-540 0)`}>
          <path d={page(1)} fill={fx > 0 ? "#f4ecd9" : "#e6dcc4"} />
          <g>{fx > 0 ? lines(590, 950, 11) : lines(590, 950, 23)}</g>
          {/* darker as it stands up edge-on to the lamp */}
          <path d={page(1)} fill="#000" opacity={0.35 * (1 - Math.abs(fx))} />
        </g>
      ) : null}
    </g>
  );
};

/** Beats 50–52 (lb 0 is beat 50): close on the law book under the lamp; a page turns on the beat. */
export const pageTurn = (t: ShotT) => {
  const turn = easeInOut(inv(0, 0.7, t.lb));
  return (
    <g>
      <defs>
        <Rad id="cl-lamp4" color="#ffd58c" mid={0.3} />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0d0a08" />
      <g transform={`translate(540 760) rotate(-8) scale(${lerp(1.02, 1.08, easeInOut(t.u))}) translate(-540 -760)`}>
        <LawBook turn={turn} />
      </g>
      {/* the lamp's light falling across from the left, the rain's shadow on the page */}
      <Glow id="cl-lamp4" x={160} y={520} rx={900} ry={900} opacity={0.55} />
      <rect x={0} y={0} width={1080} height={1920} fill="#1a2238" opacity={0.25} />
      <LowFade y0={1120} />
    </g>
  );
};

// ------------------------------------------------------------------ 54 the case slams shut
/** Beats 54–56 (lb 0 is beat 54): close on his suitcase on the table. The wide shot before it has the lid
 *  coming down; this one opens on the impact (the thud is on the beat): the case jolts, dust puffs out of
 *  the seam; a searchlight from the window sweeps across it. */
export const lidSnap = (t: ShotT) => {
  const hit = t.lb;
  const shake = jolt(hit, t.s, 9);
  const sweep = inv(0.5, 1.7, t.lb);
  const top = 1010;
  return (
    <g>
      <defs>
        <linearGradient id="cl-leather" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#5a3a24" />
          <stop offset={0.5} stopColor="#3b2617" />
          <stop offset={1} stopColor="#22160d" />
        </linearGradient>
        <linearGradient id="cl-beam2" x1="0" y1="0" x2="1" y2="0">
          <stop offset={0} stopColor="#dfe7ff" stopOpacity={0} />
          <stop offset={0.5} stopColor="#dfe7ff" stopOpacity={0.28} />
          <stop offset={1} stopColor="#dfe7ff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#11141d" />
      <g transform={`translate(${shake.toFixed(1)} ${(shake * 0.5).toFixed(1)}) translate(540 960) scale(1.22) translate(-540 -1120)`}>
        {/* the table top */}
        <rect x={-40} y={1260} width={1160} height={700} fill="#0a0c12" />
        <rect x={-40} y={1260} width={1160} height={3} fill="#8a9ac0" opacity={0.35} />
        {/* the case: its body, the seam, the lid (hinged at the back, coming down towards us) */}
        <rect x={110} y={top} width={860} height={250} rx={18} fill="url(#cl-leather)" />
        <rect x={110} y={top + 236} width={860} height={14} rx={6} fill="#1a110a" />
        {[0.07, 0.93].map((f) => (
          <rect key={f} x={110 + 860 * f - 22} y={top + 20} width={44} height={210} rx={10} fill="#2a1b10" opacity={0.8} />
        ))}
        {/* the lid, shut */}
        <g>
          <rect x={100} y={top - 130} width={880} height={140} rx={20} fill="url(#cl-leather)" />
          <rect x={100} y={top - 130} width={880} height={4} fill="#d9b779" opacity={0.35} />
          {/* the handle on the lid's front */}
          <path d={`M 450 ${top - 130} Q 540 ${top - 210} 630 ${top - 130}`} stroke="#1c120b" strokeWidth={26} fill="none" strokeLinecap="round" />
          {/* the latches, brass */}
          {[290, 790].map((x) => (
            <g key={x}>
              <rect x={x - 34} y={top - 26} width={68} height={50} rx={6} fill="#b58d45" />
              <rect x={x - 34} y={top - 26} width={68} height={8} rx={4} fill="#f6dc9a" opacity={0.8} />
            </g>
          ))}
        </g>
        {/* dust puffing out of the seam as it shuts */}
        {hit >= 0 && hit < 1.2
          ? Array.from({ length: 26 }).map((_, j) => {
              const d = easeOut(clamp(hit / 1.2));
              const x0 = 140 + (j / 25) * 800;
              return <circle key={j} cx={x0 + (hash(j * 2.7) - 0.5) * 120 * d} cy={top - 10 - 140 * d * hash(j * 1.3)} r={3 + 5 * hash(j)} fill="#d8cbb0" opacity={0.45 * (1 - d)} />;
            })
          : null}
      </g>
      {/* a searchlight through the window sweeping across */}
      <rect x={lerp(-700, 1100, sweep)} y={0} width={500} height={1920} fill="url(#cl-beam2)" transform="skewX(-12)" />
      <LowFade y0={1180} />
    </g>
  );
};

// ------------------------------------------------------------------ 58, 60 1941: his face in the firelight
/** Beats 58–60 and 60–61 (lb 0 on the bomb): his face lit by the fire of a bomb on the horizon, looking up;
 *  `near` 1 is the closer of the two. */
export const warFace = (t: ShotT, near: number) => {
  const flare = Math.exp(-Math.max(0, t.lb) * 2.4);
  const shake = jolt(t.lb, t.s, 7 + 5 * near);
  const k = lerp(1.15, 1.6, near);
  return (
    <g>
      <defs>
        <Rad id="cl-fire" color="#ff7a2f" mid={0.3} />
        <linearGradient id="cl-smoke" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor="#05060b" />
          <stop offset={0.7} stopColor="#1a1218" />
          <stop offset={1} stopColor="#3a1d14" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#cl-smoke)" />
      <Glow id="cl-fire" x={80} y={1500} rx={1000} ry={900} opacity={0.35 + 0.65 * flare} />
      <g transform={`translate(${shake.toFixed(1)} ${(shake * 0.4).toFixed(1)}) translate(540 960) scale(${k}) translate(-540 -960)`}>
        <Face id={`cl-war${near}`} age="mid" view="three" wear="baju" hat="songkok" expr="set" amount={0.85} gaze={-0.85} tilt={-9} rim={0.4 + 0.6 * flare} x={430} y={820} s={1.15} />
      </g>
      {/* the fire's colour over everything as it flares */}
      <rect x={0} y={0} width={1080} height={1920} fill="#ff8a3d" opacity={0.18 * flare} style={{ mixBlendMode: "overlay" }} />
      <LowFade y0={1180} />
    </g>
  );
};
