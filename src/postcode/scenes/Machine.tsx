import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, fadeOut, inv, lerp, noise1, pop, whip } from "../anim.ts";
import { LABELS, STATE_NAMES } from "../content.ts";
import { EN, MONO, ZH } from "../fonts";
import { appear, Envelope, Led, Stamp, Tag } from "../parts";
import { C } from "../theme.ts";
import { useTL } from "../tl";

// The sorting machine: a steel panel with a read-out, a red jam lamp and a belt.
const Panel: React.FC<{ s: number; jam: number; read: string; lit: (i: number) => number; color?: (i: number) => string; label?: string }> = ({
  s,
  jam,
  read,
  lit,
  color,
  label,
}) => {
  const { T, B, beatNow } = useTL();
  // the red frame blinks on the 8ths of the music from the JAM beat
  const blink = jam > 0 ? (Math.floor((beatNow(s) - B.jam) * 2) % 2 === 0 ? 1 : 0.35) * jam : 0;
  const belt = (s * 6) % 60;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.steelHi} />
            <stop offset="100%" stopColor={C.steel} />
          </linearGradient>
        </defs>
        <rect x={80} y={230} width={920} height={500} rx={36} fill="url(#panel)" stroke={blink > 0 ? C.red : "rgba(255,255,255,0.14)"} strokeWidth={blink > 0 ? 8 : 3} opacity={1} />
        {/* read-out window */}
        <rect x={190} y={286} width={700} height={160} rx={22} fill="#060b16" stroke="rgba(255,255,255,0.1)" strokeWidth={3} />
        <Led x={540} y={366} text={read} h={112} lit={lit} color={color} />
        {/* jam lamp */}
        <circle cx={930} cy={290} r={20} fill={blink > 0 ? C.red : "#3a1a1a"} style={blink > 0.5 ? { filter: `drop-shadow(0 0 18px ${C.red})` } : undefined} />
        <circle cx={870} cy={290} r={20} fill={jam <= 0 && s >= T.reveal ? C.mint : "#163a30"} />
        {/* belt */}
        <rect x={110} y={690} width={860} height={34} rx={17} fill="#0d1424" />
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={110 + ((i * 60 + belt) % 900) - 20} y={697} width={24} height={20} rx={4} fill="rgba(255,255,255,0.08)" />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 120, top: 250, fontFamily: ZH, fontWeight: 800, fontSize: 26, color: C.sub, letterSpacing: 2 }}>
        {LABELS.machine.zh} <span style={{ fontFamily: EN, fontSize: 18, fontWeight: 700, color: C.faint, letterSpacing: 3 }}>{LABELS.machine.en}</span>
      </div>
      {label ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 486, textAlign: "center", fontFamily: EN, fontSize: 20, fontWeight: 700, letterSpacing: 4, color: C.faint }}>{label}</div>
      ) : null}
    </>
  );
};

