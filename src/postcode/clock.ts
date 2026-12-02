// Beat clocks of the two Postcode soundtracks (Music-First, 2026-12-02 third version).
// Every time in the film is a beat of one of these; the narration is placed into beat
// slots (timeline.ts), not the other way round.
//
// Same idea as PenangBridge's makeClock (src/penang/beats.ts): film frame of a fractional
// beat, the inverse, a loudness curve and beat accents for the light effects. Two things
// it adds:
//   · bar edits: when the film is longer than the music it has, a loop of bars repeats
//     (eleven: bars 19–22 of trap_01 from film bar 23; classic: bars 16–23 of the
//     PenangBridge BGM from film bar 31, of which only 68 s are on this PC). Beats keep their
//     measured spacing inside each repeated bar. scripts/postcode/prep-bgm.py explains the loops.
//   · beats are counted from the first beat of the source; bars start at `barPhase`
//     (trap_01 has a 3-beat pickup, so its bars start on beats 3, 7, 11 …).
// The film always starts at 0 s of the source (as PenangBridge did: startBar 0, preRoll 0.41).
// No React here: the mix and the self-check (Node) import it.

import { FPS } from "./beat.ts";
import { BGM_DATA, type BgmData } from "./bgm-data.ts";

export type Version = "eleven" | "classic";
export const VERSIONS: readonly Version[] = ["eleven", "classic"];

export type Edit = { filmFrom: number; srcFrom: number; srcTo: number };
export type Clock = {
  readonly version: Version;
  readonly data: BgmData;
  readonly bpm: number;
  /** Seconds per beat (nominal). */
  readonly period: number;
  /** Frames per beat (nominal). */
  readonly fpb: number;
  readonly barPhase: number;
  readonly dropBeat: number;
  /** Film seconds of a (fractional) beat. */
  readonly t: (beat: number) => number;
  /** Film frame (fractional) of a (fractional) beat. */
  readonly f: (beat: number) => number;
  /** Fractional beat at a film frame. */
  readonly beatAt: (frame: number) => number;
  readonly isBar: (beat: number) => boolean;
  /** Next beat on the bar grid at or after `beat`. */
  readonly nextBar: (beat: number) => number;
  /** Accent 0..1 of an integer beat (what the music does there). */
  readonly accent: (beat: number) => number;
  /** Loudness 0..1 of the music at a film frame. */
  readonly energy: (frame: number) => number;
  /** Where in the source the music is at a film time (s). */
  readonly srcTime: (filmSeconds: number) => number;
  /** The source pieces that make the film's music up to `untilSeconds`. */
  readonly edits: (untilSeconds: number) => Edit[];
};

const mod = (a: number, n: number) => ((a % n) + n) % n;
const MAX_BARS = 160;

export const makeClock = (version: Version): Clock => {
  const d = BGM_DATA[version];
  const P = 60 / d.bpm;
  const B = d.beats;
  const srcBeat = (i: number) => (i < 0 ? B[0] + i * P : i < B.length ? B[i] : B[B.length - 1] + (i - B.length + 1) * P);
  const srcBarOf = (j: number) => (j < d.identityBars ? j : d.loopFrom + mod(j - d.loopAnchor, d.loopLen));
  const barStart = (k: number) => srcBeat(d.barPhase + 4 * k);
  const barDur = (k: number) => barStart(k + 1) - barStart(k);
  if (barStart(d.identityBars) > d.usableS + 1e-6) throw new Error(`${version}: identity bars run past the usable music`);
  if (barStart(d.loopFrom + d.loopLen) > d.usableS + 1e-6) throw new Error(`${version}: the loop runs past the usable music`);
  // film start time of every film bar
  const filmBar: number[] = [];
  for (let j = 0; j < MAX_BARS; j++) filmBar.push(j <= d.identityBars ? barStart(j) : filmBar[j - 1] + barDur(srcBarOf(j - 1)));

  const tInt = (n: number): number => {
    const rel = n - d.barPhase;
    if (rel < 0) return srcBeat(n);
    const j = Math.floor(rel / 4);
    if (j < d.identityBars) return srcBeat(n);
    if (j >= MAX_BARS - 1) throw new Error(`${version}: beat ${n} is past the end of the clock`);
    const k = srcBarOf(j);
    return filmBar[j] + srcBeat(d.barPhase + 4 * k + (rel - 4 * j)) - barStart(k);
  };
  const t = (beat: number) => {
    const n = Math.floor(beat);
    const a = tInt(n);
    return a + (tInt(n + 1) - a) * (beat - n);
  };
  const beatAt = (frame: number) => {
    const s = frame / FPS;
    let n = Math.floor((s - B[0]) / P);
    while (tInt(n) > s) n--;
    while (tInt(n + 1) <= s) n++;
    return n + (s - tInt(n)) / (tInt(n + 1) - tInt(n));
  };
  const srcTime = (s: number) => {
    if (s < filmBar[d.identityBars]) return s;
    let j = d.identityBars;
    while (j + 1 < MAX_BARS && filmBar[j + 1] <= s) j++;
    return barStart(srcBarOf(j)) + (s - filmBar[j]);
  };
  const energy = (frame: number) => {
    const x = srcTime(frame / FPS) * d.energyFps;
    const i = Math.floor(x);
    const v = d.energy;
    if (i < 0) return v[0];
    if (i >= v.length - 1) return v[v.length - 1];
    return v[i] + (v[i + 1] - v[i]) * (x - i);
  };
  const accent = (beat: number) => {
    const n = Math.round(beat);
    const rel = n - d.barPhase;
    const j = Math.floor(rel / 4);
    const idx = rel < 0 || j < d.identityBars ? n : d.barPhase + 4 * srcBarOf(j) + (rel - 4 * j);
    return d.accent[idx] ?? 0;
  };
  const edits = (until: number): Edit[] => {
    const out: Edit[] = [{ filmFrom: 0, srcFrom: 0, srcTo: Math.min(until, filmBar[d.identityBars]) }];
    for (let j = d.identityBars; j < MAX_BARS - 1 && filmBar[j] < until; j++) {
      const k = srcBarOf(j);
      out.push({ filmFrom: filmBar[j], srcFrom: barStart(k), srcTo: barStart(k) + barDur(k) });
    }
    return out;
  };
  return {
    version,
    data: d,
    bpm: d.bpm,
    period: P,
    fpb: P * FPS,
    barPhase: d.barPhase,
    dropBeat: d.dropBeat,
    t,
    f: (beat: number) => t(beat) * FPS,
    beatAt,
    isBar: (beat: number) => Number.isInteger(beat) && mod(beat - d.barPhase, 4) === 0,
    nextBar: (beat: number) => d.barPhase + 4 * Math.ceil((beat - d.barPhase) / 4 - 1e-9),
    accent,
    energy,
    srcTime,
    edits,
  };
};

export const CLOCKS: Record<Version, Clock> = { eleven: makeClock("eleven"), classic: makeClock("classic") };
