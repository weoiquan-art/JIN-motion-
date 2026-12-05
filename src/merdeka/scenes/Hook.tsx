import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeIn, easeInOut, inv, lerp, pop, whip } from "../../postcode/anim.ts";
import { at, beatNow } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Dust, Serif } from "../parts";
import { C } from "../style.ts";
import { B } from "../timeline.ts";

// The hook (beats 0–24), after the 43.03 reference: a question, then the answer — in words only.
// Third version: slower, so it can be read (each line lands on its beat, the question stays up
// six seconds before the answer), and without his voice (JIN: it gave the climax away).
//   frame 0     the question in English (the cover: a whole sentence, not half of one)
//   beats 2, 4  the Chinese, the Malay
//   beats 12–14 the answer, a syllable a beat: MER · DE · KA!
//   beat 15     what it means
//   beats 22–24 the hook fades as the promise begins

const Q_Y = 610;
const W_Y = 1010;

export const Hook: React.FC = () => {
  const s = useCurrentFrame();
  const b = beatNow(s);
  // the question rises and dims a little when the answer comes; everything fades at the end
  const rise = easeInOut(inv(at(B.answer) - 2, at(B.answer) + 10, s));
  const qAlpha = lerp(1, 0.55, rise);
  const out = easeIn(inv(at(B.hookOut), at(B.promise), s));
  const beatPulse = b >= B.answer ? Math.exp(-(s - at(Math.floor(b))) / 5) : 0;
  const glow = s >= at(B.answer + 2) - 0.75 ? 0.6 + 0.4 * beatPulse : s >= at(B.answer) - 0.75 ? 0.35 : 0;
  // the English question is already there on frame 0 (the cover), the other lines land on their beats
  const line = (from: number, children: React.ReactNode, y: number) => {
    const k = from <= 0 ? 1 : whip(s - from, 0.25, 9);
    return s < from - 0.75 ? null : (
      <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: clamp(k * 1.3), transform: `translateY(${(1 - k) * 24}px)` }}>{children}</div>
    );
  };
  const syl = (i: number) => {
    const from = at(B.answer + i);
    const k = whip(s - from, 0.6, 8);
    const on = s >= from - 0.75;
    return (
      <span style={{ display: "inline-block", opacity: on ? clamp(0.25 + k) : 0.07, transform: `scale(${on ? 1.25 - 0.25 * k : 1})`, transformOrigin: "50% 60%" }}>
        <Serif size={140} gold weight={900} spacing={4} style={{ display: "inline-block", filter: on ? `drop-shadow(0 0 ${18 + 40 * glow}px rgba(255,200,110,${0.35 + 0.4 * glow}))` : "none" }}>
          {TEXT.syllables[i]}
        </Serif>
      </span>
    );
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - out, transform: `scale(${1 + 0.06 * out})` }}>
      {/* a soft cone of light from above */}
      <div style={{ position: "absolute", left: 140, right: 140, top: -200, height: 1500, background: "linear-gradient(180deg, rgba(255,230,170,0.16), rgba(255,220,150,0))", clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)", filter: "blur(30px)", opacity: lerp(0.6, 1, glow) }} />
      <Dust s={s} x={160} y={200} w={760} h={1400} n={60} opacity={0.7} seed={3} />
      <div style={{ position: "absolute", inset: 0, opacity: qAlpha, transform: `translateY(${-150 * rise}px)` }}>
        {line(
          at(B.q1),
          <Serif size={76} weight={800}>
            {TEXT.hook.en[0]}
          </Serif>,
          Q_Y,
        )}
        {line(
          at(B.q2),
          <Serif size={76} weight={800}>
            {TEXT.hook.en[1]}
            <span style={{ color: C.goldHi, textShadow: "0 0 22px rgba(255,200,110,0.6)" }}>{TEXT.hook.en[2]}</span>
            {TEXT.hook.en[3]}
          </Serif>,
          Q_Y + 94,
        )}
        {line(
          at(B.qZh),
          <Serif size={40} weight={700} color={C.sub}>
            {TEXT.hook.zh}
          </Serif>,
          Q_Y + 214,
        )}
        {line(
          at(B.qMs),
          <Serif size={27} weight={600} color={C.faint} style={{ whiteSpace: "normal", padding: "0 90px", lineHeight: 1.4 }}>
            {TEXT.hook.ms}
          </Serif>,
          Q_Y + 276,
        )}
      </div>
      {/* the answer, a syllable a beat */}
      {s >= at(B.answer) - 0.75 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: W_Y, textAlign: "center" }}>
          <div style={{ whiteSpace: "nowrap" }}>
            {syl(0)}
            {syl(1)}
            {syl(2)}
          </div>
          <div style={{ marginTop: 26, opacity: pop(s - at(B.gloss), 6), display: "flex", justifyContent: "center", alignItems: "baseline", gap: 22 }}>
            <Serif size={50} weight={700}>
              {TEXT.meaning.en}
            </Serif>
            <Serif size={30} weight={600} color={C.faint}>
              ·
            </Serif>
            <Serif size={46} weight={800} gold>
              {TEXT.meaning.zh}
            </Serif>
          </div>
        </div>
      ) : null}
    </div>
  );
};
