// Mixes the Postcode soundtrack into public/audio/postcode.wav:
//   · BGM  common-audio-bank/bgm/bgm_doc_trap_03.mp3, placed so its drop lands on
//          the drop line (timeline.ts BGM_START), ducked under the voice
//   · voice the cloned-voice lines public/postcode/vo/vo_L01.mp3 … on their
//          frames (missing lines are skipped: placeholder timing) and the bank's outro
//   · sfx  the bank's sound effects on the frames of the key moments, each placed
//          so its attack (measured with scripts/postcode/onset.ts) lands on the frame
// then loudness-normalised with ffmpeg (two-pass loudnorm, −14 LUFS, −2 dBTP: the AAC
// encode adds a few tenths of a dB of true peak).
// Also writes public/postcode/stems/{bgm,sfx,voice}.wav (same gain) and hits.json (every
// sound-effect hit) for the self-check.
// Needs ffmpeg on PATH and the bank copied to public/postcode/bank/ (see case.md).
//   npm run audio:postcode

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { BGM_FILE, SAMPLE_RATE as SR, sampleAt, STEP } from "../src/postcode/beat.ts";
import { BGM_START, DURATION, FINAL_HIT, LINE, OUTRO_AT, ROUTE, T } from "../src/postcode/timeline.ts";
import { OUTRO } from "../src/postcode/content.ts";
import { mainAttack } from "./postcode/onset.ts";

const N = sampleAt(DURATION);
type Bus = [Float32Array, Float32Array];
const bus = (): Bus => [new Float32Array(N), new Float32Array(N)];
const music = bus();
const fx = bus();
const voice = bus();

const decoded = new Map<string, Bus>();
const load = (file: string): Bus => {
  const hit = decoded.get(file);
  if (hit) return hit;
  const buf = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 1 << 29 });
  const all = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const out: Bus = [new Float32Array(all.length / 2), new Float32Array(all.length / 2)];
  for (let i = 0; i < out[0].length; i++) {
    out[0][i] = all[2 * i];
    out[1][i] = all[2 * i + 1];
  }
  decoded.set(file, out);
  return out;
};

// One-pole filters for the manifest's hp / lp hints.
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

// Place a whole file (a voice line) so that it starts on film frame `frame`.
const place = (target: Bus, file: string, frame: number, gain: number) => {
  const src = load(file);
  const start = sampleAt(frame);
  for (let i = 0; i < src[0].length; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= N) continue;
    target[0][idx] += src[0][i] * gain;
    target[1][idx] += src[1][i] * gain;
  }
};

// ------------------------------------------------------------------ sfx (bank manifest)
// Each effect is trimmed and filtered as the manifest says, then placed so that its
// attack — measured with the self-check's detector (scripts/postcode/onset.ts) — lands
// on the frame. The manifest's "align" is the loudest point, not the attack: the
// whoosh_01 attack is 53 ms before it, and whoosh_02 / _03 have no attack at all, so
// they are only used as "swells" that start on a frame under a hit.
type Meta = { align: number; from: number; to: number; hp: number | null; lp: number | null; file: string | null };
const manifest = JSON.parse(readFileSync("public/postcode/bank/manifest.json", "utf-8")) as { sfx: Record<string, Meta> };
// from / to: seconds in the file (default: the manifest's); head / tail: keep only this
// much before / after the attack
type Cut = { from?: number; to?: number; head?: number; tail?: number };
const prepared = new Map<string, { buf: Bus; attack: number | null }>();
const prep = (name: string, cut: Cut = {}) => {
  const key = `${name}|${cut.from}|${cut.to}|${cut.head}|${cut.tail}`;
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
const mixIn = (b: Bus, start: number, gain: number, pan: number) => {
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  for (let i = 0; i < b[0].length; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= N) continue;
    fx[0][idx] += b[0][i] * gl;
    fx[1][idx] += b[1][i] * gr;
  }
};
// every hit, for the self-check (each must be heard as an attack on its frame)
const HITS: { f: number; name: string; gain: number }[] = [];
const hit = (name: string, frame: number, gain: number, pan = 0, cut: Cut = {}) => {
  const p = prep(name, cut);
  if (p.attack === null) throw new Error(`${name} has no attack; use swell()`);
  mixIn(p.buf, sampleAt(frame) - p.attack, gain, pan);
  HITS.push({ f: frame, name, gain });
};
// a sound without an attack, starting on the frame (air under a hit)
const swell = (name: string, frame: number, gain: number, pan = 0, cut: Cut = {}) => mixIn(prep(name, cut).buf, sampleAt(frame), gain, pan);

