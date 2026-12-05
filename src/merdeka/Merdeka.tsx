import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { clamp, inv, pop, whip } from "../postcode/anim.ts";
import { at, beatNow, isBar } from "./beat.ts";
import { TEXT } from "./content.ts";
import { Grain, Land, Serif, Vignette } from "./parts";
import { ArchiveHud, ArchiveWindow, buildDark } from "./scenes/Archive";
import { Celebration } from "./scenes/Celebration";
import { Countdown, DayZero } from "./scenes/Countdown";
import { Drawn, HEAD_ON_SCREEN } from "./scenes/Drawn";
import { Hook } from "./scenes/Hook";
import { C } from "./style.ts";
import { B } from "./timeline.ts";

// 七声 Merdeka，第二版（2026-12-05 晚）：问句钩子（他真声的 "Mer-de-KA!" 落在第二次 Drop 上）
// → 558 天倒数 → 画出来的他踩着拍子走上台 → 对位剪辑进 1957 年的真实影像 → 七声原样，越来越满的
// 蓄力 → 第 100 拍全部抽掉 → 第七声的回应上最后的大 Drop → 1957 年国旗的金色新月和 11 角星。
// 字幕英文为主，华文、马来文为辅。时间都在 timeline.ts；画面里的字在 content.ts。

// short white flashes: the answer, the road, the first step, the arrival, the match cut, the drop
const FLASHES: [number, number][] = [
  [B.answer, 0.7],
  [B.road, 0.18],
  [B.walk, 0.45],
  [B.arrive, 0.22],
  [B.match, 0.55],
  [B.drop, 0.9],
];

const Flash: React.FC = () => {
  const s = useCurrentFrame();
  let a = 0;
  for (const [b, k] of FLASHES) {
    const t = s - at(b);
    if (t >= -0.75 && t < 12) a = Math.max(a, k * Math.exp(-Math.max(0, t) / 3));
  }
  return a > 0.01 ? <AbsoluteFill style={{ background: "#fff6e3", opacity: a }} /> : null;
};

// A warm glow from the edges on every beat where the music plays in full (downbeats brighter).
const BeatGlow: React.FC = () => {
  const s = useCurrentFrame();
  const b = Math.floor(beatNow(s));
  const full = (b >= B.answer && b < B.frame) || (b >= B.drop && b < B.end - 2);
  if (!full) return null;
  const g = (isBar(b) ? 1 : 0.6) * Math.exp(-Math.max(0, s - at(b)) / 5);
  return g > 0.01 ? (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.3 * g, background: "radial-gradient(ellipse 80% 62% at 50% 46%, rgba(255,200,110,0) 50%, rgba(255,190,90,0.9) 100%)" }} />
  ) : null;
};

// Words over the walk (screen space, not moved by the drawing's camera).
const WalkText: React.FC = () => {
  const s = useCurrentFrame();
  if (s < at(B.walk) || s >= at(B.arrive) + 6) return null;
  // a dark plate behind the date, so the light tower behind it does not cut through the words
  const plate = pop(s - at(B.date), 6) * (1 - inv(at(B.arrive) - 1, at(B.arrive) + 5, s));
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, opacity: plate, background: "radial-gradient(ellipse 62% 56% at 50% 50%, rgba(5,8,17,0.75), rgba(5,8,17,0) 100%)" }} />
      <Land s={s} from={at(B.date)} to={at(B.arrive) - 1} x={540} y={200}>
        <Serif size={76} gold weight={900}>
          {TEXT.theDate.en}
        </Serif>
        <Serif size={34} weight={700} style={{ marginTop: 12 }}>
          {TEXT.venue.en}
        </Serif>
        <Serif size={28} weight={600} color={C.sub} style={{ marginTop: 10 }}>
          {TEXT.theDate.zh} · {TEXT.venue.zh}
        </Serif>
        <Serif size={24} weight={600} color={C.faint} style={{ marginTop: 8 }}>
          {TEXT.theDate.ms}
        </Serif>
      </Land>
      <Land s={s} from={at(B.crowd)} to={at(B.arrive) - 1} x={540} y={1470}>
        <Serif size={60} weight={800}>
          {TEXT.crowd.en}
        </Serif>
        <Serif size={60} gold weight={900} style={{ marginTop: 4 }}>
          {TEXT.crowd2}
        </Serif>
        <Serif size={34} weight={700} color={C.sub} style={{ marginTop: 16 }}>
          {TEXT.crowd.zh}
        </Serif>
        <Serif size={26} weight={600} color={C.faint} style={{ marginTop: 10 }}>
          {TEXT.crowd.ms}
        </Serif>
      </Land>
    </>
  );
};

// His name: a thin line from the top of his songkok to a label above the frame. It comes on
// over the drawing and stays over the real side shot (same place), gone by the cut to the front.
const NameTag: React.FC = () => {
  const s = useCurrentFrame();
  // gone by the cut to the front shot (its line points at his head in the side shot only)
  if (s < at(B.name) - 0.75 || s >= at(B.front)) return null;
  const k = pop(s - at(B.name), 6) * (1 - clamp((s - (at(B.front) - 6)) / 6));
  const [hx, hy] = HEAD_ON_SCREEN;
  const grow = whip(s - at(B.name), 0, 10);
  const top = 455;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
        <line x1={hx} y1={hy - 14} x2={hx} y2={hy - 14 - (hy - 14 - top) * grow} stroke={C.gold} strokeWidth={2.5} />
        <line x1={hx} y1={top} x2={hx - 26 * grow} y2={top - 26 * grow} stroke={C.gold} strokeWidth={2.5} />
        <circle cx={hx} cy={hy - 14} r={6} fill={C.gold} />
      </svg>
      <div style={{ position: "absolute", right: 1080 - hx + 34, top: top - 150, opacity: k, textAlign: "right" }}>
        <Serif size={50} gold weight={900}>
          {TEXT.name.en}
        </Serif>
        <Serif size={30} weight={800} style={{ marginTop: 8 }}>
          {TEXT.role.en}
        </Serif>
        <Serif size={24} weight={600} color={C.sub} style={{ marginTop: 6 }}>
          {TEXT.name.zh} · {TEXT.role.zh} · {TEXT.role.ms}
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
      {s < at(B.road) ? <Hook /> : null}
      {s >= at(B.road) - 4 && s < at(B.walk) ? <Countdown /> : null}
      {s >= at(B.walk) && s < at(B.match) ? <Drawn /> : null}
      {inArchive ? <ArchiveWindow /> : null}
      {s >= at(B.drop) ? <Celebration /> : null}
      <BeatGlow />
      <Vignette strength={inArchive ? 0.6 + 0.3 * buildDark(s) : 0.85} />
      <WalkText />
      <DayZero />
      <NameTag />
      {inArchive ? <ArchiveHud /> : null}
      <Flash />
      <Grain frame={s} amount={inArchive ? 0.07 : 0.11} />
      <Html5Audio src={staticFile("audio/merdeka.wav")} />
    </AbsoluteFill>
  );
};
