import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, easeOut, inv, lerp, mix, pop, whip } from "../anim.ts";
import { FRAMES_PER_BEAT, STEP } from "../beat.ts";
import { LABELS, PLACES, STATE_NAMES } from "../content.ts";
import { EN, ZH } from "../fonts";

import { MapCam, MapView, Pin, placeXY, STATE_BY_ID, toScreen } from "../MapView";
import { appear, Led, Stamp, Tag } from "../parts";
import { POSTCODES } from "../postcodes.ts";
import { C, routeColor } from "../theme.ts";
import { ROUTE, T } from "../timeline.ts";

// Camera framings (world px, see geo.ts) and moves between them.
const PEN: MapCam = { x: 12, y: 10, z: 0.72 };
const ALL: MapCam = { x: 1790, y: -30, z: 0.205 };
const HIGH: MapCam = { x: 40, y: 20, z: 1.7 };
const BORDER: MapCam = { x: -330, y: -240, z: 2.4 };
type Move = { f: number; to: MapCam; dur: number };
const camAt = (s: number, start: MapCam, moves: Move[]): MapCam => {
  let cur = { x: start.x, y: start.y, z: Math.log(start.z) };
  for (const m of moves) {
    const p = whip(s - m.f, 0, m.dur);
    cur = { x: lerp(cur.x, m.to.x, p), y: lerp(cur.y, m.to.y, p), z: lerp(cur.z, Math.log(m.to.z), p) };
  }
  return { x: cur.x, y: cur.y, z: Math.exp(cur.z) };
};
export const MAP_MOVES = [T.sea, T.except, T.kedah];

const anchor = (id: string) => STATE_BY_ID[id].anchor as [number, number];


// ------------------------------------------------------------------ 1976: only KL had postcodes
export const Y1976: React.FC = () => {
  const s = useCurrentFrame();
  const cam = { ...PEN, z: PEN.z * (1 + 0.04 * easeInOut(inv(T.y1976, T.ocr, s))) };
  const year = s < T.y1976 + 10 ? String(2026 - 10 * Math.min(5, Math.floor(Math.max(0, s - T.y1976) / 2))) : "1976";
  const kl = placeXY(PLACES.kualaLumpur);
  const klS = toScreen(cam, kl);
  // the French officer's letter is thrown in at the west edge on "法国邮政" (fastest on
  // that frame, so it reads as a hit) and lands on KL
  const fly = whip(s - T.france, 0, 22);
  // starts under the director-general's card (y 420), so the arc never crosses it
  const flyP: [number, number] = [lerp(70, klS[0], fly), lerp(640, klS[1], fly) - Math.sin(Math.PI * fly) * 180];
  const wave = (id: string) => {
    const i = ROUTE.findIndex((r) => r.geo === id);
    return pop(s - (T.nation + Math.max(0, i) * 1), 6);
  };
  return (
    <>
      <MapView
        cam={cam}
        sepia={1}
        style={(id) => ({
          fill: mix(C.sepia, C.amber, (id === "MY-14" ? pop(s - T.kl) : 0) * 0.9 + wave(id) * 0.55),
          stroke: "rgba(255,230,190,0.22)",
        })}
      >
        {/* pin pulses restart on every beat of the BGM (frames ≡ 0 mod 20) */}
        <Pin p={kl} z={cam.z} color={C.amber} k={pop(s - T.kl)} pulse={(s % FRAMES_PER_BEAT) / FRAMES_PER_BEAT} />
      </MapView>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <Led x={540} y={205} text={year} h={96} color={() => "#ffcf87"} />
      </svg>
      <Tag x={250} y={klS[1] + 110} zh={LABELS.onlyKL.zh} en={LABELS.onlyKL.en} color={C.amber} border="rgba(255,181,71,0.5)" size={30} scale={appear(s, T.kl, 1.2, 8).k} opacity={pop(s - T.kl)} />
      <Tag x={290} y={420} zh={LABELS.dgName} en={LABELS.dg.zh + " · " + LABELS.dg.en} size={34} scale={appear(s, T.dg, 1, 8).k} opacity={pop(s - T.dg)} />
      {s >= T.france - 0.75 && fly < 1 ? (
        <div style={{ position: "absolute", left: flyP[0] - 50, top: flyP[1] - 32, width: 100, height: 64, borderRadius: 6, background: C.paper, transform: `rotate(${-12 + 12 * fly}deg) scale(${0.6 + 0.4 * pop(s - T.france)})`, boxShadow: "0 8px 20px rgba(0,0,0,0.4)", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, border: "8px solid transparent", borderImage: `repeating-linear-gradient(45deg, ${C.red} 0 10px, ${C.paper} 10px 20px, ${C.sky} 20px 30px, ${C.paper} 30px 40px) 8` }} />
        </div>
      ) : null}
      <Tag x={780} y={330} zh={LABELS.france.zh} en={LABELS.france.en} size={30} color={C.sky} border="rgba(95,184,255,0.5)" scale={appear(s, T.officer, 1, 8).k} opacity={pop(s - T.officer)} />
      <Tag x={760} y={1240} zh={LABELS.wholeCountry.zh} en={LABELS.wholeCountry.en} size={30} color={C.amber} border="rgba(255,181,71,0.5)" scale={appear(s, T.nation, 1, 8).k} opacity={pop(s - T.nation)} />
    </>
  );
};