// tech_glass_pop_01 has no clean attack (it swells to its peak, then bounces), so only
// _02 and _03, cut from 4 ms before the attack (drops the hiss / pre-click of the
// recording) to 75 ms after it: _02 bounces at +82 ms and _03 pops a second time at
// +177 ms, both off the grid and into the next pop when pops run on 16ths.
const POP = ["tech_glass_pop_02", "tech_glass_pop_03"];
const pop = (frame: number, i = 0, gain = 0.2, pan = 0) => hit(POP[i % 2], frame, gain, pan, { head: 0.004, tail: 0.075 });
// The counter loops tick every ~62 ms, unrelated to 90 BPM; one tick cut out of
// data_counter_tick_01 (0.440–0.498 s, the next tick starts at 0.504 s) is placed on
// each frame where a read-out changes, so the ticks sit on the 16th grid with the picture.
const tick = (frame: number, gain = 0.12, pan = 0) => hit("data_counter_tick_01", frame, gain, pan, { from: 0.44, to: 0.498 });
const kick3 = (frame: number, gain: number) => hit("deep_pulse_kick_03", frame, gain, 0, { head: 0.004 });

// hook
hit("map_line_whoosh_01", T.slideIn, 0.28); // the letter slides onto the belt
[0, 1, 2].forEach((k) => tick(T.scan + k * STEP, 0.16, (k - 1) * 0.3)); // the scanner reads 39000
[0, 1, 2].forEach((i) => pop(T.quiz + i * STEP, i, 0.22, (i - 1) * 0.4));
hit("cutaway_sub_hit_01", T.jam, 0.55); // (with deep_pulse_kick_02 on top it flams: a −6 dB second attack 50 ms later)
pop(T.perak, 1, 0.18, -0.3);
hit("cutaway_sub_hit_02", T.reveal, 0.32); // on the word "彭亨": kept under the voice (check [9])
pop(T.reveal, 0, 0.2);
pop(T.kuantan, 0, 0.2, -0.4);
pop(T.genting, 1, 0.2, 0.4);
// 1976
hit("warm_rhodes_chord_01", T.y1976, 0.32);
tick(T.y1976 + 10, 0.3); // the year roll lands on 1976 (Y1976 rolls for 10 frames); over the Rhodes chord
pop(T.kl, 1, 0.2);
pop(T.dg, 0, 0.16, -0.4);
hit("map_line_whoosh_01", T.france, 0.24, -0.3); // the airmail letter flies in from the west
pop(T.officer, 0, 0.16, 0.4);
[0, 1, 2, 3].forEach((k) => tick(T.nation + k * STEP, 0.13, -0.45 + k * 0.3)); // states light up
// machines read digits
hit("deep_pulse_kick_02", T.ocr, 0.32);
swell("map_line_whoosh_02", T.ocr, 0.18, 0, { to: 0.65 });
for (let i = 0; i < 5; i++) pop(T.digits + i * STEP, i, 0.13, (i - 2) * 0.2);
pop(T.smooth, 1, 0.12);
swell("map_line_whoosh_03", T.smooth, 0.18); // letters zip past
// the rule: the BGM drops here; a sub hit under it
hit("cutaway_sub_hit_03", T.rule, 0.5);
pop(T.area, 0, 0.2, -0.3);
pop(T.office, 1, 0.2, 0.3);
// the route
hit("map_line_whoosh_01", T.route, 0.24, 0, { to: 0.5 });
pop(T.north, 0, 0.16, -0.3);
// one tick per run lit on the route (the read-out changes); not where a pop already is,
// nor under the sea-crossing whoosh (24 frames)
const POPPED = [T.r01, T.r86, T.r98] as number[];
ROUTE.forEach((r, i) => {
  if (POPPED.includes(r.f) || (r.f >= T.sea && r.f < T.sea + 24)) return;
  tick(r.f, 0.1, -0.4 + (0.8 * i) / (ROUTE.length - 1));
});
pop(T.r01, 1, 0.2, -0.3);
pop(T.r86, 0, 0.18, 0.2);
hit("map_line_whoosh_01", T.sea, 0.3); // the camera crosses the sea
kick3(T.sea, 0.3);
pop(T.r98, 1, 0.22, 0.3);
// exceptions
hit("deep_pulse_kick_02", T.except, 0.3);
swell("map_line_whoosh_02", T.except, 0.16, 0, { to: 0.65 });
pop(T.except + STEP * 2, 0, 0.18, -0.3);
pop(T.except + STEP * 4, 1, 0.18, 0);
pop(T.fraser, 0, 0.22, -0.2);
pop(T.kedah, 1, 0.16);
swell("map_line_whoosh_02", T.kedah, 0.16, 0, { to: 0.65 });
for (let i = 0; i < 4; i++) pop(T.kedah + STEP * (2 + i), i, 0.12, -0.3);
hit("cutaway_sub_hit_02", T.n34950, 0.36); // on the number "34950", under the voice
pop(T.perak34, 1, 0.18, 0.3);
// ≠ and the recap
kick3(T.neq, 0.5);
for (let i = 0; i < 4; i++) pop(T.neq + STEP * (2 + i), i, 0.12, i % 2 ? 0.3 : -0.3);
// your postcode
hit("deep_pulse_kick_02", T.bait, 0.28);
swell("map_line_whoosh_03", T.bait, 0.18);
[1, 2, 3, 4].forEach((k) => tick(T.bait + k * 10, 0.09)); // the read-out cycles 01 25 39 50 …
pop(T.comments, 0, 0.22);
hit("deep_pulse_kick_02", T.jamQ, 0.3);
// outro
hit("map_line_whoosh_01", T.outro, 0.22);
hit("warm_rhodes_chord_02", T.outro, 0.3);
for (let i = 0; i < 4; i++) pop(T.code + i * 10, i, 0.1, 0.2);
hit("cutaway_sub_hit_01", FINAL_HIT, 0.5);
hit("warm_rhodes_chord_03", FINAL_HIT, 0.34);

