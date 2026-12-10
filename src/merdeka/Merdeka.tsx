import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { easeIn, easeInOut, inv, pop } from "../postcode/anim.ts";
import { at, beatNow, isBar } from "./beat.ts";
import { TEXT } from "./content.ts";
import { Grain, Land, Serif, Vignette } from "./parts";
import { ArchiveHud, ArchiveWindow, buildDark, lecternPush } from "./scenes/Archive";
import { Celebration } from "./scenes/Celebration";
import { Drawn, HEAD } from "./scenes/Drawn";
import { Hook } from "./scenes/Hook";
import { DayZero, Life } from "./scenes/Life";
import { C } from "./style.ts";
import { B } from "./timeline.ts";

// 七声 Merdeka，第四版（2026-12-10）。JIN 看完第三版：前奏的节拍没问题，但前置的重点不该是体育馆，
// 应该是国父的经历和局限；真实画面照第二版：画出来的人走到台前就变成真实，接着准备喊口号。
// 问句钩子（只有字）→ 他一路走过来：1903 年到 1956 年，上方年份、下面一块字幕，画出来的他（剪影）
// 一拍一步，战争和和谈失败时停步低头 → 天数 558 翻到 0，他走出画面 → 第 0 天，空讲台等着 → 他踩着
// 同样的步子走上台，双手搭上讲台（名牌圈住他的头）→ 鼓点骤停的那一小节对位剪辑进真实影像，他的
// 声音同时进来 → 宣读、七声原样 → 蓄力 → 第七声的回应上最后的大 Drop → 1957 年国旗的新月和
// 11 角星。字幕英文为主，华文、马来文为辅。时间都在 timeline.ts；画面里的字在 content.ts。

// short white flashes: the answer, his first step, day 0, the first step on the stage, the arrival, the cut, the drop
const FLASHES: [number, number][] = [
  [B.answer, 0.45],
  [B.road, 0.3],
  [B.day0, 0.7],
  [B.walk, 0.3],
  [B.arrive, 0.2],
  [B.match, 0.45],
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

// A warm glow from the edges on every beat where the music drives the picture (downbeats brighter):
// while he walks through his life (not while he stands in the war and after the failed talks),
// and the ending.
const GLOW: [number, number, number][] = [
  [B.road, B.war, 0.2],
  [B.bar, B.baling, 0.2],
  [B.treaty, B.day0, 0.22],
  [B.drop, B.end - 2, 0.3],
];
const BeatGlow: React.FC = () => {
  const s = useCurrentFrame();
  const b = Math.floor(beatNow(s));
  const span = GLOW.find(([a, z]) => b >= a && b < z);
  if (!span) return null;
  const g = (isBar(b) ? 1 : 0.6) * Math.exp(-Math.max(0, s - at(b)) / 5);
  return g > 0.01 ? (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: span[2] * g, background: "radial-gradient(ellipse 80% 62% at 50% 46%, rgba(255,200,110,0) 50%, rgba(255,190,90,0.9) 100%)" }} />
  ) : null;
};

// Day 0 (beats 110–128): the date and the place at the top, the crowd at the bottom (screen space).
const StadiumText: React.FC = () => {
  const s = useCurrentFrame();
  const crowdTo = at(B.walk + 4);
  if (s < at(B.date) - 0.75 || s > crowdTo + 6) return null;
  // a dark plate behind the date, so the light tower behind it does not cut through the words
  const plate = pop(s - at(B.date), 6) * (1 - inv(at(B.walk) - 2, at(B.walk) + 4, s));
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, opacity: plate, background: "radial-gradient(ellipse 62% 56% at 50% 50%, rgba(5,8,17,0.75), rgba(5,8,17,0) 100%)" }} />
      <Land s={s} from={at(B.date)} to={at(B.walk) - 7} x={540} y={200}>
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
      <Land s={s} from={at(B.crowd)} to={crowdTo} x={540} y={1470}>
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

