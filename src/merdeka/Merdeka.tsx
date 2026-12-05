import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { clamp, pop, whip } from "../postcode/anim.ts";
import { at, beatNow, isBar } from "./beat.ts";
import { TEXT } from "./content.ts";
import { Grain, Land, Serif, Vignette } from "./parts";
import { ArchiveHud, ArchiveWindow } from "./scenes/Archive";
import { Celebration } from "./scenes/Celebration";
import { Drawn, HEAD_ON_SCREEN } from "./scenes/Drawn";
import { C } from "./style.ts";
import { B } from "./timeline.ts";

// 七声 Merdeka（2026-12-05）：画出来的手 → 对位剪辑进 1957 年的真实影像 → 七声 Merdeka
// 每声落在拍上 → 第七声时歌静音，人群回应时最后的大 Drop → 金色体育场。
// 时间都在 timeline.ts；画面里的字在 content.ts。

// short white flashes: the lights coming on, the two whips, the match cut, the drop
const FLASHES: [number, number][] = [
  [B.lightsOn, 0.3],
  [B.whip1, 0.14],
  [B.whip2, 0.14],
  [B.match, 0.55],
  [B.drop, 0.9],
];

const Flash: React.FC = () => {
  const s = useCurrentFrame();
  let a = 0;
  for (const [b, k] of FLASHES) {
    const t = s - at(b);
    if (t >= 0 && t < 12) a = Math.max(a, k * Math.exp(-t / 3));
  }
  return a > 0.01 ? <AbsoluteFill style={{ background: "#fff6e3", opacity: a }} /> : null;
};

// A warm glow from the edges on every beat where the music plays in full (downbeats brighter).
const BeatGlow: React.FC = () => {
  const s = useCurrentFrame();
  const b = Math.floor(beatNow(s));
  const full = (b >= B.lightsOn && b < B.whip2) || (b >= B.drop && b < B.end - 2);
  const soft = b >= B.whip2 && b < B.match;
  if (!full && !soft) return null;
  const g = (isBar(b) ? 1 : 0.6) * (soft ? 0.35 : 1) * Math.exp(-Math.max(0, s - at(b)) / 5);
  return g > 0.01 ? (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.3 * g, background: "radial-gradient(ellipse 80% 62% at 50% 46%, rgba(255,200,110,0) 50%, rgba(255,190,90,0.9) 100%)" }} />
  ) : null;
};

// Words over the drawing (screen space, not moved by the drawing's camera).
const DrawnText: React.FC = () => {
  const s = useCurrentFrame();
  if (s >= at(B.match) + 6) return null;
  return (
    <>
      <Land s={s} from={at(B.date)} to={at(B.whip1) - 1} x={540} y={240}>
        <Serif size={104} gold weight={900}>
          {TEXT.date.zh}
        </Serif>
        <Serif size={30} weight={600} spacing={12} color={C.sub} style={{ marginTop: 14 }}>
          {TEXT.date.en}
        </Serif>
      </Land>
      <Land s={s} from={at(B.venue)} to={at(B.whip1) - 1} x={540} y={1500}>
        <Serif size={52} weight={800}>
          {TEXT.venue.zh}
        </Serif>
        <Serif size={28} weight={600} color={C.gold} style={{ marginTop: 10 }}>
          {TEXT.venue.en}
        </Serif>
      </Land>
      <Land s={s} from={at(B.crowd)} to={at(B.whip2) - 1} x={540} y={230} scaleFrom={1.3}>
        <Serif size={130} gold weight={900}>
          {TEXT.crowd.zh}
        </Serif>
        <Serif size={28} weight={600} spacing={6} color={C.sub} style={{ marginTop: 8 }}>
          {TEXT.crowd.en}
        </Serif>
      </Land>
      <Land s={s} from={at(B.waiting)} to={at(B.whip2) - 1} x={540} y={1500}>
        <Serif size={74} weight={800}>
          {TEXT.waiting.zh}
        </Serif>
        <Serif size={28} weight={600} color={C.gold} style={{ marginTop: 10 }}>
          {TEXT.waiting.en}
        </Serif>
      </Land>
    </>
  );
};

// His name: a thin line from the top of his songkok to a label above the frame. It comes on
// over the drawing and stays over the real shot (same place), until beat 24.
const NameTag: React.FC = () => {
  const s = useCurrentFrame();
  if (s < at(B.name) - 0.75 || s > at(B.faces) + 6) return null;
  const k = pop(s - at(B.name), 6) * (1 - clamp((s - at(B.faces)) / 6));
  const [hx, hy] = HEAD_ON_SCREEN;
  const grow = whip(s - at(B.name), 0, 10);
  const top = 455;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
        <line x1={hx} y1={hy - 14} x2={hx} y2={hy - 14 - (hy - 14 - top) * grow} stroke={C.gold} strokeWidth={2.5} />
        <line x1={hx} y1={top} x2={hx + 26 * grow} y2={top - 26 * grow} stroke={C.gold} strokeWidth={2.5} />
        <circle cx={hx} cy={hy - 14} r={6} fill={C.gold} />
      </svg>
      <div style={{ position: "absolute", left: hx + 34, top: top - 112, opacity: k }}>
        <Serif size={44} weight={800}>
          {TEXT.name.zh}
        </Serif>
        <Serif size={28} weight={700} gold style={{ marginTop: 6 }}>
          {TEXT.name.en}
        </Serif>
      </div>
    </>
  );
};

export const Merdeka: React.FC = () => {
  const s = useCurrentFrame();
  const inArchive = s >= at(B.match) && s < at(B.drop);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 70% at 50% 42%, ${C.bgCenter}, ${C.bgEdge})` }}>
      {s < at(B.match) ? <Drawn /> : null}
      {inArchive ? <ArchiveWindow /> : null}
      {s >= at(B.drop) ? <Celebration /> : null}
      <BeatGlow />
      <Vignette strength={inArchive ? 0.6 : 0.85} />
      <DrawnText />
      <NameTag />
      {inArchive ? <ArchiveHud /> : null}
      <Flash />
      <Grain frame={s} amount={inArchive ? 0.07 : 0.11} />
      <Html5Audio src={staticFile("audio/merdeka.wav")} />
    </AbsoluteFill>
  );
};