// ------------------------------------------------------------------ voice
const spans: [number, number][] = [];
let realLines = 0;
for (const l of Object.values(LINE)) {
  const file = `public/postcode/vo/vo_${l.id}.mp3`;
  if (!existsSync(file)) continue;
  realLines++;
  place(voice, file, l.from, 1);
  spans.push([l.from, l.to]);
}
place(voice, `public/postcode/bank/outros/${OUTRO.id}.mp3`, OUTRO_AT.from, 1);
spans.push([OUTRO_AT.from, OUTRO_AT.to]);

// ------------------------------------------------------------------ BGM, ducked under the voice
const bgm = load(`public/postcode/bank/bgm/${BGM_FILE}`);
const bgmOff = sampleAt(BGM_START); // film sample where the file starts (may be < 0)
const duck = new Float32Array(N).fill(1);
const DUCK = 10 ** (-8 / 20);
const pre = Math.round(0.08 * SR);
const rel = Math.round(0.25 * SR);
for (const [a, b] of spans) {
  const s0 = sampleAt(a) - pre;
  const s1 = sampleAt(b);
  for (let i = Math.max(0, s0 - pre); i < Math.min(N, s1 + rel); i++) {
    let k = 1;
    if (i < s0) k = (s0 - i) / pre; // ramp down over 80 ms, finished 80 ms before the voice
    else if (i > s1) k = (i - s1) / rel; // release over 250 ms
    else k = 0;
    duck[i] = Math.min(duck[i], DUCK + (1 - DUCK) * Math.max(0, Math.min(1, k)));
  }
}
const fadeFrom = sampleAt(FINAL_HIT - 10);
for (let i = 0; i < N; i++) {
  const j = i - bgmOff;
  if (j < 0 || j >= bgm[0].length) continue;
  const fade = i < fadeFrom ? 1 : Math.cos(((i - fadeFrom) / (N - fadeFrom)) * (Math.PI / 2)) ** 2;
  const g = 0.42 * duck[i] * fade;
  music[0][i] = bgm[0][j] * g;
  music[1][i] = bgm[1][j] * g;
}

// ------------------------------------------------------------------ write, then loudnorm
const writeWav = (path: string, l: Float32Array, r: Float32Array, scale = 1) => {
  const data = Buffer.alloc(N * 8);
  for (let i = 0; i < N; i++) {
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
const mixL = new Float32Array(N);
const mixR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  mixL[i] = music[0][i] + fx[0][i] + voice[0][i];
  mixR[i] = music[1][i] + fx[1][i] + voice[1][i];
}
mkdirSync("public/postcode/stems", { recursive: true });
const raw = "public/postcode/stems/mix-raw.wav";
writeWav(raw, mixL, mixR);
const meas = spawnSync("ffmpeg", ["-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-2:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf-8" }).stderr;
const m = JSON.parse(meas.slice(meas.lastIndexOf("{"), meas.lastIndexOf("}") + 1)) as Record<string, string>;
mkdirSync("public/audio", { recursive: true });
execFileSync("ffmpeg", [
  "-v", "error", "-y", "-i", raw,
  "-af", `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=${SR}`,
  "-ar", String(SR), "-c:a", "pcm_s16le", "public/audio/postcode.wav",
]);
// stems for the self-check, with the same linear gain the loudnorm applied (target − measured)
const gainDb = -14 - Number(m.input_i);
const g = 10 ** (gainDb / 20);
writeWav("public/postcode/stems/bgm.wav", music[0], music[1], g);
writeWav("public/postcode/stems/sfx.wav", fx[0], fx[1], g);
writeWav("public/postcode/stems/voice.wav", voice[0], voice[1], g);
writeFileSync("public/postcode/stems/hits.json", JSON.stringify(HITS.sort((a, b) => a.f - b.f)));
rmSync(raw);
console.log(`public/audio/postcode.wav  ${(N / SR).toFixed(2)} s  voice lines ${realLines}/11 (+ outro)  BGM from frame ${BGM_START}  input ${m.input_i} LUFS → −14 (gain ${gainDb.toFixed(1)} dB)`);
