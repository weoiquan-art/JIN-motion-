// Mixes the Postcode soundtracks (third version, Music-First, 2026-12-02):
//   npm run audio:postcode                → both versions
//   npm run audio:postcode -- eleven      → public/audio/postcode-eleven.wav
//   npm run audio:postcode -- classic     → public/audio/postcode-classic.wav
//
//   · BGM from film frame 0. eleven: the bank's bgm_doc_trap_01 (public/postcode/bank/bgm/);
//     classic: PenangBridge's BGM, taken from out/penang-bridge.mp4's track × 1/0.7 (the mp3 is
//     not on this PC). Past the end of what we have, bars loop as src/postcode/clock.ts says
//     (whole bars, 6 ms equal-power crossfade at each join).
//   · voice: the narration blocks (public/postcode/vo/) where the timeline put them, the
//     bank's outro on its downbeat.
//   · BGM under the voice (JIN, 2026-12-02): 18–20 dB under the narration, measured in the
//     voice band 800 Hz–3 kHz (RMS; JIN's "26–32 dB, too deep" is what the second version had
//     there in L02–L06), with that band of the BGM cut a further 3.5 dB while someone speaks
//     (a dynamic EQ: the 808 and the hats stay); in the pauses between blocks, on the drop
//     and under the outro's code card the BGM comes up 7 dB within 0.25 s.
//   · sound effects on the exact beat times (TX), each placed so its attack — measured with
//     scripts/postcode/onset.ts — lands there.
// Then a gain to −14 LUFS and ffmpeg's loudnorm (linear, true peak −2 dBTP; a limiter first
// if the peaks need it).
// Writes public/postcode/stems/<version>/{bgm,bgm-dry,sfx,voice}.wav (with the same gain),
// hits.json (every sound-effect hit) and duck.json (the BGM gain per block) for the self-check.
// Needs ffmpeg on PATH and the bank in public/postcode/bank/ (see the case notes).

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { FPS, SAMPLE_RATE as SR, sampleAt } from "../src/postcode/beat.ts";
import { OUTRO } from "../src/postcode/content.ts";
import { TIMELINES, type Version, VERSIONS } from "../src/postcode/timeline.ts";
import { mainAttack } from "./postcode/onset.ts";

type Bus = [Float32Array, Float32Array];
const decoded = new Map<string, Bus>();
const load = (file: string): Bus => {
  const hit = decoded.get(file);
  if (hit) return hit;
  const buf = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-map", "0:a:0", "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 });
  const all = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const out: Bus = [new Float32Array(all.length / 2), new Float32Array(all.length / 2)];
  for (let i = 0; i < out[0].length; i++) {
    out[0][i] = all[2 * i];
    out[1][i] = all[2 * i + 1];
  }
  decoded.set(file, out);
  return out;
};