// ------------------------------------------------------------------ the route 01 → 98
const routePoint = (i: number): [number, number] => {
  const r = ROUTE[i];
  const a = anchor(r.geo);
  // the second visit to Selangor (63–64, 68) is drawn a little east of the first
  const again = ROUTE.slice(0, i).some((q) => q.geo === r.geo);
  return again ? [a[0] + 55, a[1] + 40] : a;
};
const NODES = ROUTE.map((_, i) => routePoint(i));

export const Route: React.FC = () => {
  const s = useCurrentFrame();
  // a push-in after the cut that settles on "最北" (so Perlis lighting up is the only
  // change on that frame), then the sea crossing
  const push = easeOut(inv(T.route, T.north, s));
  const cam = camAt(s, { ...PEN, z: PEN.z * lerp(0.88, 1, push) }, [{ f: T.sea, to: ALL, dur: 24 }]);
  // "最北": Perlis outlined in amber until its run lights up as 01
  const north = s < T.r01 - 0.75 ? pop(s - T.north) : 0;
  const waiting = s < T.r01 - 0.75 ? (Math.floor((s - T.route) / 10) % 2 === 0 ? 1 : 0.3) : 1;
  const litAt = (id: string) => {
    const i = ROUTE.findIndex((r) => r.geo === id);
    return i < 0 ? Infinity : ROUTE[i].f;
  };
  const cur = ROUTE.reduce((acc, r, i) => (s >= r.f - 0.75 ? i : acc), -1);
  // route line: segment i is drawn during the 4 frames after node i lights
  let d = "";
  NODES.forEach((p, i) => {
    if (s < ROUTE[i].f - 0.75) return;
    const k = i === 0 ? 1 : clamp((s - ROUTE[i].f + 0.75) / 4);
    const q = i === 0 ? p : NODES[i - 1];
    d += i === 0 ? `M ${p[0]} ${p[1]}` : ` L ${lerp(q[0], p[0], k)} ${lerp(q[1], p[1], k)}`;
  });
  const kangar = placeXY(PLACES.kangar);
  const miri = placeXY(PLACES.miri);
  const ks = toScreen(cam, kangar);
  const ms = toScreen(cam, miri);
  const seg = cur >= 0 ? ROUTE[cur] : null;
  return (
    <>
      <MapView
        cam={cam}
        style={(id) => {
          if (id === "MY-09" && north > 0) return { fill: mix(C.land, C.amber, 0.4 * north), stroke: C.amber, glow: 0.8 * north };
          const f = litAt(id);
          const i = ROUTE.findIndex((r) => r.geo === id);
          const k = pop(s - f, 4);
          return { fill: mix(C.land, routeColor(i, ROUTE.length), 0.85 * k), stroke: k > 0 ? "rgba(255,255,255,0.35)" : C.border };
        }}
      >
        <path d={d} fill="none" stroke="#ffffff" strokeWidth={4 / cam.z} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} strokeDasharray={`${10 / cam.z} ${8 / cam.z}`} />
        {NODES.map((p, i) => (s >= ROUTE[i].f - 0.75 ? <circle key={i} cx={p[0]} cy={p[1]} r={(i === cur ? 11 : 6) / cam.z} fill={i === cur ? C.ink : routeColor(i, ROUTE.length)} /> : null))}
        <Pin p={kangar} z={cam.z} color={C.ink} k={pop(s - T.r01)} />
        <Pin p={miri} z={cam.z} color={C.ink} k={pop(s - T.r98)} />
      </MapView>
      {/* read-out: the run being lit */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <rect x={250} y={150} width={580} height={150} rx={22} fill="#060b16" stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
        {/* the run's first prefix, except where the voice names its last one ("柔佛的 86", "砂拉越的 98") */}
        <Led
          x={430}
          y={225}
          text={seg ? (seg.f === T.r86 || seg.f === T.r98 ? seg.prefixes[seg.prefixes.length - 1] : seg.prefixes[0]) : "--"}
          h={100}
          lit={() => waiting}
          color={() => (cur >= 0 ? routeColor(cur, ROUTE.length) : C.amber)}
        />
      </svg>
      {seg ? (
        <div style={{ position: "absolute", left: 540, top: 180, width: 280, lineHeight: 1.15 }}>
          <div style={{ fontFamily: ZH, fontSize: 40, fontWeight: 900, color: C.ink }}>{STATE_NAMES[seg.geo].zh}</div>
          <div style={{ fontFamily: EN, fontSize: 22, fontWeight: 600, color: C.sub }}>
            {STATE_NAMES[seg.geo].en} · {seg.label}
          </div>
        </div>
      ) : null}
      <Tag x={ks[0] + 30} y={ks[1] - 10} align="left" zh={LABELS.north.zh} en={LABELS.north.en} size={26} color={C.amber} border="rgba(255,181,71,0.6)" opacity={north} />
      <Tag x={ks[0] + 30} y={ks[1] - 10} align="left" zh={`${POSTCODES.first[0].postcode} 加央`} en={POSTCODES.first[0].city} size={26} opacity={pop(s - T.r01) * (1 - inv(T.sea, T.sea + 6, s))} />
      <Tag x={ms[0]} y={ms[1] - 70} zh={`${POSTCODES.last[0].postcode} 美里`} en={POSTCODES.last[0].city} size={26} opacity={pop(s - T.r98)} scale={appear(s, T.r98, 1.2, 8).k} />
      <Tag x={540} y={1240} zh={LABELS.sea.zh} en={LABELS.sea.en} size={28} opacity={pop(s - T.sea) * (1 - inv(T.r98 - 4, T.r98, s))} />
    </>
  );
};

