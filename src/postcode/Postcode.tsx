import React from "react";
import { AbsoluteFill, Freeze, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { clamp, easeIn, inv, lerp, pop, whip } from "./anim.ts";
import { EN, ZH } from "./fonts";
import { Bait, Hook, NotEqual, Ocr, Outro } from "./scenes/Machine";
import { Except, mapMoves, Route, Y1976 } from "./scenes/MapScenes";
import { Rule } from "./scenes/Rule";
import { C } from "./theme.ts";
import { type SceneId, TIMELINES, type Timeline, type Version } from "./timeline.ts";
import { TLContext, useTL } from "./tl";

// Two films from one set of scenes (2026-12-02 third version, Music-First):
//   PostcodeEleven  → out/postcode-eleven.mp4       (bank BGM trap_01, 90 BPM)
//   PostcodeClassic → out/postcode-classic-bgm.mp4  (PenangBridge's BGM, 112.79 BPM)
// Every cut, hit and step sits on a beat of that version's clock (timeline.ts).

const SCENE_EL: Record<SceneId, React.FC> = {
  hook: Hook,
  y1976: Y1976,
  ocr: Ocr,
  rule: Rule,
  route: Route,
  except: Except,
  neq: NotEqual,
  bait: Bait,
  outro: Outro,
};

// A short white flash on each cut: the drop gets the biggest, the big changes JIN named
// (43000, the route, "前两位 ≠ 州界") a medium one, the other cuts a small one.
const CUT_FLASH: Partial<Record<SceneId, number>> = { y1976: 0.5, rule: 0.32, route: 0.32, neq: 0.32, ocr: 0.14, except: 0.18, bait: 0.18, outro: 0.18 };

// Motion blur (several sub-frames averaged, docs/remotion/动效.md §4) on the big map moves
// and on the first frames after each cut. No sample reaches back across a cut.
const shutterOf = (tl: Timeline) => {
  const cuts = tl.SCENES.map((sc) => sc.from);
  const starts = [...mapMoves(tl), ...cuts.slice(1)];
  return (f: number): number[] => {
    const since = Math.min(...starts.map((h) => (f >= h ? f - h : Infinity)));
    if (since > 8) return [0];
    const n = since <= 3 ? 10 : 6;
    return new Array(n).fill(0).map((_, i) => {
      const o = -0.25 + (0.5 * i) / (n - 1);
      const cut = cuts.find((c) => f >= c && f + o < c);
      return cut === undefined ? o : cut - f;
    });
  };
};
const SHUTTERS = new Map<Version, (f: number) => number[]>();

const Scene: React.FC = () => {
  const s = useCurrentFrame();
  const tl = useTL();
  const sc = tl.SCENES.find((x) => s >= x.from && s < x.to) ?? tl.SCENES[tl.SCENES.length - 1];
  const El = SCENE_EL[sc.id];
  const t = s - sc.from;
  // each cut lands on its beat: the frame before is still, the cut frame moves most (a push
  // from 114 % that settles in a third of a second)
  const punch = sc.id === "hook" ? 1 : whip(t, 0.2, 9);
  // the bar before the drop: the hook pushes in slowly (the music builds)
  const build = sc.id === "hook" ? easeIn(inv(tl.T.build, tl.T.drop, s)) : 0;
  const scale = lerp(1.14, 1, punch) * (1 + 0.07 * build);
  return (
    <AbsoluteFill style={{ transform: `translateY(${(1 - punch) * 40}px) scale(${scale})`, opacity: sc.id === "hook" ? 1 : pop(t, 2) }}>
      <El />
    </AbsoluteFill>
  );
};

const Blurred: React.FC = () => {
  const f = useCurrentFrame();
  const tl = useTL();
  let shutter = SHUTTERS.get(tl.version);
  if (!shutter) {
    shutter = shutterOf(tl);
    SHUTTERS.set(tl.version, shutter);
  }
  const offsets = shutter(f);
  if (offsets.length <= 1) return <Scene />;
  return (
    <AbsoluteFill style={{ isolation: "isolate" }}>
      {offsets.map((o, i) => (
        <AbsoluteFill key={i} style={{ mixBlendMode: "plus-lighter", filter: `opacity(${1 / offsets.length})` }}>
          <Freeze frame={f + o}>
            <Scene />
          </Freeze>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

// Light on the beat: a warm glow from the edges on every beat of the music, as strong as
// the music is there (beat accent × loudness, from the BGM analysis), a bit more on the
// downbeats, gone within a fifth of a second.
const glowAt = (tl: Timeline, s: number) => {
  const b = Math.floor(tl.beatNow(s));
  const since = Math.max(0, s - tl.at(b));
  const amp = tl.clock.accent(b) * (0.35 + 0.65 * tl.clock.energy(tl.clock.f(b))) * (tl.clock.isBar(b) ? 1.35 : 1);
  return clamp(amp * Math.exp(-since / 5));
};
const BeatGlow: React.FC = () => {
  const s = useCurrentFrame();
  const g = glowAt(useTL(), s);
  if (g < 0.01) return null;
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: "screen",
        opacity: 0.34 * g,
        background: "radial-gradient(ellipse 78% 62% at 50% 44%, rgba(255,181,71,0) 52%, rgba(255,181,71,0.85) 100%)",
      }}
    />
  );
};

const Flash: React.FC = () => {
  const s = useCurrentFrame();
  const { SCENES } = useTL();
  let a = 0;
  for (const sc of SCENES) {
    const k = CUT_FLASH[sc.id];
    if (!k || s < sc.from || s - sc.from > 12) continue;
    a = Math.max(a, k * Math.exp(-(s - sc.from) / 3));
  }
  return a > 0.01 ? <AbsoluteFill style={{ backgroundColor: "#fff6e6", opacity: a }} /> : null;
};

// The bar before the drop darkens at the edges while the hook pushes in.
const Build: React.FC = () => {
  const s = useCurrentFrame();
  const { T } = useTL();
  if (s < T.build || s >= T.drop) return null;
  const k = easeIn(inv(T.build, T.drop, s));
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 55% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.9) 100%)", opacity: 0.5 * k }} />;
};

// Captions: the phrase being spoken (Chinese, digits in amber) and the whole
// sentence in English under it. Kept above the bottom ~360 px that the apps cover.
const Captions: React.FC = () => {
  const s = useCurrentFrame();
  const { PHRASES } = useTL();
  const p = PHRASES.find((x) => s >= x.from - 0.75 && s < x.to);
  if (!p) return null;
  const o = pop(s - p.from, 3);
  const parts = p.zh.split(/(\d+)/);
  const units = [...p.zh].reduce((n, c) => n + (/[0-9a-zA-Z ]/.test(c) ? 0.6 : 1), 0);
  const size = Math.max(40, Math.min(58, 950 / units));
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1340, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: ZH, fontSize: size, fontWeight: 900, color: C.ink, lineHeight: 1.25, textShadow: "0 3px 0 rgba(0,0,0,0.65), 0 0 24px rgba(0,0,0,0.6)" }}>
        {parts.map((x, i) =>
          /^\d+$/.test(x) ? (
            <span key={i} style={{ fontFamily: EN, color: C.amber }}>
              {x}
            </span>
          ) : (
            <span key={i}>{x}</span>
          ),
        )}
      </div>
      <div style={{ fontFamily: EN, fontSize: 30, fontWeight: 600, color: C.sub, marginTop: 12, lineHeight: 1.3, textShadow: "0 2px 0 rgba(0,0,0,0.6)" }}>{p.en}</div>
    </div>
  );
};

