import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { easeIn, easeInOut, inv, pop } from "../postcode/anim.ts";
import { at, beatNow, isBar } from "./beat.ts";
import { CapLines, LangContext } from "./captions";
import { type Lang, TEXT } from "./content.ts";
import { Grain, Land, Vignette } from "./parts";
import { ArchiveHud, ArchiveWindow, buildDark } from "./scenes/Archive";
import { Celebration } from "./scenes/Celebration";
import { Drawn } from "./scenes/Drawn";
import { DayZero, Life } from "./scenes/Life";
import { DRAWN_HEAD } from "./scenes/Stage";
import { C } from "./style.ts";
import { B, FRONT_FRAME } from "./timeline.ts";

// 七声 Merdeka，第六版（2026-12-18）。JIN 看完第五版：开头太久才出字、节奏偏慢、画面和字不同步；
// 歌只放一遍；只有他有脸（face.tsx），他的脸最重要；前置讲限制、机缘巧合、一步步走向国父。
// 开头（孩子在窗前转过脸，第一帧就出钩子）→ 第七个儿子 → 英国、剑桥、战争、45 岁考过律师、
// 拉萨上门、三族联盟、百姓捐金饰、伦敦签字、马六甲宣布（scenes/Life.tsx，镜头和字卡都在小节线上
// 一起换，上方是年份）→ 558 天翻到 0 → 第 0 天，空讲台 → 第二次 Drop 他走上台 → 双手搭上讲台
// 的特写 → 侧脸、名牌 → 他的主观视角 → 突然切画出来的大全景，线条越抖越厉害（scenes/Stage.tsx）
// → 歌停的那一小节对位剪辑进 1957 年真实的大全景，他开口 → 档案自己切到正面，名牌再圈住他 →
// 宣读、七声原样 → 蓄力 → 第七声的回应上最后的大 Drop → 1957 年国旗的新月和 11 角星。时间都在
// timeline.ts；画面里的字在 content.ts；字幕语言是这个 composition 的 `lang` 参数（Root.tsx 默认 "zh"）。
// 第七版（2026-12-20）：换成 JIN 给的新歌（beat.ts），画面照第六版，只把拍点排到新歌上：歌的大副歌
// 冲出来是考场（全黑之后闪白），歌的第一个 Drop 是第 0 天，带人声的副歌该进来的那一拍压成静音、切
// 真片，歌自己停的那一小节只剩第七声，最后的大 Drop 是群众第七次回应。

// short white flashes: the song's chorus out of the war's black (the exam), day 0 (the song's first
// drop), his first step on the stage, the hard cut to the drawn wide, the cut to the real film, the
// last drop
const FLASHES: [number, number][] = [
  [B.exam, 0.3],
  [B.day0, 0.7],
  [B.walk, 0.3],
  [B.replica, 0.25],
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
// the first bars of the song's chorus (the exam, his relief), the election, the signing to day 0,
// his walk on the stage, and the ending.
const GLOW: [number, number, number][] = [
  [B.exam, B.razak, 0.16],
  [B.alliance, B.donation, 0.16],
  [B.pen, B.day0, 0.18],
  [B.walk, B.arrive, 0.14],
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

// Day 0: the date and the place at the top, the crowd at the bottom (screen space).
const StadiumText: React.FC = () => {
  const s = useCurrentFrame();
  const crowdTo = at(B.walk + 4);
  if (s < at(B.date) - 0.75 || s > crowdTo + 6) return null;
  // a dark plate behind the date, so the light tower behind it does not cut through the words
  const plate = pop(s - at(B.date), 6) * (1 - inv(at(B.walk) - 2, at(B.walk) + 4, s));
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, opacity: plate, background: "radial-gradient(ellipse 62% 56% at 50% 50%, rgba(5,8,17,0.75), rgba(5,8,17,0) 100%)" }} />
      <Land s={s} from={at(B.date)} to={at(B.walk) - 7} x={540} y={220}>
        <CapLines cap={TEXT.theDate} big={64} small={34} gold />
      </Land>
      <Land s={s} from={at(B.crowd)} to={crowdTo} x={540} y={1470}>
        <CapLines cap={TEXT.crowd} big={66} small={36} />
      </Land>
    </>
  );
};

// His name, twice (sixth version): round his drawn head in the profile shot (beats 150–152), then
// round his real head when the archive cuts to the front shot (FRONT_FRAME, measured on the film:
// NEXT.md) for about seven beats. JIN, second version: the line seemed to point at the aide in
// white; so a ring goes round his head, and the line leaves the ring on his side, up to the label
// on the right (the aide is on the left of the lectern in the front shot).
const LABEL_Y = 452; // the underline under the label
const LABEL_X = 780; // the underline's left end (the line arrives here)
type Head = { x: number; y: number; rx: number; ry: number };
const TAGS: { from: number; to: number; head: Head; fade: boolean }[] = [
  { from: at(B.name), to: at(B.pov), head: DRAWN_HEAD, fade: false },
  { from: FRONT_FRAME, to: at(B.front + 7.5), head: { x: 683, y: 707, rx: 44, ry: 52 }, fade: true },
];
const NameTag: React.FC = () => {
  const s = useCurrentFrame();
  const tag = TAGS.find((g) => s >= g.from - 0.75 && s < g.to);
  if (!tag) return null;
  const t = s - tag.from;
  const gone = tag.fade ? easeIn(inv(tag.to - 8, tag.to - 1, s)) : 0;
  const ring = easeInOut(inv(-0.75, 9, t));
  const lead = easeInOut(inv(5, 13, t));
  const under = easeInOut(inv(10, 18, t));
  const label = pop(t - 10, 7);
  const HEAD = tag.head;
  const rx = HEAD.rx;
  const ry = HEAD.ry;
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
        <CapLines cap={TEXT.name} big={60} small={32} gold width={1000} gap={10} align="right" />
      </div>
    </div>
  );
};

export const Merdeka: React.FC<{ lang: Lang }> = ({ lang }) => (
  <LangContext.Provider value={lang}>
    <Film />
  </LangContext.Provider>
);

const Film: React.FC = () => {
  const s = useCurrentFrame();
  const inArchive = s >= at(B.match) && s < at(B.drop);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 90% 70% at 50% 42%, ${C.bgCenter}, ${C.bgEdge})`,
      }}
    >
      {s < at(B.day0) ? <Life /> : null}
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
