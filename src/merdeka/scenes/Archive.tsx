import React from "react";
import { OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeIn, inv, lerp, pop, whip } from "../../postcode/anim.ts";
import { ARCHIVE } from "../archive.ts";
import { at, fOf, FPS } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Land, Serif } from "../parts";
import { C, WIN, WIN_H } from "../style.ts";
import { ARCHIVE_PICTURE, B, BUILD, type PicturePiece, SHOUT_FRAME } from "../timeline.ts";
import { HEAD } from "./Drawn";

// The real film in a window across the frame (its 4:3 picture 1080 wide), with a HUD in the
// space around it: date and place, the clause of the proclamation he is reading, his last
// line, and a counter for the seven "Merdeka!", which stamps on the frame each shout starts
// (the shouts are not moved: they land where 1957 put them).
// Beats 152–171 are pictures cut to the music (no archive sound yet): the side shot at the
// lectern in the silent bar, pushing slowly in on his head (the name tag's ring stays on it),
// the stadium punched in on the second drop, him again, the stands. From SYNC_FRAME the film
// runs with its own sound.
// The build (beats 212–252): the window pushes in, its glow grows with every shout, it flickers
// with the snare roll, and from beat 252 everything around it goes black.

const shoutIndex = (s: number) => SHOUT_FRAME.reduce((k, f, i) => (s >= f - 0.75 ? i : k), -1);

// frame of the latest snare hit of the roll at or before s (fractional frames), or null
const ROLL_HITS = BUILD.roll.flatMap((r) => Array.from({ length: Math.round((r.to - r.from) / r.step) }, (_, i) => r.from + i * r.step));
const lastRollHit = (s: number) => {
  let best: number | null = null;
  for (const h of ROLL_HITS) if (fOf(h) <= s + 0.5) best = h;
  return best;
};

// The side shot at the lectern (beats 152–156 and 162–166): a slow push centred on his head.
export const lecternPush = (s: number) => (s >= at(B.match) - 0.75 && s < at(B.stadium) ? 1 + 0.035 * inv(at(B.match), at(B.stadium), s) : s >= at(B.side2) && s < at(B.stands) ? 1.035 + 0.035 * inv(at(B.side2), at(B.stands), s) : 1);
const onLectern = (s: number) => (s >= at(B.match) - 0.75 && s < at(B.stadium)) || (s >= at(B.side2) && s < at(B.stands));
const HEAD_ORIGIN = `${(HEAD.x / 1080) * 100}% ${((HEAD.y - WIN.y) / WIN_H) * 100}%`;

const Piece: React.FC<{ p: PicturePiece }> = ({ p }) => (
  <OffthreadVideo
    src={staticFile(ARCHIVE.file)}
    trimBefore={Math.round(p.src * FPS)}
    muted
    style={{ position: "absolute", left: -ARCHIVE.picture.x * WIN.k, top: 0, width: 1920 * WIN.k, height: 1080 * WIN.k }}
  />
);