// ------------------------------------------------------------------ hook: 39000, which state?
export const Hook: React.FC = () => {
  const s = useCurrentFrame();
  const { T, B, plus, beatNow } = useTL();
  const slide = whip(s - T.slideIn, 0.25, 14);
  const beat = beatNow(s);
  const read = s >= T.scan ? "39000" : "-----";
  const jamT = s - T.jam;
  const jam = jamT < -0.75 ? 0 : s < T.reveal ? 1 : 0;
  const hop = jamT < -0.75 ? 0 : Math.exp(-Math.max(0, jamT) / 6) * whip(jamT, 0, 3);
  const shake = jam > 0 ? noise1(s * 1.3, 4) * 10 * Math.exp(-Math.max(0, jamT) / 8) : 0;
  const scanX = lerp(-60, 460, inv(T.scan, T.scan + 12, s));
  const toPahang = whip(s - T.reveal, 0.4, 10);
  const leaveCards = fadeOut(s - (T.kuantan - 8), 8);
  const fan = s >= T.kuantan - 0.75;
  // after L03, if the intro has room: the three Pahang letters drop into one bin, one per beat
  const sortOn = !Number.isNaN(B.sort);
  const into = (i: number) => (sortOn ? whip(s - plus(B.sort, i), 0, 6) : 0);
  const binIn = sortOn ? whip(s - plus(B.sort, -0.5), 0.3, 8) : 0;
  const BIN: [number, number] = [540, 1225];
  const drop = (x: number, y: number, i: number, dx: number): [number, number] => [lerp(x, BIN[0] + dx, into(i)), lerp(y, BIN[1] - 10, into(i)) - Math.sin(Math.PI * into(i)) * 60];
  return (
    <>
      <Panel
        s={s}
        jam={jam}
        read={read}
        lit={(i) => (s < T.scan ? 0.15 : i < 2 ? 1 : 0.35)}
        color={(i) => (i < 2 ? (s >= T.reveal ? C.mint : C.amber) : C.amber)}
      />
      {/* the letter on the belt (it moves up into the fan for L03) */}
      <Envelope
        x={drop(lerp(-320, 540, slide) + shake, 0, 1, 0)[0]}
        y={drop(0, lerp(580, fan ? 1030 : 580, whip(s - (T.kuantan - 0.75), 0.3, 12)) - 120 * hop, 1, 0)[1]}
        w={fan ? lerp(440, 300, whip(s - T.kuantan, 0.3, 12)) : 440}
        scale={lerp(1, 0.42, into(1))}
        code="39000"
        hi={s >= T.scan ? 1 : 0}
        hiColor={s >= T.reveal ? C.mint : C.amber}
        rot={jam > 0 ? -3 * hop : 0}
        opacity={into(1) >= 1 ? 0 : 1}
      >
        {/* scanner beam */}
        {s >= T.scan && s < T.scan + 14 ? <div style={{ position: "absolute", left: scanX, top: 0, width: 6, height: "100%", background: C.red, boxShadow: `0 0 24px ${C.red}` }} /> : null}
      </Envelope>
      {s >= T.reveal ? (
        <div style={{ opacity: 1 - into(1) }}>
          <Stamp at={T.reveal} s={s} zh={LABELS.stamp.zh} en={LABELS.stamp.en} color={C.mint} x={fan ? 560 : 600} y={fan ? 985 : 560} size={fan ? 28 : 50} />
        </div>
      ) : null}
      {/* JAM */}
      {jam > 0 ? <Tag x={540} y={236} zh={LABELS.jam.zh} en={LABELS.jam.en} color={C.red} border={C.red} bg="rgba(40,8,8,0.92)" size={52} scale={appear(s, T.jam, 1.6, 8).k} /> : null}
      {/* the three guesses */}
      {s < T.kuantan
        ? LABELS.quiz.map((q, i) => {
            const a = appear(s, plus(B.quiz, 0.5 * i), 1.3, 8);
            const picked = i === 1 && s >= T.reveal;
            const guessed = i === 0 && s >= T.perak;
            const wrong = i === 0 && s >= T.reveal;
            // between the question and the JAM the machine "tries" each state, one per beat
            const k = Math.floor(beat) - Math.ceil(B.quiz + 1.5);
            const trying = s >= plus(Math.ceil(B.quiz + 1.5), 0) && s < T.jam && ((k % 3) + 3) % 3 === i;
            const col = picked ? C.mint : (guessed && !wrong) || trying ? C.amber : C.ink;
            return (
              <div key={i} style={{ position: "absolute", left: 210 + i * 330 - 140, top: 840, width: 280, opacity: a.o * leaveCards * (wrong ? 0.45 : 1), transform: `scale(${a.k * (picked ? 1 + 0.08 * toPahang : 1)})` }}>
                <div
                  style={{
                    height: 170,
                    borderRadius: 26,
                    border: `4px solid ${picked ? C.mint : (guessed && !wrong) || trying ? C.amber : "rgba(255,255,255,0.18)"}`,
                    background: picked ? "rgba(63,224,181,0.12)" : trying ? "rgba(255,181,71,0.14)" : "rgba(255,255,255,0.04)",
                    textAlign: "center",
                    paddingTop: 26,
                  }}
                >
                  <div style={{ fontFamily: EN, fontSize: 24, fontWeight: 800, color: C.faint }}>{"ABC"[i]}</div>
                  <div style={{ fontFamily: ZH, fontSize: 46, fontWeight: 900, color: col, textDecoration: wrong ? "line-through" : undefined }}>{q.zh}</div>
                  <div style={{ fontFamily: EN, fontSize: 22, fontWeight: 600, color: C.sub }}>{q.en}</div>
                </div>
                {i === 0 && s >= T.perak ? (
                  <div style={{ marginTop: 12, textAlign: "center", fontFamily: ZH, fontSize: 26, fontWeight: 700, color: C.amber, opacity: pop(s - T.perak) }}>{LABELS.perakBin.zh}</div>
                ) : null}
              </div>
            );
          })
        : null}
      {/* L03: three Pahang letters side by side */}
      {fan ? (
        <>
          <Tag x={540} y={820} zh={LABELS.samePahang.zh} en={LABELS.samePahang.en} color={C.mint} border="rgba(63,224,181,0.5)" size={34} scale={appear(s, T.kuantan, 1, 8).k} opacity={pop(s - T.kuantan)} />
          {sortOn && s >= plus(B.sort, -0.5) - 0.75 ? (
            <div style={{ position: "absolute", left: BIN[0] - 270, top: BIN[1] - 70 + (1 - binIn) * 260, width: 540, height: 150, borderRadius: 24, border: `4px solid ${C.mint}`, background: "rgba(63,224,181,0.10)", opacity: pop(s - plus(B.sort, -0.5), 4) }}>
              <div style={{ position: "absolute", left: 26, top: 18, fontFamily: ZH, fontSize: 40, fontWeight: 900, color: C.mint }}>{STATE_NAMES["MY-06"].zh}</div>
              <div style={{ position: "absolute", left: 28, top: 72, fontFamily: EN, fontSize: 22, fontWeight: 700, color: C.sub, letterSpacing: 3 }}>{STATE_NAMES["MY-06"].en.toUpperCase()}</div>
              {["25", "39", "69"].map((c, i) => (
                <div key={c} style={{ position: "absolute", left: 230 + i * 100, top: 34, fontFamily: EN, fontSize: 64, fontWeight: 900, color: [C.sky, C.amber, C.red][i], opacity: pop(s - plus(B.sort, i) - 3, 3), transform: `scale(${1.5 - 0.5 * whip(s - plus(B.sort, i) - 3, 0.4, 6)})` }}>
                  {c}
                </div>
              ))}
            </div>
          ) : null}
          <Envelope x={drop(200, 1030, 0, -40)[0]} y={drop(200, 1030, 0, -40)[1]} w={300} code="25503" hi={1} hiColor={C.sky} scale={appear(s, T.kuantan, 1.2, 9).k * lerp(1, 0.42, into(0))} opacity={pop(s - T.kuantan) * (into(0) >= 1 ? 0 : 1)} rot={-4 * (1 - into(0))} />
          <Envelope x={drop(880, 1030, 2, 40)[0]} y={drop(880, 1030, 2, 40)[1]} w={300} code="69000" hi={1} hiColor={C.red} scale={appear(s, T.genting, 1.2, 9).k * lerp(1, 0.42, into(2))} opacity={pop(s - T.genting) * (into(2) >= 1 ? 0 : 1)} rot={4 * (1 - into(2))} />
          {[
            { x: 200, at: T.kuantan, l: LABELS.kuantan },
            { x: 540, at: T.kuantan, l: LABELS.cameron },
            { x: 880, at: T.genting, l: LABELS.genting },
          ].map(({ x, at, l }, i) => (
            <div key={l.en} style={{ position: "absolute", left: x - 150, width: 300, top: 1140, textAlign: "center", opacity: pop(s - at) * (1 - into(i)) }}>
              <div style={{ fontFamily: ZH, fontSize: 32, fontWeight: 800, color: C.ink }}>{l.zh}</div>
              <div style={{ fontFamily: EN, fontSize: 20, color: C.sub }}>{l.en}</div>
            </div>
          ))}
        </>
      ) : null}
    </>
  );
};