// His name (beats 142–159, gone before the front shot at 160). JIN: in the second version the line seemed to point at the aide in
// white (it ran down the light pole past the aide's cap to the top of his songkok). Now a ring
// goes round his head (the drawn one, then the real one in the same place: the side shot's push
// is centred on his head), and the line leaves the ring on his side, up to the label on the right.
const LABEL_Y = 452; // the underline under the label
const LABEL_X = 780; // the underline's left end (the line arrives here)
const NameTag: React.FC = () => {
  const s = useCurrentFrame();
  if (s < at(B.name) - 0.75 || s >= at(B.front)) return null;
  const t = s - at(B.name);
  const gone = easeIn(inv(at(B.front - 2), at(B.front - 1), s));
  const ring = easeInOut(inv(-0.75, 9, t));
  const lead = easeInOut(inv(5, 13, t));
  const under = easeInOut(inv(10, 18, t));
  const label = pop(t - 10, 7);
  const zoom = lecternPush(s);
  const rx = HEAD.rx * zoom;
  const ry = HEAD.ry * zoom;
  // where the line leaves the ring (upper right, away from the aide and the light pole)
  const a = -0.8;
  const x0 = HEAD.x + rx * Math.cos(a);
  const y0 = HEAD.y + ry * Math.sin(a);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - gone }}>
      <div style={{ position: "absolute", left: 460, right: 0, top: 230, height: 280, opacity: label, background: "radial-gradient(ellipse 60% 60% at 62% 55%, rgba(5,8,17,0.8), rgba(5,8,17,0) 100%)" }} />
      <svg
        width={1080}
        height={1920}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          filter: "drop-shadow(0 0 6px rgba(0,0,0,0.85))",
        }}
      >
        <ellipse cx={HEAD.x} cy={HEAD.y} rx={rx} ry={ry} fill="none" stroke={C.gold} strokeWidth={3.5} pathLength={1} strokeDasharray={`${ring} 1`} transform={`rotate(-50 ${HEAD.x} ${HEAD.y})`} opacity={ring > 0 ? 1 : 0} />
        {lead > 0 ? <line x1={x0} y1={y0} x2={x0 + (LABEL_X - x0) * lead} y2={y0 + (LABEL_Y - y0) * lead} stroke={C.gold} strokeWidth={3} strokeLinecap="round" /> : null}
        {under > 0 ? <line x1={LABEL_X} y1={LABEL_Y} x2={LABEL_X + (1040 - LABEL_X) * under} y2={LABEL_Y} stroke={C.gold} strokeWidth={3} strokeLinecap="round" /> : null}
      </svg>
      <div
        style={{
          position: "absolute",
          right: 40,
          top: LABEL_Y - 160,
          opacity: label,
          transform: `translateY(${(1 - label) * 14}px)`,
          textAlign: "right",
        }}
      >
        <Serif size={52} gold weight={900}>
          {TEXT.name.en}
        </Serif>
        <Serif size={30} weight={800} style={{ marginTop: 8 }}>
          {TEXT.role.en}
        </Serif>
        <Serif size={24} weight={600} color={C.sub} style={{ marginTop: 6 }}>
          {TEXT.name.zh} · {TEXT.role.zh} · {TEXT.role.ms}
        </Serif>
      </div>
    </div>
  );
};

export const Merdeka: React.FC = () => {
  const s = useCurrentFrame();
  const inArchive = s >= at(B.match) && s < at(B.drop);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 90% 70% at 50% 42%, ${C.bgCenter}, ${C.bgEdge})`,
      }}
    >
      {s < at(B.life) ? <Hook /> : null}
      {s >= at(B.hookOut) && s < at(B.day0) ? <Life /> : null}
      {s >= at(B.day0) && s < at(B.match) ? <Drawn /> : null}
      {inArchive ? <ArchiveWindow /> : null}
      {s >= at(B.drop) ? <Celebration /> : null}
      <BeatGlow />
      <Vignette strength={inArchive ? 0.6 + 0.3 * buildDark(s) : 0.85} />
      <StadiumText />
      <DayZero />
      <NameTag />
      {inArchive ? <ArchiveHud /> : null}
      <Flash />
      <Grain frame={s} amount={inArchive ? 0.07 : 0.11} />
      <Html5Audio src={staticFile("audio/merdeka.wav")} />
    </AbsoluteFill>
  );
};