// ------------------------------------------------------------------ filters
// One-pole filters for the manifest's hp / lp hints on the sound effects.
const filt = (x: number, st: { y: number; x: number }, fc: number, kind: "hp" | "lp") => {
  const a = Math.exp((-2 * Math.PI * fc) / SR);
  if (kind === "lp") {
    st.y = (1 - a) * x + a * st.y;
    return st.y;
  }
  const y = a * (st.y + x - st.x);
  st.x = x;
  st.y = y;
  return y;
};
// 4th-order Butterworth low / high pass (two RBJ biquads), run forwards then backwards
// (zero phase), so that x − low(800 Hz) − high(3 kHz) is the 800 Hz–3 kHz band in phase
// with x: cutting it is a clean dip, and with no cut the BGM is untouched.
const biquad = (x: Float32Array, fc: number, q: number, kind: "lp" | "hp") => {
  const w0 = (2 * Math.PI * fc) / SR;
  const c = Math.cos(w0);
  const al = Math.sin(w0) / (2 * q);
  const [b0, b1, b2] = kind === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const [a0, a1, a2] = [1 + al, -2 * c, 1 - al];
  const run = (src: Float32Array, reverse: boolean) => {
    const out = new Float32Array(src.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let k = 0; k < src.length; k++) {
      const i = reverse ? src.length - 1 - k : k;
      const y = (b0 * src[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1;
      x1 = src[i];
      y2 = y1;
      y1 = y;
      out[i] = y;
    }
    return out;
  };
  return run(run(x, false), true);
};
const butter4 = (x: Float32Array, fc: number, kind: "lp" | "hp") => biquad(biquad(x, fc, 0.5412, kind), fc, 1.3066, kind);
// causal 4th-order Butterworth high-pass at 2 kHz (for the sound effects: no pre-echo)
const hp2k = (x: Float32Array) => {
  let y = x;
  for (const q of [0.5412, 1.3066]) {
    const w0 = (2 * Math.PI * 2000) / SR;
    const c = Math.cos(w0);
    const al = Math.sin(w0) / (2 * q);
    const [b0, b1, b2, a0, a1, a2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al];
    const out = new Float32Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const o = (b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = y[i]; y2 = y1; y1 = o;
      out[i] = o;
    }
    y = out;
  }
  return y;
};
export const voiceBand = (x: Float32Array) => {
  const lo = butter4(x, 800, "lp");
  const hi = butter4(x, 3000, "hp");
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] - lo[i] - hi[i];
  return out;
};
const rmsDb = (chs: Float32Array[], i0: number, i1: number) => {
  let s = 0;
  let n = 0;
  for (const ch of chs) for (let i = Math.max(0, i0); i < Math.min(ch.length, i1); i++, n++) s += ch[i] * ch[i];
  return 10 * Math.log10(s / Math.max(1, n) + 1e-14);
};

// ------------------------------------------------------------------ wav output
const writeWav = (path: string, l: Float32Array, r: Float32Array, scale = 1) => {
  const n = l.length;
  const data = Buffer.alloc(n * 8);
  for (let i = 0; i < n; i++) {
    data.writeFloatLE(l[i] * scale, i * 8);
    data.writeFloatLE(r[i] * scale, i * 8 + 4);
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(3, 20); // IEEE float
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 8, 28);
  h.writeUInt16LE(8, 32);
  h.writeUInt16LE(32, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([h, data]));
};

// ------------------------------------------------------------------ sound effects (bank manifest)
// Each effect is trimmed and filtered as the manifest says, then placed so its attack —
// measured with the self-check's detector (scripts/postcode/onset.ts) — lands on the time.
// The manifest's "align" is the loudest point, not the attack; map_line_whoosh_02 / _03
// have no attack at all, so they are only used as swells.
type Meta = { align: number; from: number; to: number; hp: number | null; lp: number | null; file: string | null };
const manifest = JSON.parse(readFileSync("public/postcode/bank/manifest.json", "utf-8")) as { sfx: Record<string, Meta> };
// bright: a 4th-order 2 kHz high-pass (causal, the attack stays where it is), so a pop or a
// tick sits above the voice band and is heard over the narration without covering it
type Cut = { from?: number; to?: number; head?: number; tail?: number; bright?: boolean };
const prepared = new Map<string, { buf: Bus; attack: number | null }>();
const prep = (name: string, cut: Cut = {}) => {
  const key = `${name}|${cut.from}|${cut.to}|${cut.head}|${cut.tail}|${cut.bright}`;
  const hit = prepared.get(key);
  if (hit) return hit;
  const m = manifest.sfx[name];
  if (!m?.file) throw new Error(`no sfx ${name}`);
  const src = load(`public/postcode/bank/sfx/${m.file}`);
  const from = Math.round((cut.from ?? m.from) * SR);
  const to = Math.min(src[0].length, Math.round((cut.to ?? m.to) * SR));
  // the manifest's lp for the Rhodes chords (1–1.2 kHz) is too low (JIN's note); ignore it
  const lp = name.startsWith("warm_rhodes") ? null : m.lp;
  const st = [{ y: 0, x: 0 }, { y: 0, x: 0 }, { y: 0, x: 0 }, { y: 0, x: 0 }];
  let buf: Bus = [new Float32Array(to - from), new Float32Array(to - from)];
  for (let i = from; i < to; i++) {
    let l = src[0][i];
    let r = src[1][i];
    if (m.hp) {
      l = filt(l, st[0], m.hp, "hp");
      r = filt(r, st[1], m.hp, "hp");
    }
    if (lp) {
      l = filt(l, st[2], lp, "lp");
      r = filt(r, st[3], lp, "lp");
    }
    buf[0][i - from] = l;
    buf[1][i - from] = r;
  }
  if (cut.bright) buf = [hp2k(buf[0]), hp2k(buf[1])];
  const fade = (b: Bus) => {
    const n = b[0].length;
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / (0.003 * SR), (n - i) / (0.02 * SR));
      b[0][i] *= env;
      b[1][i] *= env;
    }
  };
  const mid = (b: Bus) => b[0].map((v, i) => (v + b[1][i]) / 2);
  fade(buf);
  let attack = mainAttack(mid(buf), SR);
  if (cut.head !== undefined && attack !== null && attack > cut.head * SR) {
    const cutAt = attack - Math.round(cut.head * SR);
    buf = [buf[0].slice(cutAt), buf[1].slice(cutAt)];
    fade(buf);
    attack = mainAttack(mid(buf), SR);
  }
  if (cut.tail !== undefined && attack !== null) {
    const end = attack + Math.round(cut.tail * SR);
    buf = [buf[0].slice(0, end), buf[1].slice(0, end)];
    fade(buf);
  }
  const out = { buf, attack };
  prepared.set(key, out);
  return out;
};