export const ArchiveWindow: React.FC = () => {
  const s = useCurrentFrame();
  const k = shoutIndex(s);
  const tShout = k >= 0 ? s - SHOUT_FRAME[k] : 99;
  // each shout: the picture punches in (harder each time) and flashes
  const punch = k >= 0 ? 1 + (0.03 + 0.01 * k) * (1 - whip(tShout, 0, 8)) : 1;
  // the lectern shot: a slow push on his head (it starts at exactly ×1, the drawing's frame);
  // the stadium on the second drop: punched in, settling
  const push = lecternPush(s);
  const drop2 = s >= at(B.stadium) - 0.75 && s < at(B.side2) ? 1 + 0.07 * (1 - whip(s - at(B.stadium), 0.2, 9)) : 1;
  // the build: a slow push from the first cheer to the silence
  const build = 1 + 0.07 * easeIn(inv(at(B.cheer), at(B.mute), s));
  const flash = k >= 0 ? (0.22 + 0.03 * k) * Math.exp(-Math.max(0, tShout) / 2.5) * (tShout >= -0.75 ? 1 : 0) : 0;
  const glow = k >= 0 ? (0.55 + 0.075 * k) * Math.exp(-Math.max(0, tShout) / (6 + k)) + 0.06 * k : 0;
  const h = lastRollHit(s);
  const roll = h !== null && s < at(B.mute) ? (0.35 + 0.65 * inv(B.build, B.mute, h)) * Math.exp(-Math.max(0, s - fOf(h)) / 1.6) : 0;
  const lit = Math.min(1, glow + 0.5 * roll);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: WIN.y,
        width: 1080,
        height: WIN_H,
        overflow: "hidden",
        boxShadow: `0 0 ${40 + 80 * lit}px rgba(255,200,110,${0.12 + 0.5 * lit})`,
      }}
    >
      <div style={{ position: "absolute", inset: 0, transform: `scale(${punch * push * drop2 * build})`, transformOrigin: onLectern(s) ? HEAD_ORIGIN : "50% 45%" }}>
        {ARCHIVE_PICTURE.map((p) => (
          <Sequence key={p.id} from={p.from} durationInFrames={p.to - p.from} layout="none">
            <Piece p={p} />
          </Sequence>
        ))}
      </div>
      {/* the edges of the old film darkened (top and bottom), as in the reference */}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(5,8,17,0.55) 0%, rgba(5,8,17,0) 18%, rgba(5,8,17,0) 80%, rgba(5,8,17,0.6) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash }} />
      <div style={{ position: "absolute", inset: 0, border: `2px solid rgba(244,241,234,${0.25 + 0.6 * lit})` }} />
    </div>
  );
};

const Trio: React.FC<{ en: React.ReactNode; zh: string; ms: React.ReactNode; enSize?: number }> = ({ en, zh, ms, enSize = 44 }) => (
  <>
    <Serif size={enSize} weight={800} style={{ whiteSpace: "normal", lineHeight: 1.22 }}>
      {en}
    </Serif>
    <Serif size={32} weight={700} color={C.sub} style={{ marginTop: 14, whiteSpace: "normal" }}>
      {zh}
    </Serif>
    <Serif size={26} weight={600} color={C.faint} style={{ marginTop: 10, whiteSpace: "normal", lineHeight: 1.35 }}>
      {ms}
    </Serif>
  </>
);
const gold = (t: string) => <span style={{ color: C.goldHi, textShadow: "0 0 16px rgba(255,200,110,0.55)" }}>{t}</span>;

