import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, easeIn, inv, lerp, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { CapCard, CapLines, mainOf, useLang } from "../captions";
import { TEXT } from "../content.ts";
import { CHILDHOOD } from "../life/childhood";
import { KitDefs, type Shot } from "../life/kit";
import { ELECTION } from "../life/election";
import { KEDAH } from "../life/kedah";
import { MELAKA } from "../life/melaka";
import { RETURN } from "../life/return";
import { VOYAGE } from "../life/voyage";
import { WAR } from "../life/war";
import { Serif } from "../parts";
import { C } from "../style.ts";
import { B, CAPTIONS, dateOfDays, daysAt, SHOTS, YEARS } from "../timeline.ts";

// The opening and his life (beats 0–128 in the seventh version; the fifth version's wording below). JIN: in every event Tunku himself is the
// centre of the picture, seen in the third person doing what he did; each scene told by his
// actions and a whole picture, the cards only helping. One shot at a time (SHOTS in timeline.ts,
// each on a bar line, a hard cut between them); the cards (CAPTIONS) one at a time in the lower
// third; in the last shot the counter of the days to 31 August 1957 (558 … 3, 2, 1), then day 0.

const DRAW: Record<string, Shot> = { ...CHILDHOOD, ...VOYAGE, ...KEDAH, ...WAR, ...RETURN, ...ELECTION, ...MELAKA };

// a shot not drawn yet: its name on a dark frame (only while the scenes are being built)
const placeholder =
  (id: string): Shot =>
  () => (
    <g>
      <rect width={1080} height={1920} fill="#0b1020" />
      <text x={540} y={900} fill="#555" fontSize={60} textAnchor="middle">
        {id}
      </text>
    </g>
  );

const shotAt = (s: number) => {
  let k = 0;
  while (k + 1 < SHOTS.length && s >= at(SHOTS[k + 1].from)) k++;
  return SHOTS[k];
};

// ------------------------------------------------------------------ the counter (Melaka, beats 504–516)
const Counter: React.FC<{ s: number; b: number }> = ({ s, b }) => {
  const lang = useLang();
  if (s < at(B.days) - 0.75 || s >= at(B.day0)) return null;
  const flip = whip(s - at(B.days), 0, 8);
  const rolling = b >= B.roll && b < B.tick;
  const value = daysAt(b);
  const lands = [B.tick, B.tick + 1, B.tick + 2].reduce((acc, l) => Math.max(acc, s >= at(l) - 0.75 ? Math.exp(-(s - at(l)) / 5) : 0), 0);
  const side = mainOf({ zh: TEXT.days.after.zh, en: "", ms: TEXT.days.after.ms }, lang);
  const before = lang === "zh" ? TEXT.days.before.zh : "";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", opacity: clamp(flip * 1.4) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: -60, height: 480, background: "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(5,8,17,0.7), rgba(5,8,17,0) 100%)" }} />
      <div style={{ position: "relative", display: "flex", justifyContent: "center", alignItems: "baseline", gap: 18, transform: `scale(${(1 + 0.2 * lands) * lerp(1.3, 1, flip)})` }}>
        {before ? (
          <Serif size={64} weight={800}>
            {before}
          </Serif>
        ) : null}
        <div style={{ filter: rolling ? "blur(1.6px)" : "none" }}>
          <Serif size={210} gold weight={900} style={{ lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {value}
          </Serif>
        </div>
        <Serif size={64} weight={800}>
          {side}
        </Serif>
      </div>
      <Serif size={32} weight={700} spacing={10} color="rgba(244,241,234,0.85)" style={{ position: "relative", marginTop: 10 }}>
        {value === 1 ? TEXT.days.one : TEXT.days.en}
      </Serif>
      <Serif size={30} weight={700} spacing={6} gold style={{ position: "relative", marginTop: 12, fontVariantNumeric: "tabular-nums", opacity: 0.9 }}>
        {dateOfDays(value)}
      </Serif>
    </div>
  );
};