const mixVersion = (version: Version) => {
  const tl = TIMELINES[version];
  const { clock, TX, B, ROUTE, VOICE, DURATION } = tl;
  const N = sampleAt(DURATION);
  const bus = (): Bus => [new Float32Array(N), new Float32Array(N)];
  const fx = bus();
  const voice = bus();
  const dry = bus();

  const mixIn = (target: Bus, b: Bus, start: number, gain: number, pan: number) => {
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    for (let i = 0; i < b[0].length; i++) {
      const idx = start + i;
      if (idx < 0 || idx >= N) continue;
      target[0][idx] += b[0][i] * gl;
      target[1][idx] += b[1][i] * gr;
    }
  };
  // every hit, for the self-check (each must be heard as an attack at its time)
  // key: a hit the picture leans on (a stamp, a JAM, a cut, a landmark step), which the
  // self-check requires to be heard; the others are texture (ticks under the voice …)
  const HITS: { f: number; name: string; gain: number; key: boolean }[] = [];
  let keyNext = false;
  const hit = (name: string, frame: number, gain: number, pan = 0, cut: Cut = {}) => {
    const key = keyNext;
    keyNext = false;
    if (!Number.isFinite(frame)) return;
    const p = prep(name, cut);
    if (p.attack === null) throw new Error(`${name} has no attack; use swell()`);
    mixIn(fx, p.buf, sampleAt(frame) - p.attack, gain, pan);
    HITS.push({ f: frame, name, gain, key });
  };
  // marks the next hit as a key hit
  const K = () => {
    keyNext = true;
  };
  // a sound without an attack, starting at the time (air under a hit)
  const swell = (name: string, frame: number, gain: number, pan = 0, cut: Cut = {}) => mixIn(fx, prep(name, cut).buf, sampleAt(frame), gain, pan);
  // a swell whose loudest point (manifest "align") is 25 ms before the time, cut off there:
  // air rising into a hit, with a breath of space so the hit's attack stays clean
  const swellInto = (name: string, frame: number, gain: number) => {
    const m = manifest.sfx[name];
    const p = prep(name, { to: m.align });
    mixIn(fx, p.buf, sampleAt(frame) - Math.round(0.025 * SR) - p.buf[0].length, gain, 0);
  };
  const f = (beat: number) => clock.f(beat);

  // tech_glass_pop_01 has no clean attack (it swells to its peak, then bounces), so only
  // _02 and _03, cut from 4 ms before the attack to 75 ms after it (both bounce later, off
  // the grid). The counter loops tick every ~62 ms, unrelated to the tempo: one tick cut out
  // of data_counter_tick_01 (0.440–0.498 s) is placed wherever a read-out changes.
  const POP = ["tech_glass_pop_02", "tech_glass_pop_03"];
  // The BGM sits higher than in the second version: pops and ticks are high-passed at 2 kHz
  // (above the voice band) and played 2.8× / 3.2× the gains written below.
  const pop = (frame: number, i = 0, gain = 0.2, pan = 0) => hit(POP[i % 2], frame, Math.min(0.9, gain * 2.8), pan, { head: 0.004, tail: 0.075, bright: true });
  const tick = (frame: number, gain = 0.12, pan = 0) => hit("data_counter_tick_01", frame, Math.min(0.55, gain * 3.2), pan, { from: 0.44, to: 0.498, bright: true });
  const whoosh = (frame: number, gain = 0.22, pan = 0) => (K(), hit("map_line_whoosh_01", frame, gain, pan, { to: 0.5 }));
  const sub = (name: string, frame: number, gain: number) => (K(), hit(name, frame, gain));

  // ---------------- hook
  whoosh(0, 0.26); // the letter slides onto the belt
  [0, 0.25, 0.5].forEach((k, i) => tick(f(B.scan + k), 0.16, (i - 1) * 0.3)); // the scanner reads 39000
  [0, 0.5, 1].forEach((k, i) => (K(), pop(f(B.quiz + k), i, 0.22, (i - 1) * 0.4)));
  for (let b = Math.ceil(B.quiz + 1.5); b < B.jam; b++) tick(f(b), 0.14, [-0.4, 0, 0.4][(b - Math.ceil(B.quiz + 1.5)) % 3]); // the machine tries each state
  sub("cutaway_sub_hit_01", TX.jam, 0.75); // JAM
  pop(TX.perak, 1, 0.18, -0.3);
  sub("cutaway_sub_hit_02", TX.reveal, 0.42); // the stamp on "彭亨"
  K();
  pop(TX.reveal, 0, 0.2);
  pop(TX.kuantan, 0, 0.2, -0.4);
  pop(TX.genting, 1, 0.2, 0.4);
  if (!Number.isNaN(B.sort)) [0, 1, 2].forEach((k) => (K(), pop(f(B.sort + k), k, 0.24, [-0.4, 0, 0.4][k]))); // letters into the Pahang bin
  swellInto("map_line_whoosh_03", TX.drop, 0.24); // air rising into the drop
  // ---------------- the drop: 1976
  whoosh(TX.drop, 0.3); // the whip into the map (the 808 is the BGM's own)
  const rollStep = (B.year - B.y1976) / 4;
  for (let k = 1; k <= 4; k++) {
    if (k === 4) K();
    tick(f(B.y1976 + rollStep * k), k === 4 ? 0.26 : 0.14); // the year rolls back to 1976
  }
  K();
  pop(TX.kl, 1, 0.2);
  pop(TX.dg, 0, 0.16, -0.4);
  whoosh(TX.france, 0.34, -0.3); // the airmail letter flies in
  pop(TX.officer, 0, 0.16, 0.4);
  [0, 0.25, 0.5, 0.75].forEach((k, i) => tick(f(B.nation + k), 0.13, -0.45 + i * 0.3)); // the states light up
  // ---------------- machines read digits
  whoosh(TX.ocr, 0.2);
  for (let i = 0; i < 5; i++) pop(f(B.digits + 0.25 * i), i, 0.13, (i - 2) * 0.2);
  pop(TX.smooth, 1, 0.12);
  swell("map_line_whoosh_03", TX.smooth, 0.18); // letters zip past
  // ---------------- 43000
  whoosh(TX.rule, 0.24);
  sub("cutaway_sub_hit_03", TX.rule, 0.5);
  pop(TX.area, 0, 0.2, -0.3);
  pop(TX.office, 1, 0.2, 0.3);
  // ---------------- the route: one run per half beat, a pop for the state and a tick for
  // the number on each; louder on 01, 86 and 98
  whoosh(TX.route, 0.24);
  pop(TX.north, 0, 0.16, -0.3);
  ROUTE.forEach((r, i) => {
    const key = r.beat === B.r01 || r.beat === B.r86 || r.beat === B.r98;
    const pan = -0.45 + (0.9 * i) / (ROUTE.length - 1);
    if (key) K();
    pop(r.x, i, key ? 0.31 : 0.15, pan);
    tick(r.x, key ? 0.12 : 0.09, pan);
  });
  whoosh(TX.sea, 0.3); // the camera crosses the sea
  // ---------------- exceptions
  whoosh(TX.except, 0.22);
  pop(f(B.except + 0.5), 0, 0.18, -0.3);
  pop(f(B.except + 1), 1, 0.18, 0);
  K();
  pop(TX.fraser, 0, 0.22, -0.2);
  whoosh(TX.kedah, 0.2);
  for (let i = 0; i < 4; i++) pop(f(B.kedah + 0.5 * (1 + i)), i, 0.12, -0.3);
  sub("cutaway_sub_hit_02", TX.n34950, 0.42); // the stamp on "34950"
  pop(TX.n34950, 1, 0.2); // texture: the sub hit carries the stamp
  pop(TX.perak34, 1, 0.18, 0.3);
  // ---------------- ≠
  whoosh(TX.neq, 0.22);
  sub("cutaway_sub_hit_03", TX.neq, 0.55);
  for (let i = 0; i < 4; i++) pop(f(B.neq + 0.5 * (1 + i)), i, 0.12, i % 2 ? 0.3 : -0.3);
  // ---------------- your postcode
  whoosh(TX.bait, 0.22);
  // the read-out runs through first-two-digits: a tick on each 8th where nobody speaks
  const speaking = (t: number) => VOICE.some((v) => t >= v.start - 0.03 && t <= v.end + 0.03);
  for (let b = B.bait + 0.5; b < B.jamQ - 0.01; b += 0.5) if (!speaking(clock.t(b))) tick(f(b), 0.08);
  K();
  pop(TX.comments, 0, 0.22);
  sub("cutaway_sub_hit_01", TX.jamQ, 0.55); // JAM on "卡件"
  // ---------------- outro
  whoosh(TX.outro, 0.22);
  sub("warm_rhodes_chord_02", TX.outro, 0.3);
  for (let i = 0; i < 4; i++) pop(f(B.code + 0.5 * i), i, 0.1, 0.2);
  K();
  pop(TX.follow, 1, 0.16);
  sub("cutaway_sub_hit_01", TX.final, 0.55);
  sub("warm_rhodes_chord_03", TX.final, 0.34);

  // ---------------- voice
  for (const v of VOICE) {
    const file = v.line === "OUTRO" ? `public/postcode/bank/outros/${OUTRO.id}.mp3` : `public/postcode/vo/vo_${v.line}.mp3`;
    if (!existsSync(file)) throw new Error(`missing ${file}`);
    const src = load(file);
    const a = Math.round((v.fromMs / 1000) * SR);
    const b = Math.min(src[0].length, Math.round((v.toMs / 1000) * SR));
    const piece: Bus = [src[0].slice(a, b), src[1].slice(a, b)];
    // 5 ms fades where a line was cut into blocks
    const fade = Math.round(0.005 * SR);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      if (v.fromMs > 0) {
        piece[0][i] *= k;
        piece[1][i] *= k;
      }
      if (b < src[0].length) {
        piece[0][piece[0].length - 1 - i] *= k;
        piece[1][piece[1].length - 1 - i] *= k;
      }
    }
    mixIn(voice, piece, Math.round(v.start * SR), 1, 0);
  }

  // ---------------- BGM: the source pieces end to end (bar loops past what we have)
  const data = clock.data;
  const src = load(data.file);
  const XF = Math.round(0.006 * SR);
  for (const e of clock.edits(N / SR)) {
    const s0 = Math.round(e.srcFrom * SR);
    const len = Math.round((e.srcTo - e.srcFrom) * SR);
    const d0 = Math.round(e.filmFrom * SR);
    const first = e.filmFrom === 0;
    for (let i = first ? 0 : -XF; i < len + XF; i++) {
      const d = d0 + i;
      const s = s0 + i;
      if (d < 0 || d >= N || s < 0 || s >= src[0].length) continue;
      let w = 1;
      if (!first && i < XF) w = Math.sin((Math.PI / 2) * ((i + XF) / (2 * XF)));
      if (i >= len - XF) w = Math.min(w, Math.cos((Math.PI / 2) * ((i - len + XF) / (2 * XF))));
      dry[0][d] += src[0][s] * w * data.gain;
      dry[1][d] += src[1][s] * w * data.gain;
    }
  }

  // ---------------- voice activity (0..1) with 0.25 s ramps, finished 20 ms before a block
  // starts and starting 50 ms after it ends; the outro is left out (the music comes up under
  // the code card even while the outro speaks)
  const RAMP = 0.25;
  const speech = VOICE.filter((v) => v.line !== "OUTRO");
  const activity = (tSec: number, list = speech) => {
    let a = 0;
    for (const v of list) {
      const s0 = v.start - 0.02;
      const s1 = v.end + 0.05;
      let k = 0;
      if (tSec >= s0 && tSec <= s1) k = 1;
      else if (tSec < s0) k = 1 - (s0 - tSec) / RAMP;
      else k = 1 - (tSec - s1) / RAMP;
      if (k > a) a = k;
    }
    return Math.max(0, Math.min(1, a));
  };
  // the voice-band cut follows every voice, the outro too
  const notch = new Float32Array(N);
  for (let i = 0; i < N; i += 48) {
    const a = activity(i / SR, VOICE);
    for (let j = i; j < Math.min(N, i + 48); j++) notch[j] = a;
  }
  const NOTCH = 1 - 10 ** (-3.5 / 20);
  const music: Bus = [new Float32Array(N), new Float32Array(N)];
  for (let c = 0; c < 2; c++) {
    const band = voiceBand(dry[c]);
    for (let i = 0; i < N; i++) music[c][i] = dry[c][i] - NOTCH * notch[i] * band[i];
  }
  // per block: the BGM gain that puts its voice band 19 dB under the voice's
  const vBand = [voiceBand(voice[0]), voiceBand(voice[1])];
  const mBand = [voiceBand(music[0]), voiceBand(music[1])];
  const TARGET = 19;
  const PUSH = 7;
  const duck = VOICE.map((v) => {
    const i0 = Math.round(v.start * SR);
    const i1 = Math.round(v.end * SR);
    const vDb = rmsDb(vBand, i0, i1);
    const mDb = rmsDb(mBand, i0, i1);
    return { id: v.id, start: v.start, end: v.end, voiceBandDb: vDb, bgmBandDb: mDb, gainDb: Math.max(-30, Math.min(12, vDb - TARGET - mDb)) };
  });
  // the gain under each block holds from the middle of the pause before it to the middle of
  // the pause after it (it changes while the music is up), smoothed over 0.1 s
  const base = new Float32Array(N);
  for (let k = 0; k < duck.length; k++) {
    const from = k === 0 ? 0 : (duck[k - 1].end + duck[k].start) / 2;
    const to = k === duck.length - 1 ? N / SR : (duck[k].end + duck[k + 1].start) / 2;
    for (let i = Math.round(from * SR); i < Math.min(N, Math.round(to * SR)); i++) base[i] = duck[k].gainDb;
  }
  const W = Math.round(0.1 * SR);
  const smooth = new Float32Array(N);
  {
    let acc = 0;
    for (let i = 0; i < N + W; i++) {
      if (i < N) acc += base[i];
      if (i - W >= 0) acc -= base[i - W];
      const j = i - Math.floor(W / 2);
      if (j >= 0 && j < N) smooth[j] = acc / Math.min(W, i + 1);
    }
  }
  // the button ending: the music stops 80 ms after the last hit
  const stopAt = Math.round((TX.final / FPS) * SR);
  const gainDb = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = activity(i / SR);
    const g = smooth[i] + PUSH * (1 - a);
    const end = i < stopAt ? 1 : Math.max(0, 1 - (i - stopAt) / (0.08 * SR));
    gainDb[i] = g;
    const lin = 10 ** (g / 20) * end;
    music[0][i] *= lin;
    music[1][i] *= lin;
  }

  // ---------------- mix, loudness
  const mixL = new Float32Array(N);
  const mixR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    mixL[i] = music[0][i] + fx[0][i] + voice[0][i];
    mixR[i] = music[1][i] + fx[1][i] + voice[1][i];
  }
  const dir = `public/postcode/stems/${version}`;
  mkdirSync(dir, { recursive: true });
  mkdirSync("public/audio", { recursive: true });
  const raw = `${dir}/mix-raw.wav`;
  writeWav(raw, mixL, mixR);
  const measure = (file: string, extra = "") => {
    const err = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", `${extra}loudnorm=I=-14:TP=-2:LRA=20:print_format=json`, "-f", "null", "-"], { encoding: "utf-8" }).stderr;
    return JSON.parse(err.slice(err.lastIndexOf("{"), err.lastIndexOf("}") + 1)) as Record<string, string>;
  };
  const out = `public/audio/postcode-${version}.wav`;
  const m1 = measure(raw);
  let pre = `volume=${(-14 - Number(m1.input_i)).toFixed(3)}dB,`;
  // keep the loudnorm linear: if the peaks would go over −2 dBTP at −14 LUFS, a limiter
  // (−3 dBFS sample peak, 5 ms attack) first
  let limited = false;
  if (Number(m1.input_tp) + (-14 - Number(m1.input_i)) > -2) {
    pre += "alimiter=limit=0.708:attack=5:release=60:level=false:asc=true,";
    limited = true;
  }
  const m2 = measure(raw, pre);
  const ln = spawnSync(
    "ffmpeg",
    [
      "-hide_banner", "-y", "-i", raw,
      "-af", `${pre}loudnorm=I=-14:TP=-2:LRA=20:measured_I=${m2.input_i}:measured_TP=${m2.input_tp}:measured_LRA=${m2.input_lra}:measured_thresh=${m2.input_thresh}:offset=${m2.target_offset}:linear=true:print_format=json,aresample=${SR}`,
      "-ar", String(SR), "-c:a", "pcm_s16le", out,
    ],
    { encoding: "utf-8" },
  ).stderr;
  const m3 = JSON.parse(ln.slice(ln.lastIndexOf("{"), ln.lastIndexOf("}") + 1)) as Record<string, string>;
  if (m3.normalization_type !== "linear") throw new Error(`${version}: loudnorm went ${m3.normalization_type}`);
  // stems for the self-check with the same overall gain (the limiter only touches peaks)
  const totalDb = -14 - Number(m1.input_i) + (-14 - Number(m2.input_i));
  const g = 10 ** (totalDb / 20);
  writeWav(`${dir}/bgm.wav`, music[0], music[1], g);
  writeWav(`${dir}/bgm-dry.wav`, dry[0], dry[1], g);
  writeWav(`${dir}/sfx.wav`, fx[0], fx[1], g);
  writeWav(`${dir}/voice.wav`, voice[0], voice[1], g);
  writeFileSync(`${dir}/hits.json`, JSON.stringify(HITS.sort((a, b) => a.f - b.f)));
  writeFileSync(`${dir}/duck.json`, JSON.stringify({ target: TARGET, push: PUSH, notchDb: -3.5, blocks: duck.map((d) => ({ ...d, voiceBandDb: +d.voiceBandDb.toFixed(2), bgmBandDb: +d.bgmBandDb.toFixed(2), gainDb: +d.gainDb.toFixed(2) })) }, null, 1));
  rmSync(raw);
  if (existsSync(`${dir}/mix.wav`)) rmSync(`${dir}/mix.wav`);
  console.log(
    `${out}  ${(N / SR).toFixed(2)} s  ${VOICE.length} voice blocks  input ${Number(m1.input_i).toFixed(1)} LUFS → −14 (${totalDb >= 0 ? "+" : ""}${totalDb.toFixed(1)} dB${limited ? ", limiter" : ""})  output ${m3.output_i} LUFS, ${m3.output_tp} dBTP`,
  );
  console.log(`  BGM gain under the blocks: ${duck.map((d) => `${d.id} ${d.gainDb >= 0 ? "+" : ""}${d.gainDb.toFixed(1)}`).join(" · ")} dB (+${PUSH} dB in the pauses)`);
};

const which = process.argv[2] as Version | undefined;
if (which && !VERSIONS.includes(which)) throw new Error(`unknown version ${which} (eleven | classic)`);
for (const v of which ? [which] : VERSIONS) mixVersion(v);
