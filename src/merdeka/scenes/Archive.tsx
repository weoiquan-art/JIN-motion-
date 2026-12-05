import React from "react";
import { OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { clamp, inv, lerp, pop, whip } from "../../postcode/anim.ts";
import { ARCHIVE } from "../archive.ts";
import { at, FPS } from "../beat.ts";
import { TEXT } from "../content.ts";
import { Land, Serif } from "../parts";
import { C, WIN, WIN_H } from "../style.ts";
import { ARCHIVE_PICTURE, B, type PicturePiece } from "../timeline.ts";

// The real film in a window across the frame (its 4:3 picture 1080 wide), with a HUD in the
// space around it: date and place, his name (carried over from the drawing), the subtitle of
// his last line, and a counter for the seven "Merdeka!", which stamps on each shout's beat.

const shoutIndex = (s: number) => B.shouts.reduce((k, b, i) => (s >= at(b) - 0.75 ? i : k), -1);

const Piece: React.FC<{ p: PicturePiece }> = ({ p }) => (
  <OffthreadVideo
    src={staticFile(ARCHIVE.file)}
    trimBefore={Math.round(p.src * FPS)}
    playbackRate={p.rate}
    muted
    style={{ position: "absolute", left: -ARCHIVE.picture.x * WIN.k, top: 0, width: 1920 * WIN.k, height: 1080 * WIN.k }}
  />
);

export const ArchiveWindow: React.FC = () => {
  const s = useCurrentFrame();
  const k = shoutIndex(s);
  const tShout = k >= 0 ? s - at(B.shouts[k]) : 99;
  // each shout: the picture punches in a little (fastest on the beat) and flashes
  const punch = k >= 0 ? 1 + 0.045 * (1 - whip(tShout, 0, 8)) : 1;
  // the lectern shot: a slow push on his head (it starts at exactly ×1, the drawing's frame)
  const push = s < at(B.faces) ? 1 + 0.05 * inv(at(B.match), at(B.faces), s) : 1;
  const flash = k >= 0 ? 0.28 * Math.exp(-Math.max(0, tShout) / 2.5) * (tShout >= -0.75 ? 1 : 0) : 0;
  const glow = k >= 0 ? Math.exp(-Math.max(0, tShout) / 6) : 0;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: WIN.y,
          width: 1080,
          height: WIN_H,
          overflow: "hidden",
          boxShadow: `0 0 ${40 + 60 * glow}px rgba(255,200,110,${0.12 + 0.45 * glow})`,
        }}
      >
        <div style={{ position: "absolute", inset: 0, transform: `scale(${punch * push})`, transformOrigin: s < at(B.faces) ? "59% 32%" : "50% 45%" }}>
          {ARCHIVE_PICTURE.map((p) => (
            <Sequence key={p.id} from={p.from} durationInFrames={p.to - p.from} layout="none">
              <Piece p={p} />
            </Sequence>
          ))}
        </div>
        {/* the edges of the old film darkened (top and bottom), as in the reference */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(5,8,17,0.55) 0%, rgba(5,8,17,0) 18%, rgba(5,8,17,0) 80%, rgba(5,8,17,0.6) 100%)" }} />
        <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash }} />
        <div style={{ position: "absolute", inset: 0, border: `2px solid rgba(244,241,234,${0.25 + 0.5 * glow})` }} />
      </div>
    </>
  );
};

export const ArchiveHud: React.FC = () => {
  const s = useCurrentFrame();
  const k = shoutIndex(s);
  const tShout = k >= 0 ? s - at(B.shouts[k]) : 99;
  const hud = pop(s - at(B.match), 6);
  const last = k === 6;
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
      <div style={{ position: "absolute", right: 30, top: WIN.y + WIN_H + 12, opacity: 0.55 * hud }}>
        <Serif size={16} weight={600} spacing={3} color={C.faint}>
          {TEXT.hudArchive}
        </Serif>
      </div>
      {/* his last line */}
      <Land s={s} from={at(19)} to={at(27.5)} x={540} y={WIN.y + WIN_H + 56}>
        <Serif size={50} weight={800}>
          {TEXT.subtitle.zh}
        </Serif>
        <Serif size={28} weight={600} color={C.gold} style={{ marginTop: 10 }}>
          {TEXT.subtitle.ms}
        </Serif>
      </Land>
      {/* the counter: MERDEKA, k / 7, seven marks */}
      {k >= 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: WIN.y + WIN_H + 34, textAlign: "center" }}>
          <div style={{ display: "inline-block", transform: `scale(${1.28 - 0.28 * whip(tShout, 0.35, 9)})`, opacity: clamp(0.55 + 0.45 * whip(tShout, 0, 4)) }}>
            <Serif size={last ? 120 : 108} gold weight={900} spacing={10}>
              {TEXT.word}!
            </Serif>
          </div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 14, marginTop: 4 }}>
            <div style={{ transform: `scaleY(${lerp(0.25, 1, whip(tShout, 0.3, 6))})`, transformOrigin: "50% 70%" }}>
              <Serif size={last ? 190 : 150} gold weight={900}>
                {k + 1}
              </Serif>
            </div>
            <Serif size={56} weight={700} color={C.sub}>
              {TEXT.count}
            </Serif>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 26, marginTop: 10 }}>
            {B.shouts.map((b, i) => {
              const lit = s >= at(b) - 0.75;
              const kk = lit ? pop(s - at(b), 4) : 0;
              return <div key={i} style={{ width: 18, height: 18, borderRadius: 9, border: `2px solid ${C.gold}`, background: lit ? C.gold : "transparent", transform: `scale(${1 + 0.6 * (1 - kk) * (lit ? 1 : 0)})`, opacity: 0.5 + 0.5 * kk }} />;
            })}
          </div>
          {s < at(B.shouts[3]) ? (
            <div style={{ marginTop: 18, opacity: pop(s - at(B.shouts[0]), 6) * (1 - inv(at(B.shouts[3]) - 6, at(B.shouts[3]), s)) }}>
              <Serif size={30} weight={600} color={C.sub}>
                {TEXT.meaning.zh}
              </Serif>
            </div>
          ) : null}
        </div>
      ) : null}
      {/* the seventh: everything around the window goes dark, the music has stopped */}
      {last ? <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: WIN.y, background: "#000", opacity: 0.35 * pop(tShout, 6) }} /> : null}
    </>
  );
};