// ------------------------------------------------------------------ machines read digits
export const Ocr: React.FC = () => {
  const s = useCurrentFrame();
  const { T, B, plus } = useTL();
  const intro = appear(s, T.ocr, 0.6, 9);
  const wob = (k: number) => noise1(s * 0.5, k) * 10;
  const zip = s >= T.smooth ? ((s - T.smooth) * 70) % 1400 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: intro.o, transform: `translateY(${(1 - intro.k) * 60}px)` }}>
      {/* row 1: a handwritten place name, read slowly */}
      <div style={{ position: "absolute", left: 120, top: 300, width: 840, height: 250, borderRadius: 28, background: "#0d1526", border: "3px solid rgba(255,255,255,0.12)" }}>
        <div style={{ position: "absolute", left: 70, top: 70, fontFamily: EN, fontStyle: "normal", fontWeight: 500, fontSize: 92, color: C.paper, transform: "skewX(-14deg)", letterSpacing: 2 }}>{LABELS.handwriting}</div>
        <div style={{ position: "absolute", left: 50 + wob(1), top: 50 + wob(2), width: 560 + wob(3), height: 140 + wob(4), border: `4px dashed ${C.red}`, borderRadius: 10 }} />
        <div style={{ position: "absolute", right: 40, top: 60, fontFamily: EN, fontWeight: 900, fontSize: 110, color: C.red, opacity: 0.5 + 0.5 * Math.abs(Math.sin(s * 0.2)) }}>?</div>
      </div>
      <Tag x={540} y={600} zh={LABELS.slow.zh} en={LABELS.slow.en} color={C.red} border="rgba(255,74,61,0.5)" size={30} />
      {/* row 2: digits, boxed one by one */}
      <div style={{ position: "absolute", left: 120, top: 690, width: 840, height: 250, borderRadius: 28, background: "#0d1526", border: "3px solid rgba(255,255,255,0.12)" }}>
        {[..."39000"].map((d, i) => {
          const at = plus(B.digits, 0.25 * i); // one digit per 16th
          const k = pop(s - at, 3);
          return (
            <div key={i} style={{ position: "absolute", left: 95 + i * 135, top: 45, width: 110, height: 160 }}>
              <div style={{ position: "absolute", inset: 0, border: `5px solid ${C.mint}`, borderRadius: 12, opacity: k, transform: `scale(${1.25 - 0.25 * whip(s - at, 0, 5)})` }} />
              <div style={{ position: "absolute", left: 0, right: 0, top: 6, textAlign: "center", fontFamily: EN, fontWeight: 800, fontSize: 120, color: C.paper }}>{d}</div>
            </div>
          );
        })}
      </div>
      <Tag x={540} y={990} zh={LABELS.fast.zh} en={LABELS.fast.en} color={C.mint} border="rgba(63,224,181,0.5)" size={30} opacity={pop(s - T.digits)} />
      {/* sorting runs smoother: letters zip past */}
      {s >= T.smooth - 0.75
        ? [0, 1, 2, 3, 4].map((i) => (
            <Envelope key={i} x={-200 + ((zip + i * 300) % 1500)} y={1180} w={220} code={["39000", "25503", "69000", "43000", "50000"][i]} hi={1} opacity={pop(s - T.smooth)} />
          ))
        : null}
    </div>
  );
};