const Background: React.FC = () => {
  const s = useCurrentFrame();
  const tl = useTL();
  const { T } = tl;
  const sepia = s >= T.y1976 && s < T.ocr;
  // the dot grid brightens a little on the beats too
  const g = glowAt(tl, s);
  return (
    <AbsoluteFill style={{ background: sepia ? "radial-gradient(ellipse 90% 70% at 50% 40%, #2a2219, #120e0a)" : `radial-gradient(ellipse 90% 70% at 50% 40%, ${C.bg2}, ${C.bg})` }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: 0.5 + 0.35 * g }}>
        <defs>
          <pattern id="dots" width={40} height={40} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${(s * 0.4) % 40})`}>
            <circle cx={20} cy={20} r={1.6} fill="rgba(255,255,255,0.12)" />
          </pattern>
        </defs>
        <rect width={1080} height={1920} fill="url(#dots)" />
      </svg>
    </AbsoluteFill>
  );
};

const Film: React.FC = () => {
  const s = useCurrentFrame();
  const tl = useTL();
  const end = s >= tl.DURATION - 14 ? (s - (tl.DURATION - 14)) / 14 : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Background />
      <Blurred />
      <BeatGlow />
      <Build />
      <Flash />
      <Captions />
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0) 80%, rgba(0,0,0,0.35) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.max(0, Math.min(1, end)) * 0.6 }} />
      <Html5Audio src={staticFile(`audio/postcode-${tl.version}.wav`)} />
    </AbsoluteFill>
  );
};

export const PostcodeFilm: React.FC<{ version: Version }> = ({ version }) => (
  <TLContext.Provider value={TIMELINES[version]}>
    <Film />
  </TLContext.Provider>
);