// ------------------------------------------------------------------ the year line (sixth version)
// A small gold year at the top that changes on the cuts (YEARS in timeline.ts); none at the window,
// the donation (its year is not certain) and the counter. At the exam it rolls from 1924 to 1949.
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
const YearLine: React.FC<{ s: number; b: number }> = ({ s, b }) => {
  let k = -1;
  for (let i = 0; i < YEARS.length; i++) if (s >= at(YEARS[i].at) - 0.75) k = i;
  const y = k < 0 ? null : YEARS[k];
  if (!y || y.year === null || s >= at(B.day0)) return null;
  const pop = whip(s - at(y.at), 0.2, 8);
  let value = y.year;
  let rolling = false;
  if (y.from !== undefined && y.rollTo !== undefined) {
    const u = clamp((b - y.at) / (y.rollTo - y.at));
    value = Math.round(lerp(y.from, y.year, smoother(u)));
    rolling = u > 0 && u < 1;
  }
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 132, display: "flex", justifyContent: "center", alignItems: "center", gap: 22, opacity: clamp(pop * 1.3), transform: `translateY(${(1 - pop) * -14}px)` }}>
      <div style={{ width: 64, height: 2, background: `linear-gradient(90deg, rgba(243,201,120,0), ${C.gold})` }} />
      <div style={{ filter: rolling ? "blur(1.2px)" : "none", textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>
        <Serif size={50} gold weight={800} spacing={6} style={{ fontVariantNumeric: "tabular-nums" }}>
          {value}
        </Serif>
      </div>
      <div style={{ width: 64, height: 2, background: `linear-gradient(90deg, ${C.gold}, rgba(243,201,120,0))` }} />
    </div>
  );
};

// The title over the opening shot, at the top in gold (JIN, after the sixth version: a title that
// catches the eye). Whole from the first frame, so that frame can be the cover; settles in over
// half a beat; gone on the cut to the sons (beat 8), with the card under it.
const Hook: React.FC<{ s: number }> = ({ s }) => {
  const to = at(B.sons);
  if (s >= to) return null;
  const out = clamp((s - (to - 3)) / 3);
  const settle = 1 + 0.04 * (1 - clamp(s / 14)) ** 3;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 440, opacity: 0.9 * (1 - out), background: "radial-gradient(ellipse 72% 62% at 50% 38%, rgba(3,5,10,0.92), rgba(3,5,10,0) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, opacity: 1 - out, transform: `scale(${settle})`, transformOrigin: "50% 0%" }}>
        <CapLines cap={TEXT.hook} big={72} small={34} gold strong />
      </div>
    </>
  );
};

// ------------------------------------------------------------------ the scene
export const Life: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  const shot = shotAt(s);
  const draw = DRAW[shot.id] ?? placeholder(shot.id);
  const len = shot.to - shot.from;
  const lb = b - shot.from;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        {draw({ b, s, lb, len, u: clamp(lb / len) })}
      </svg>
      {CAPTIONS.map((c) => (
        <CapCard key={c.id} cap={TEXT.caps[c.id]} s={s} from={at(c.from)} to={at(c.to)} />
      ))}
      <Hook s={s} />
      <YearLine s={s} b={b} />
      <Counter s={s} b={b} />
      {/* the last beat: the frame fills with light just before day 0 */}
      <div style={{ position: "absolute", inset: 0, background: "#fff2d6", opacity: 0.55 * easeIn(inv(B.day0 - 0.5, B.day0, b)) }} />
    </AbsoluteFill>
  );
};

// Beat 516: the counter's 0 stamped over the empty stage, gone before the date lands at beat 518.
export const DayZero: React.FC = () => {
  const s = useCurrentFrame();
  const lang = useLang();
  const t = s - at(B.day0);
  if (t < -0.75 || t > 26) return null;
  const k = whip(t, 0, 8);
  const away = easeIn(inv(14, 26, t));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", opacity: (1 - away) * clamp(k * 1.5) }}>
      <div style={{ display: "inline-block", transform: `scale(${lerp(1.5, 1, k) * lerp(1, 0.6, away)})`, transformOrigin: "50% 30%" }}>
        <Serif size={300} gold weight={900} style={{ lineHeight: 1 }}>
          0
        </Serif>
      </div>
      <Serif size={56} weight={800} style={{ marginTop: 6 }}>
        {mainOf(TEXT.dayTag, lang)}
      </Serif>
      <Serif size={30} weight={700} spacing={10} color={C.sub} style={{ marginTop: 8 }}>
        {TEXT.dayTag.en}
      </Serif>
    </div>
  );
};