// ------------------------------------------------------------------ exceptions: highlands and one Kedah town
export const Except: React.FC = () => {
  const s = useCurrentFrame();
  const cam = camAt(s, ALL, [
    { f: T.except, to: HIGH, dur: 24 },
    { f: T.kedah, to: BORDER, dur: 24 },
  ]);
  const inHigh = s < T.kedah;
  const pins = [
    { p: placeXY(PLACES.cameron), code: "39", l: LABELS.cameron, at: T.except + STEP * 2 },
    { p: placeXY(PLACES.genting), code: "69", l: LABELS.genting, at: T.except + STEP * 4 },
    { p: placeXY(PLACES.fraser), code: "49", l: LABELS.fraser, at: T.fraser },
  ];
  const bb = placeXY(PLACES.bandarBaru);
  const runRows = POSTCODES.perak34.filter((r) => ["34000", "34200", "34300", "34900"].includes(r.postcode));
  const guest = POSTCODES.guests[0];
  const perakPulse = s >= T.perak34 - 0.75 ? 0.5 + 0.5 * Math.cos((s - T.perak34) * 0.4) : 0;
  return (
    <>
      <MapView
        cam={cam}
        style={(id) => {
          if (inHigh) return { fill: id === "MY-06" ? mix(C.land, routeColor(5, ROUTE.length), 0.7) : C.land, opacity: id === "MY-06" ? 1 : 0.55 };
          if (id === "MY-02") return { fill: mix(C.land, C.red, 0.35) };
          if (id === "MY-08") return { fill: mix(C.land, routeColor(6, ROUTE.length), 0.45 + 0.35 * perakPulse) };
          return { fill: C.land, opacity: 0.5 };
        }}
        neighbours={0.6}
      >
        {inHigh ? pins.map((q) => <Pin key={q.code} p={q.p} z={cam.z} color={C.red} k={pop(s - q.at)} pulse={(s % (2 * FRAMES_PER_BEAT)) / (2 * FRAMES_PER_BEAT)} />) : null}
        {!inHigh ? <Pin p={bb} z={cam.z} color={C.red} k={pop(s - T.n34950)} pulse={(s % (2 * FRAMES_PER_BEAT)) / (2 * FRAMES_PER_BEAT)} /> : null}
      </MapView>
      {inHigh ? (
        <>
          {pins.map((q) => {
            const sp = toScreen(cam, q.p);
            return (
              <div key={q.code} style={{ position: "absolute", left: sp[0] + 26, top: sp[1] - 46, opacity: pop(s - q.at), transform: `scale(${appear(s, q.at, 1.3, 8).k})`, transformOrigin: "0% 50%", whiteSpace: "nowrap" }}>
                <span style={{ fontFamily: EN, fontSize: 64, fontWeight: 900, color: C.red }}>{q.code}</span>
                <span style={{ fontFamily: ZH, fontSize: 30, fontWeight: 800, color: C.ink, marginLeft: 10 }}>{q.l.zh}</span>
                <div style={{ fontFamily: EN, fontSize: 20, color: C.sub, marginTop: -6 }}>{q.l.en}</div>
              </div>
            );
          })}
          <Tag x={toScreen(cam, anchor("MY-06"))[0] + 60} y={toScreen(cam, anchor("MY-06"))[1] + 40} zh={`${STATE_NAMES["MY-06"].zh} ${POSTCODES.pahangMainPrefixes[0]}–${POSTCODES.pahangMainPrefixes[POSTCODES.pahangMainPrefixes.length - 1]}`} en={STATE_NAMES["MY-06"].en} size={34} color={C.mint} border="rgba(63,224,181,0.5)" opacity={pop(s - T.except)} />
          <Tag x={300} y={1180} zh={LABELS.outside.zh} en={LABELS.outside.en} size={32} color={C.red} border="rgba(255,74,61,0.6)" scale={appear(s, T.fraser, 1.2, 8).k} opacity={pop(s - T.fraser)} />
        </>
      ) : (
        <>
          <Tag x={toScreen(cam, anchor("MY-02"))[0]} y={toScreen(cam, anchor("MY-02"))[1] + 40} zh={STATE_NAMES["MY-02"].zh} en={STATE_NAMES["MY-02"].en} size={30} opacity={pop(s - T.kedah - 6)} />
          <Tag x={Math.min(900, toScreen(cam, anchor("MY-08"))[0])} y={toScreen(cam, anchor("MY-08"))[1]} zh={s >= T.perak34 ? LABELS.perakRun.zh : STATE_NAMES["MY-08"].zh} en={s >= T.perak34 ? LABELS.perakRun.en : STATE_NAMES["MY-08"].en} size={30} color={s >= T.perak34 ? C.amber : C.ink} opacity={pop(s - T.kedah - 6)} />
          {/* the run of Perak 34xxx codes with one Kedah town at its end */}
          <div style={{ position: "absolute", left: 70, top: 930, width: 560 }}>
            {[...runRows, guest].map((r, i) => {
              const at = i < runRows.length ? T.kedah + STEP * (2 + i) : T.n34950;
              const isGuest = i === runRows.length;
              return (
                <div key={r.postcode} style={{ display: "flex", alignItems: "baseline", gap: 18, height: 62, opacity: pop(s - at), transform: `translateX(${(1 - whip(s - at, 0, 6)) * -40}px)` }}>
                  <span style={{ fontFamily: EN, fontSize: 46, fontWeight: 900, color: isGuest ? C.red : C.amber }}>{r.postcode}</span>
                  <span style={{ fontFamily: EN, fontSize: 28, fontWeight: 700, color: isGuest ? C.ink : C.sub }}>{r.city}</span>
                  <span style={{ fontFamily: ZH, fontSize: 24, fontWeight: 700, color: isGuest ? C.red : C.faint }}>{isGuest ? STATE_NAMES["MY-02"].zh : STATE_NAMES["MY-08"].zh}</span>
                </div>
              );
            })}
          </div>
          {s >= T.n34950 - 0.75 ? <Stamp at={T.n34950} s={s} zh={LABELS.kedahTown.zh} en={LABELS.kedahTown.en} x={760} y={1250} size={34} rot={-6} /> : null}
        </>
      )}
    </>
  );
};