// ------------------------------------------------------------------ first two digits ≠ state line
export const NotEqual: React.FC = () => {
  const s = useCurrentFrame();
  const { T, B, plus } = useTL();
  const a = appear(s, T.neq, 1.4, 10);
  const [left, right] = LABELS.neq.zh.split("≠");
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", opacity: a.o }}>
      <div style={{ fontFamily: ZH, fontWeight: 900, fontSize: 104, color: C.ink, transform: `scale(${a.k})` }}>
        {left.trim()} <span style={{ color: C.red, display: "inline-block", transform: `scale(${1.6 - 0.6 * whip(s - T.neq, 0.4, 9)})` }}>≠</span> {right.trim()}
      </div>
      <div style={{ fontFamily: EN, fontWeight: 600, fontSize: 40, color: C.sub, marginTop: 20 }}>{LABELS.neq.en}</div>
      {RECAP.map((r, i) => {
        const at = plus(B.neq, 0.5 * (1 + i)); // one card per half beat after the slam
        const k = appear(s, at, 1.2, 8);
        return (
          <div key={r.code} style={{ position: "absolute", left: 90 + (i % 2) * 460, top: 300 + Math.floor(i / 2) * 230, width: 440, opacity: pop(s - at), transform: `scale(${k.k})` }}>
            <div style={{ fontFamily: EN, fontWeight: 900, fontSize: 84, color: C.red, lineHeight: 1 }}>{r.code}</div>
            <div style={{ fontFamily: ZH, fontWeight: 800, fontSize: 32, color: C.ink, marginTop: 6 }}>
              {r.town} · {r.state}
            </div>
            <div style={{ fontFamily: EN, fontSize: 22, color: C.sub }}>{r.en}</div>
          </div>
        );
      })}
    </div>
  );
};
const RECAP = [
  { code: "39000", town: LABELS.cameron.zh, state: "彭亨", en: "Cameron Highlands, Pahang" },
  { code: "49000", town: LABELS.fraser.zh, state: "彭亨", en: "Fraser's Hill, Pahang" },
  { code: "69000", town: LABELS.genting.zh, state: "彭亨", en: "Genting Highlands, Pahang" },
  { code: "34950", town: "Bandar Baru", state: "吉打", en: "Bandar Baru, Kedah" },
];

