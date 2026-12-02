import React from "react";
import { AbsoluteFill, Freeze, Html5Audio, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { pop, whip } from "./anim.ts";
import { EN, ZH } from "./fonts";
import { Bait, Hook, NotEqual, Ocr, Outro } from "./scenes/Machine";
import { Except, MAP_MOVES, Route, Y1976 } from "./scenes/MapScenes";
import { Rule } from "./scenes/Rule";
import { C } from "./theme.ts";
import { DURATION, PHRASES, SCENES, type SceneId, T } from "./timeline.ts";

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

// Motion blur on the big map moves (several sub-frames averaged, as in
// docs/remotion/动效.md §4). No sample reaches across a scene cut.
const CUTS = SCENES.map((sc) => sc.from);
const shutter = (f: number): number[] => {
  const since = Math.min(...MAP_MOVES.map((h) => (f >= h ? f - h : Infinity)));
  if (since > 12) return [0];
  const n = since <= 4 ? 12 : 6;
  return new Array(n).fill(0).map((_, i) => {
    const o = -0.25 + (0.5 * i) / (n - 1);
    const cut = CUTS.find((c) => f >= c && f + o < c);
    return cut === undefined ? o : cut - f;
  });
};

const Scene: React.FC = () => {
  const s = useCurrentFrame();
  const sc = SCENES.find((x) => s >= x.from && s < x.to) ?? SCENES[SCENES.length - 1];
  const El = SCENE_EL[sc.id];
  // every scene comes in on its beat with a short rise
  const t = s - sc.from;
  const rise = sc.id === "hook" ? 0 : (1 - whip(t, 0.3, 8)) * 70;
  return (
    <AbsoluteFill style={{ transform: `translateY(${rise}px)`, opacity: sc.id === "hook" ? 1 : pop(t, 3) }}>
      <El />
    </AbsoluteFill>
  );
};

const Blurred: React.FC = () => {
  const f = useCurrentFrame();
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

// Captions: the phrase being spoken (Chinese, digits in amber) and the whole
// sentence in English under it. Kept above the bottom ~360 px that the apps cover.
const Captions: React.FC = () => {
  const s = useCurrentFrame();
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
  const sepia = s >= T.y1976 && s < T.ocr;
  return (
    <AbsoluteFill style={{ background: sepia ? "radial-gradient(ellipse 90% 70% at 50% 40%, #2a2219, #120e0a)" : `radial-gradient(ellipse 90% 70% at 50% 40%, ${C.bg2}, ${C.bg})` }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: 0.5 }}>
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

export const Postcode: React.FC = () => {
  const s = useCurrentFrame();
  const end = s >= DURATION - 14 ? (s - (DURATION - 14)) / 14 : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Background />
      <Blurred />
      <Captions />
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0) 80%, rgba(0,0,0,0.35) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.max(0, Math.min(1, end)) * 0.6 }} />
      <Html5Audio src={staticFile("audio/postcode.wav")} />
    </AbsoluteFill>
  );
};
