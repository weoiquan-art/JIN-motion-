import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeIn, easeInOut, inv, pop, whip } from "../../postcode/anim.ts";
import { at } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Dust, Land, Serif } from "../parts";
import { C } from "../style.ts";
import { B, dayOf } from "../timeline.ts";

// The announcement (beats 24–44): what the 558 days are. A gold line, one pixel and a half a day,
// drawn from 20 February 1956 (Melaka, the date is announced) to 31 August 1957, with a tick for
// each month; the two days the road will stop at (the stadium begun, the stadium finished)
// are small marks on it. Each piece lands on a beat and stays up for at least eight beats:
//   beat 24   the line starts at its left end; 20 February 1956 · MELAKA, what he announced
//   beat 30   the line reaches 31.08.1957: the ring, the date, Independence Day
//   beat 34   the bracket over the whole line: 558 days to go
//   beats 40–44  (the song's kick drops out) the camera dives into the line's left end

const X0 = 110;
const X1 = 970;
const LY = 1000;
const PX = (X1 - X0) / 558;
const xOf = (day: number) => X0 + day * PX;
const MONTHS = (() => {
  const out: { day: number; year: boolean }[] = [];
  for (let i = 0; i < 18; i++) {
    const y = 1956 + Math.floor((i + 2) / 12);
    const m = ((i + 2) % 12) + 1; // March 1956 … August 1957
    out.push({ day: dayOf(y, m, 1), year: m === 1 });
  }
  return out;
})();
const MARKS = [dayOf(1956, 9, 25), dayOf(1957, 8, 21)];
const YEAR_X = [(xOf(0) + xOf(dayOf(1957, 1, 1))) / 2, (xOf(dayOf(1957, 1, 1)) + X1) / 2];