export const ArchiveHud: React.FC = () => {
  const s = useCurrentFrame();
  const k = shoutIndex(s);
  const tShout = k >= 0 ? s - SHOUT_FRAME[k] : 99;
  const silent = easeIn(inv(at(B.mute) - 2, at(B.mute) + 3, s));
  const hud = pop(s - at(B.stadium), 6) * (1 - silent);
  const last = k === 6;
  const below = WIN.y + WIN_H;
  const q = TEXT.proclamation;
  return (
    <>
      {/* date and place, top left */}
      <div style={{ position: "absolute", left: 44, top: 214, display: "flex", alignItems: "center", gap: 18, opacity: hud }}>
        <div style={{ background: C.gold, padding: "6px 14px", borderRadius: 3 }}>
          <Serif size={30} color={C.ink} weight={900} style={{ textShadow: "none" }}>
            {TEXT.hudDate}
          </Serif>
        </div>
        <div style={{ width: 2, height: 40, background: C.cream, opacity: 0.6 }} />
        <Serif size={22} weight={600} spacing={4} color={C.sub}>
          {TEXT.hudPlace}
        </Serif>
      </div>
      <div style={{ position: "absolute", right: 30, top: below + 12, opacity: 0.55 * hud }}>
        <Serif size={16} weight={600} spacing={3} color={C.faint}>
          {TEXT.hudArchive}
        </Serif>
      </div>
      {/* what he is about to read: the heading comes with the stands (beat 166), the clause with his voice (176) */}
      <Land s={s} from={at(B.stands)} to={at(B.quoteOut)} x={540} y={below + 50}>
        <div style={{ width: 960 }}>
          <Serif size={22} weight={700} spacing={5} gold>
            {q.label.en}
          </Serif>
          <Serif size={20} weight={600} spacing={2} color={C.faint} style={{ marginTop: 6 }}>
            {q.label.zh} · {q.label.ms}
          </Serif>
        </div>
      </Land>
      <Land s={s} from={at(B.quote)} to={at(B.quoteOut)} x={540} y={below + 50 + 74}>
        <div style={{ width: 960 }}>
          <Trio
            enSize={42}
            en={
              <>
                {q.en[0]}
                <br />
                {q.en[1]}
                {gold(q.en[2])}
                {q.en[3]}
              </>
            }
            zh={q.zh}
            ms={
              <>
                {q.ms[0]}
                {gold(q.ms[1])}
                {q.ms[2]}
              </>
            }
          />
        </div>
      </Land>
      {/* his last line */}
      <Land s={s} from={at(B.lastLine)} to={SHOUT_FRAME[0] - 7} x={540} y={below + 70}>
        <div style={{ width: 960 }}>
          <Trio en={TEXT.lastLine.en} zh={TEXT.lastLine.zh} ms={TEXT.lastLine.ms} />
        </div>
      </Land>
      {/* the counter: MERDEKA, k / 7, seven marks */}
      {k >= 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: below + 34, textAlign: "center" }}>
          <div style={{ display: "inline-block", transform: `scale(${1.28 - 0.28 * whip(tShout, 0.35, 9)})`, opacity: clamp(0.55 + 0.45 * whip(tShout, 0, 4)) }}>
            <Serif size={last ? 120 : 108} gold weight={900} spacing={10}>
              {TEXT.word}!
            </Serif>
          </div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 14, marginTop: 4 }}>
            <div style={{ transform: `scaleY(${lerp(0.25, 1, whip(tShout, 0.3, 6))})`, transformOrigin: "50% 70%" }}>
              <Serif size={last ? 190 : 150 + 5 * k} gold weight={900}>
                {k + 1}
              </Serif>
            </div>
            <Serif size={56} weight={700} color={C.sub}>
              {TEXT.count}
            </Serif>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 26, marginTop: 10 }}>
            {SHOUT_FRAME.map((f, i) => {
              const on = s >= f - 0.75;
              const kk = on ? pop(s - f, 4) : 0;
              return <div key={i} style={{ width: 18, height: 18, borderRadius: 9, border: `2px solid ${C.gold}`, background: on ? C.gold : "transparent", transform: `scale(${1 + 0.6 * (1 - kk) * (on ? 1 : 0)})`, opacity: 0.5 + 0.5 * kk }} />;
            })}
          </div>
          {k < 3 ? (
            <div style={{ marginTop: 18, opacity: pop(s - SHOUT_FRAME[0], 6) * (1 - inv(SHOUT_FRAME[3] - 6, SHOUT_FRAME[3], s)), display: "flex", justifyContent: "center", alignItems: "baseline", gap: 16 }}>
              <Serif size={30} weight={600} color={C.sub}>
                Merdeka {TEXT.meaning.en}
              </Serif>
              <Serif size={28} weight={700} gold>
                {TEXT.meaning.zh}
              </Serif>
            </div>
          ) : null}
        </div>
      ) : null}
      {/* the silence before the drop: everything around the window goes black */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: WIN.y, background: "#000", opacity: Math.max(0.82 * silent, last ? 0.35 * pop(tShout, 6) : 0) }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 40% at 50% 46%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.7) 100%)", opacity: clamp(0.15 * Math.max(0, k) / 6 + 0.6 * silent) }} />
    </>
  );
};

// the build's darkening around the window, for the self-check and the vignette
export const buildDark = (s: number) => clamp(inv(at(B.cheer), at(B.mute), s) * 0.5 + easeIn(inv(at(B.mute) - 2, at(B.mute) + 3, s)) * 0.5);
