import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { easeIn, easeInOut, inv, pop } from "../postcode/anim.ts";
import { at, beatNow, isBar } from "./beat.ts";
import { CapLines, LangContext } from "./captions";
import { type Lang, TEXT } from "./content.ts";
import { Grain, Land, Vignette } from "./parts";
import { ArchiveHud, ArchiveWindow, buildDark, lecternPush } from "./scenes/Archive";
import { Celebration } from "./scenes/Celebration";
import { Drawn, HEAD } from "./scenes/Drawn";
import { DayZero, Life } from "./scenes/Life";
import { C } from "./style.ts";
import { B } from "./timeline.ts";

// 七声 Merdeka，第五版（2026-12-11）。JIN 看完第四版：0 天之后全部不变；开头改成童年（吉打，
// 小时候的他望着窗外），不能出现 Merdeka、讲台、人群或独立；1903 到 1956 年的每个事件里他本人是
// 画面中心，用第三视角看他亲身做事，字卡只作辅助；字幕语言做成参数（这次中文大字加英文小字，
// 马来文以后做），每张字卡最多两行（一行中文、一行英文）。
// 开头和他的一生（scenes/Life.tsx，一场一个事件，镜头在小节线上切；童年在 life/childhood.tsx）
// → 马六甲的天数 558 翻到 0 → 第 0 天，空讲台等着 → 他走上台，双手搭上讲台（名牌圈住他的头）
// → 鼓点骤停的那一小节对位剪辑进真实影像，他的声音同时进来 → 宣读、七声原样 → 蓄力 → 第七声
// 的回应上最后的大 Drop → 1957 年国旗的新月和 11 角星。时间都在 timeline.ts；画面里的字在
// content.ts；字幕语言是这个 composition 的 `lang` 参数（Root.tsx 默认 "zh"）。

// short white flashes: the first drop (the college gate), day 0, the first step on the stage, the arrival, the cut, the drop
// (sixth version, provisional: to be checked when the new shots are in)
const FLASHES: [number, number][] = [
  [B.gate, 0.3],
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

// A warm glow from the edges on every beat where the music drives the picture (downbeats brighter).
// Sixth version, provisional: the first drop to the searchlights, the election to the donation,
// the signing to day 0 (not under the war), and the ending.
const GLOW: [number, number, number][] = [
  [B.gate, B.war, 0.16],
  [B.alliance, B.donation, 0.16],
  [B.pen, B.day0, 0.18],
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