// ------------------------------------------------------------------ what are yours?
export const Bait: React.FC = () => {
  const s = useCurrentFrame();
  const { T, B, beatNow } = useTL();
  const a = appear(s, T.bait, 1, 10);
  const codes = ["01", "25", "39", "50", "88", "98"];
  const beat = beatNow(s);
  // the read-out runs through some first-two-digits on the 8ths of the music
  const k = Math.max(0, Math.floor((beat - B.bait) * 2)) % codes.length;
  // "卡件" on its beat: the red frame and lamp, then they blink on 8ths for a bar
  const jamT = beat - B.jamQ;
  const lamp = s >= T.jamQ - 0.75 ? (jamT < 4 ? (Math.floor(Math.max(0, jamT) * 2) % 2 === 0 ? 1 : 0.35) : Math.exp(-(jamT - 4) * 2)) : 0;
  const cursor = Math.floor(beat * 2) % 2 === 0;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: a.o }}>
        <rect x={190} y={240} width={700} height={170} rx={22} fill="#060b16" stroke={lamp > 0.3 ? C.red : "rgba(255,255,255,0.1)"} strokeWidth={lamp > 0.3 ? 8 : 3} />
        <Led x={540} y={325} text={s >= T.jamQ - 0.75 ? "-----" : `${codes[k]}000`} h={112} lit={(i) => (i < 2 ? 1 : 0.3)} color={() => (lamp > 0.3 ? C.red : C.amber)} />
        <circle cx={930} cy={260} r={20} fill={lamp > 0.3 ? C.red : "#3a1a1a"} />
      </svg>
      <Envelope x={540} y={760} w={620} code="00000" blank cursor={cursor} scale={a.k} opacity={a.o} />
      <Tag x={540} y={1050} zh={LABELS.yours.zh} en={LABELS.yours.en} size={40} scale={appear(s, T.bait, 1, 8).k} opacity={a.o} />
      <Tag x={540} y={1190} zh={LABELS.comments.zh} en={LABELS.comments.en} size={36} color={C.mint} border="rgba(63,224,181,0.6)" scale={appear(s, T.comments, 1.3, 9).k} opacity={pop(s - T.comments)} />
      {s >= T.jamQ - 0.75 ? <Tag x={540} y={236} zh={LABELS.jam.zh} en={LABELS.jam.en} color={C.red} border={C.red} bg="rgba(40,8,8,0.92)" size={44} scale={appear(s, T.jamQ, 1.6, 8).k} opacity={Math.min(1, lamp + 0.2)} /> : null}
    </>
  );
};

// ------------------------------------------------------------------ outro: the code behind it
export const Outro: React.FC = () => {
  const s = useCurrentFrame();
  const { T, B, plus, beatNow } = useTL();
  const a = appear(s, T.outro, 0.8, 10);
  const hit = s >= T.final - 0.75 ? Math.exp(-Math.max(0, s - T.final) / 8) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: a.o }}>
      <div style={{ position: "absolute", left: 90, top: 330, width: 900, borderRadius: 28, background: "#070c18", border: `3px solid ${hit > 0.2 ? C.amber : "rgba(255,255,255,0.14)"}`, padding: "34px 40px", transform: `scale(${a.k * (1 + 0.03 * hit)})` }}>
        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          {[C.red, C.amber, C.mint].map((c) => (
            <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c, opacity: 0.8 }} />
          ))}
        </div>
        {/* a blinking cursor (on the 8ths of the music) until the first line is typed */}
        {s < T.code - 0.75 ? (
          <div style={{ position: "absolute", left: 40, top: 84, width: 16, height: 36, background: C.mint, opacity: Math.floor((beatNow(s) - B.outro) * 2) % 2 === 0 ? 0.9 : 0.15 }} />
        ) : null}
        {LABELS.code.map((line, i) => {
          const at = plus(B.code, 0.5 * i); // one line per half beat
          return (
            <div key={i} style={{ fontFamily: MONO, fontSize: 31, lineHeight: 1.7, color: line.startsWith("//") ? C.mint : C.ink, opacity: pop(s - at), whiteSpace: "pre" }}>
              {line}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, textAlign: "center", opacity: pop(s - T.follow) }}>
        <div style={{ fontFamily: ZH, fontSize: 54, fontWeight: 900, color: C.ink }}>{LABELS.series.zh}</div>
        <div style={{ fontFamily: EN, fontSize: 26, fontWeight: 600, color: C.sub, letterSpacing: 3 }}>{LABELS.series.en}</div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 1240, textAlign: "center", opacity: 0.75 * pop(s - T.outro) }}>
        {LABELS.credits.map((c) => (
          <div key={c} style={{ fontFamily: ZH, fontSize: 23, color: C.sub, lineHeight: 1.6 }}>
            {c}
          </div>
        ))}
      </div>
    </div>
  );
};

export const sceneFade = (s: number, from: number, to: number) => clamp(Math.min(pop(s - from), 1 - inv(to - 4, to, s)));