export const Announce: React.FC = () => {
  const s = useCurrentFrame();
  const enter = pop(s - at(B.promise), 8);
  const drawn = easeInOut(inv(at(B.promise), at(B.target), s));
  const head = xOf(558 * drawn);
  const ring = whip(s - at(B.target), 0.8, 10);
  const bracket = easeInOut(inv(at(B.span), at(B.span) + 10, s));
  // a slow push, then the dive into the line's left end (beats 40–44)
  const push = 1 + 0.03 * inv(at(B.promise), at(B.dive), s);
  const dive = easeIn(inv(at(B.dive), at(B.road), s));
  const zoom = push * (1 + 9 * dive * dive);
  const fade = 1 - inv(at(B.road) - 6, at(B.road), s);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: enter * fade, transform: `scale(${zoom})`, transformOrigin: `${X0}px ${LY}px` }}>
      <Dust s={s} x={60} y={200} w={960} h={1500} n={50} opacity={0.55} seed={11} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <filter id="pr-glow" x="-20%" y="-200%" width="140%" height="500%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <radialGradient id="pr-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe7a8" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
          </radialGradient>
        </defs>
        {/* a glow along the line */}
        <ellipse cx={540} cy={LY} rx={520} ry={70} fill="#2a3456" opacity={0.55} filter="url(#pr-glow)" />
        {/* month ticks, a taller one at the new year; they appear as the line passes */}
        {MONTHS.map((m, i) => {
          const x = xOf(m.day);
          const on = clamp((head - x) / 30);
          return <rect key={i} x={x - 1} y={LY - (m.year ? 22 : 10)} width={2} height={m.year ? 44 : 20} fill={m.year ? C.gold : C.cream} opacity={(m.year ? 0.9 : 0.45) * on} />;
        })}
        {/* the line itself, with its glowing head */}
        <rect x={X0} y={LY - 2} width={Math.max(0, head - X0)} height={4} rx={2} fill={C.gold} />
        <rect x={X0} y={LY - 2} width={Math.max(0, head - X0)} height={4} rx={2} fill={C.goldHi} filter="url(#pr-glow)" opacity={0.8} />
        {drawn < 1 ? <circle cx={head} cy={LY} r={26} fill="url(#pr-halo)" /> : null}
        {/* the two days the road will stop at */}
        {MARKS.map((d, i) => {
          const x = xOf(d);
          const on = clamp((head - x) / 30);
          return <path key={i} d={`M ${x} ${LY - 9} L ${x + 7} ${LY} L ${x} ${LY + 9} L ${x - 7} ${LY} Z`} fill={C.goldHi} opacity={0.75 * on} />;
        })}
        {/* the left end: today, 20.02.1956 */}
        <circle cx={X0} cy={LY} r={11 * enter} fill={C.goldHi} />
        <circle cx={X0} cy={LY} r={40} fill="url(#pr-halo)" opacity={0.6 * enter} />
        {/* the right end: the ring around 31.08.1957 */}
        {s >= at(B.target) - 0.75 ? (
          <>
            <circle cx={X1} cy={LY} r={18 * ring} fill="none" stroke={C.goldHi} strokeWidth={4} />
            <circle cx={X1} cy={LY} r={7} fill={C.goldHi} opacity={clamp(ring)} />
            <circle cx={X1} cy={LY} r={60} fill="url(#pr-halo)" opacity={0.7 * clamp(ring)} />
          </>
        ) : null}
        {/* the bracket over the whole line: 558 days */}
        {bracket > 0 ? (
          <path
            d={`M ${X0} ${LY - 26} L ${X0} ${LY - 46} L ${538 - 6} ${LY - 46} L 540 ${LY - 58} L ${540 + 6} ${LY - 46} L ${X1} ${LY - 46} L ${X1} ${LY - 26}`}
            fill="none"
            stroke={C.gold}
            strokeWidth={2.5}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={`${bracket} 1`}
            opacity={0.9}
          />
        ) : null}
      </svg>
      {/* year labels and the two dates under the line */}
      {TEXT.years.map((y, i) => (
        <div key={y} style={{ position: "absolute", left: YEAR_X[i] - 100, width: 200, top: LY + 26, textAlign: "center", opacity: 0.55 * clamp((head - YEAR_X[i] + 60) / 60) }}>
          <Serif size={22} weight={600} spacing={6} color={C.faint}>
            {y}
          </Serif>
        </div>
      ))}
      <Land s={s} from={at(B.promise)} x={X0 - 14} y={LY + 64} align="left" rise={12} scaleFrom={1}>
        <Serif size={28} weight={800} gold spacing={2}>
          {TEXT.ends[0]}
        </Serif>
      </Land>
      <Land s={s} from={at(B.target)} x={X1 + 14} y={LY + 64} align="right" rise={12} scaleFrom={1}>
        <Serif size={28} weight={800} gold spacing={2}>
          {TEXT.ends[1]}
        </Serif>
      </Land>
      {/* what happened on 20 February 1956 */}
      <Land s={s} from={at(B.promise) + 1} x={540} y={290}>
        <Serif size={76} gold weight={900}>
          {TEXT.promise.date}
        </Serif>
        <Serif size={34} weight={700} spacing={12} style={{ marginTop: 14 }}>
          {TEXT.promise.place}
        </Serif>
      </Land>
      <Land s={s} from={at(B.promise + 1)} x={540} y={470} rise={18}>
        <div style={{ width: 960 }}>
          <Serif size={44} weight={800} style={{ lineHeight: 1.22 }}>
            {TEXT.promise.en[0]}
            <br />
            {TEXT.promise.en[1]}
          </Serif>
          <Serif size={32} weight={700} color={C.sub} style={{ marginTop: 16 }}>
            {TEXT.promise.zh}
          </Serif>
          <Serif size={26} weight={600} color={C.faint} style={{ marginTop: 10, whiteSpace: "normal" }}>
            {TEXT.promise.ms}
          </Serif>
        </div>
      </Land>
      {/* the bracket's label */}
      <Land s={s} from={at(B.span)} x={540} y={800} rise={14}>
        <Serif size={60} gold weight={900}>
          {TEXT.span.en}
        </Serif>
        <Serif size={28} weight={700} color={C.sub} style={{ marginTop: 10 }}>
          {TEXT.span.zh} · {TEXT.span.ms}
        </Serif>
      </Land>
      {/* the day he announced */}
      <Land s={s} from={at(B.target)} x={540} y={1190} scaleFrom={1.25}>
        <Serif size={84} gold weight={900}>
          {TEXT.target.date}
        </Serif>
        <Serif size={38} weight={800} style={{ marginTop: 14 }}>
          {TEXT.target.en}
        </Serif>
        <Serif size={28} weight={700} color={C.sub} style={{ marginTop: 10 }}>
          {TEXT.target.zh} · {TEXT.target.ms}
        </Serif>
      </Land>
      {/* the dive: the left end burns white */}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at ${X0}px ${LY}px, rgba(255,242,214,${0.9 * dive}) 0%, rgba(255,242,214,${0.4 * dive}) 30%, rgba(255,242,214,0) 70%)` }} />
    </div>
  );
};
