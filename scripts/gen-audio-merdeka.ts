// Mixes the Merdeka soundtrack into public/audio/merdeka.wav (not committed: a commercial
// song and archive sound). Fourth version (2026-12-10):
//   · the song (public/merdeka/song.mp3, JIN's "remotion歌") from its first beat, +17 dB (the
//     file is a quiet rip, −33 LUFS), with one splice: from film beat 156 it plays 8 bars further
//     on (beat.ts JUMP; on the bar line, a 6 ms crossfade, under his reading where the song is
//     muffled); low-passed and turned up and down as src/merdeka/timeline.ts MUSIC.filter says
//     (two biquads, 24 dB/octave; dry when open): muffled under the question, opening on the
//     answer, whole from the first drop to the cut; muffled under his reading, opening up shout by
//     shout, silent from beat 220, whole on the drop; ducked under each of his shouts (DUCK);
//   · the archive's own sound (public/merdeka/archive.mp4) in two pieces, as in the second
//     version: piece A from the cut into the real film (his first word 0.15 s after it; nothing
//     of the archive before the cut), piece B from the pause before his third phrase, unbroken
//     through his reading, the cheer and the seven "Merdeka!" exactly as recorded, to the
//     seventh answer, which lands on the drop and fades under it (A → B: 0.2 s of room tone
//     crossfaded inside a pause);
//   · the build, made here: a snare roll on the song's grid (eighths, sixteenths, thirty-
//     seconds over beats 216–220) and a rising band of noise, both ducked under his shouts;
//     soft footsteps on the walk onto the stage and a soft touch when his hands come to the
//     lectern (none while he walks through his life: the song carries that);
//   · effects from JIN's bank (public/postcode/bank/sfx), each placed so its attack
//     (scripts/postcode/onset.ts) is on the exact beat (or the frame the picture changes on);
// then −14 LUFS with ffmpeg's loudnorm (linear; a limiter first if the peaks need it).
// Stems (music, archive, build, sfx) and hits.json go to public/merdeka/stems/ for the self-check.
//   npm run audio:merdeka

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { at, beatNow, JUMP, SAMPLE_RATE as SR, sampleAt, tOf } from "../src/merdeka/beat.ts";
import { ARCHIVE } from "../src/merdeka/archive.ts";
import { ARCHIVE_AUDIO, B, BUILD, CARDS, DUCK, DURATION, MUSIC, ROAR_FADE, SHOUT_T, STEPS, yearAt } from "../src/merdeka/timeline.ts";
import { mainAttack } from "./postcode/onset.ts";

const FPS = 30;
const N = Math.round((DURATION / FPS) * SR);
type Bus = [Float32Array, Float32Array];
const bus = (): Bus => [new Float32Array(N), new Float32Array(N)];
const db = (x: number) => 10 ** (x / 20);
const load = (file: string): Bus => {
  const buf = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-map", "0:a:0", "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 });
  const all = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const out: Bus = [new Float32Array(all.length / 2), new Float32Array(all.length / 2)];
  for (let i = 0; i < out[0].length; i++) {
    out[0][i] = all[2 * i];
    out[1][i] = all[2 * i + 1];
  }
  return out;
};
const writeWav = (path: string, l: Float32Array, r: Float32Array, scale = 1) => {
  const data = Buffer.alloc(l.length * 8);
  for (let i = 0; i < l.length; i++) {
    data.writeFloatLE(l[i] * scale, i * 8);
    data.writeFloatLE(r[i] * scale, i * 8 + 4);
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(3, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 8, 28);
  h.writeUInt16LE(8, 32);
  h.writeUInt16LE(32, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([h, data]));
};
// biquad coefficients [b0 b1 b2 a1 a2] (normalised)
const biq = (kind: "lp" | "hp" | "bp", hz: number, q = Math.SQRT1_2) => {
  const w0 = (2 * Math.PI * Math.min(hz, SR * 0.45)) / SR;
  const c = Math.cos(w0);
  const al = Math.sin(w0) / (2 * q);
  const a0 = 1 + al;
  if (kind === "lp") return [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, (-2 * c) / a0, (1 - al) / a0];
  if (kind === "hp") return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, (-2 * c) / a0, (1 - al) / a0];
  return [al / a0, 0, -al / a0, (-2 * c) / a0, (1 - al) / a0];
};
// a deterministic noise source
let seed = 0x9e3779b9;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1;
};

// ------------------------------------------------------------------ ducking under his shouts
const duckW = new Float32Array(N);
for (const T of SHOUT_T) {
  const a = T - DUCK.before;
  const h = T + DUCK.hold;
  const r = h + DUCK.release;
  for (let i = Math.max(0, sampleAt(a)); i < Math.min(N, sampleAt(r)); i++) {
    const t = i / SR;
    const w = t < T ? (t - a) / DUCK.before : t < h ? 1 : 1 - (t - h) / DUCK.release;
    duckW[i] = Math.max(duckW[i], Math.min(1, Math.max(0, w)));
  }
}
const DUCK_G = db(DUCK.db);
const duck = (i: number) => 1 - (1 - DUCK_G) * duckW[i];

// ------------------------------------------------------------------ the song
const SONG_GAIN = db(17);
const song = load(`public/${MUSIC.file}`);
const music = bus();
{
  // film sample d plays song sample s0 + d, and from the jump s0 + d + skip; the two are
  // crossfaded (equal power) over the 6 ms ending 2 ms before the beat, so the kick on the
  // other side of the splice comes whole
  const s0 = sampleAt(MUSIC.songFrom);
  const skip = sampleAt(tOf(JUMP.by));
  const xf = Math.round(0.006 * SR);
  const x0 = sampleAt(tOf(JUMP.at) - 0.008);
  for (let d = 0; d < N; d++) {
    const u = Math.min(1, Math.max(0, (d - x0) / xf));
    const wa = Math.cos((Math.PI / 2) * u);
    const wb = Math.sin((Math.PI / 2) * u);
    for (let ch = 0; ch < 2; ch++) {
      const a = wa > 0 ? (song[ch][s0 + d] ?? 0) : 0;
      const b = wb > 0 ? (song[ch][s0 + d + skip] ?? 0) : 0;
      music[ch][d] = (a * wa + b * wb) * SONG_GAIN;
    }
  }
}
const keyAt = (t: number) => {
  const K = MUSIC.filter;
  if (t <= K[0].t) return K[0];
  for (let i = 1; i < K.length; i++) {
    if (t <= K[i].t) {
      const a = K[i - 1];
      const b = K[i];
      const u = (t - a.t) / Math.max(1e-9, b.t - a.t);
      return { t, hz: Math.exp(Math.log(a.hz) + (Math.log(b.hz) - Math.log(a.hz)) * u), db: a.db + (b.db - a.db) * u };
    }
  }
  return K[K.length - 1];
};
{
  const st = [0, 1].map(() => [0, 0, 0, 0, 0, 0, 0, 0]); // two biquads × (x1 x2 y1 y2)
  let co: number[] = [];
  for (let i = 0; i < N; i++) {
    if (i % 64 === 0) {
      const k = keyAt(i / SR);
      co = k.hz < 18000 ? biq("lp", k.hz) : [];
    }
    const g = db(keyAt(i / SR).db) * duck(i);
    for (let ch = 0; ch < 2; ch++) {
      const x = music[ch][i];
      const s = st[ch];
      // keep the filter running so it is warm when it closes
      const [b0, b1, b2, a1, a2] = co.length ? co : [1, 0, 0, 0, 0];
      const y1 = b0 * x + b1 * s[0] + b2 * s[1] - a1 * s[2] - a2 * s[3];
      s[1] = s[0];
      s[0] = x;
      s[3] = s[2];
      s[2] = y1;
      const y2 = b0 * y1 + b1 * s[4] + b2 * s[5] - a1 * s[6] - a2 * s[7];
      s[5] = s[4];
      s[4] = y1;
      s[7] = s[6];
      s[6] = y2;
      music[ch][i] = (co.length ? y2 : x) * g;
    }
  }
}

// ------------------------------------------------------------------ the archive's sound
const ARCH_GAIN = db(6);
const arch = load(`public/${ARCHIVE.file}`);
const archive = bus();
for (const p of ARCHIVE_AUDIO) {
  const s0 = sampleAt(p.src);
  const d0 = sampleAt(p.at);
  const len = sampleAt(p.dur);
  const fi = sampleAt(p.fadeIn);
  const fo = sampleAt(p.fadeOut);
  for (let i = 0; i < len; i++) {
    const d = d0 + i;
    if (d < 0 || d >= N) continue;
    let w = 1;
    if (i < fi) w = Math.sin((Math.PI / 2) * (i / fi));
    if (i >= len - fo) w = Math.min(w, Math.cos((Math.PI / 2) * ((i - (len - fo)) / fo)));
    if (p.id === "readB") {
      const t = d / SR;
      if (t > ROAR_FADE.from) w *= Math.max(0, 1 - (t - ROAR_FADE.from) / (ROAR_FADE.to - ROAR_FADE.from)) ** 1.5;
    }
    archive[0][d] += arch[0][s0 + i] * w * ARCH_GAIN;
    archive[1][d] += arch[1][s0 + i] * w * ARCH_GAIN;
  }
}

// ------------------------------------------------------------------ the build (made here)
const build = bus();
const addMono = (b: Bus, i: number, v: number, pan = 0) => {
  if (i < 0 || i >= N) return;
  b[0][i] += v * (1 - pan);
  b[1][i] += v * (1 + pan);
};
const BUILD_HITS: { t: number; db: number }[] = [];
// snare: a noise crack (high-passed) and a short tonal body, on the song's grid
const snare = (t: number, gdb: number, body: number) => {
  const i0 = sampleAt(t);
  const len = Math.round(0.22 * SR);
  const hp = biq("hp", 1700);
  const bp = biq("bp", 3800, 0.9);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0;
  const g = db(gdb);
  for (let j = 0; j < len; j++) {
    const tt = j / SR;
    const n = rnd();
    const h = hp[0] * n + hp[1] * x1 + hp[2] * x2 - hp[3] * y1 - hp[4] * y2;
    x2 = x1; x1 = n; y2 = y1; y1 = h;
    const p = bp[0] * h + bp[1] * u1 + bp[2] * u2 - bp[3] * v1 - bp[4] * v2;
    u2 = u1; u1 = h; v2 = v1; v1 = p;
    const env = Math.min(1, tt / 0.0015) * Math.exp(-tt / 0.065);
    const tone = Math.sin(2 * Math.PI * body * tt) * Math.exp(-tt / 0.03) * 0.6;
    const v = (0.55 * h + 0.9 * p) * env + tone * Math.min(1, tt / 0.001);
    addMono(build, i0 + j, v * g * duck(Math.min(N - 1, Math.max(0, i0 + j))), 0.08 * Math.sin(t * 7));
  }
  BUILD_HITS.push({ t, db: gdb });
};
const lastBeat = BUILD.roll[BUILD.roll.length - 1].to;
for (const seg of BUILD.roll) {
  for (let b = seg.from; b < seg.to - 1e-6; b += seg.step) {
    const u = (b - BUILD.roll[0].from) / (lastBeat - BUILD.roll[0].from);
    // louder towards the silence; the off-beats of each pair a little softer
    const accent = Math.abs(b - Math.round(b)) < 1e-6 ? 0 : -2.5;
    snare(tOf(b), -18 + 10 * u ** 1.3 + accent, 190 + 140 * u);
  }
}
// the riser: a band of noise sweeping up, louder towards the silence, cut on it
{
  const a = sampleAt(tOf(BUILD.riser.from));
  const z = sampleAt(tOf(BUILD.riser.to));
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let co = biq("bp", BUILD.riser.hz0, 1.4);
  for (let i = a; i < z; i++) {
    const u = (i - a) / (z - a);
    if ((i - a) % 64 === 0) co = biq("bp", BUILD.riser.hz0 * (BUILD.riser.hz1 / BUILD.riser.hz0) ** u, 1.4);
    const n = rnd();
    const y = co[0] * n + co[1] * x1 + co[2] * x2 - co[3] * y1 - co[4] * y2;
    x2 = x1; x1 = n; y2 = y1; y1 = y;
    const g = db(-29 + 19 * u ** 1.5) * Math.min(1, (z - i) / (0.012 * SR)) * duck(i);
    addMono(build, i, y * g * 2.2, 0);
  }
}
// footsteps on the walk (beats 124–140): a low thump and a small click
for (const n of STEPS) {
  const t = tOf(n);
  const i0 = sampleAt(t);
  const soft = n === STEPS[STEPS.length - 1] ? db(-4) : 1;
  const hp = biq("hp", 2200);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let j = 0; j < Math.round(0.18 * SR); j++) {
    const tt = j / SR;
    const thump = Math.sin(2 * Math.PI * (92 - 30 * tt / 0.18) * tt) * Math.exp(-tt / 0.055) * Math.min(1, tt / 0.003);
    const nz = rnd();
    const c = hp[0] * nz + hp[1] * x1 + hp[2] * x2 - hp[3] * y1 - hp[4] * y2;
    x2 = x1; x1 = nz; y2 = y1; y1 = c;
    const click = c * Math.exp(-tt / 0.006);
    addMono(build, i0 + j, (db(-17) * thump + db(-30) * click) * soft, 0);
  }
}

// his hands come to rest on the lectern (beat 141): a soft, low touch
{
  const i0 = sampleAt(tOf(B.touch));
  const lp = biq("lp", 1400);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let j = 0; j < Math.round(0.25 * SR); j++) {
    const tt = j / SR;
    const thump = Math.sin(2 * Math.PI * (74 - 20 * tt / 0.25) * tt) * Math.exp(-tt / 0.07) * Math.min(1, tt / 0.004);
    const nz = rnd();
    const c = lp[0] * nz + lp[1] * x1 + lp[2] * x2 - lp[3] * y1 - lp[4] * y2;
    x2 = x1; x1 = nz; y2 = y1; y1 = c;
    const pat = c * Math.exp(-tt / 0.02) * Math.min(1, tt / 0.002);
    addMono(build, i0 + j, db(-19) * thump + db(-24) * pat, 0);
  }
}

// the silence before the drop: nothing of the build rings into it (10 ms fade on beat 100)
{
  const a = sampleAt(tOf(B.mute));
  const f = Math.round(0.01 * SR);
  for (let i = a; i < Math.min(N, sampleAt(tOf(B.drop))); i++) {
    const w = i < a + f ? 1 - (i - a) / f : 0;
    build[0][i] *= w;
    build[1][i] *= w;
  }
}

// ------------------------------------------------------------------ effects from the bank
type Meta = { from: number; to: number; file: string | null; align: number };
const manifest = JSON.parse(readFileSync("public/postcode/bank/manifest.json", "utf-8")) as { sfx: Record<string, Meta> };
const fx = bus();
const HITS: { t: number; name: string; gain: number }[] = [];
const cache = new Map<string, Bus>();
const src = (name: string) => {
  const m = manifest.sfx[name];
  if (!cache.has(name)) cache.set(name, load(`public/postcode/bank/sfx/${m.file}`));
  return { m, b: cache.get(name) as Bus };
};
const hit = (name: string, t: number, gain: number, to?: number) => {
  const { m, b: s } = src(name);
  const a = Math.round(m.from * SR);
  const z = Math.min(s[0].length, Math.round((to ?? m.to) * SR));
  const mid = new Float32Array(z - a).map((_, i) => (s[0][a + i] + s[1][a + i]) / 2);
  // the attack as measured; for a sound that starts on its attack, the bank's own align mark
  const att = mainAttack(mid, SR) ?? Math.round((m.align - m.from) * SR);
  const d0 = sampleAt(t) - att;
  for (let i = 0; i < z - a; i++) {
    const d = d0 + i;
    if (d < 0 || d >= N) continue;
    const env = Math.min(1, i / (0.003 * SR), (z - a - i) / (0.02 * SR));
    fx[0][d] += s[0][a + i] * gain * env;
    fx[1][d] += s[1][a + i] * gain * env;
  }
  HITS.push({ t, name, gain });
};
// a stretch of a loop, from its start, faded at both ends (the counter's ticks)
const place = (name: string, t: number, dur: number, gain: number) => {
  const { m, b: s } = src(name);
  const a = Math.round(m.from * SR);
  const len = Math.min(Math.round(dur * SR), s[0].length - a);
  const d0 = sampleAt(t);
  for (let i = 0; i < len; i++) {
    const d = d0 + i;
    if (d < 0 || d >= N) continue;
    const env = Math.min(1, i / (0.005 * SR), (len - i) / (0.03 * SR));
    fx[0][d] += s[0][a + i] * gain * env;
    fx[1][d] += s[1][a + i] * gain * env;
  }
};
// the hook's answer
hit("cutaway_sub_hit_02", tOf(B.answer), 0.32);
// his life: a tick on every turn of the year counter (on the frame the picture turns it), a glass
// pop as each card lands, a whoosh where the camera moves on (finding him, London, out of the
// war, the treaty), low hits where he stops (the war, the occupation's silent bar, the failed talks)
{
  let last = yearAt(beatNow(at(B.life)));
  for (let f = at(B.life) + 1; f < at(B.days); f++) {
    const y = yearAt(beatNow(f));
    if (y !== last) hit("data_counter_tick_01", f / FPS, 0.16, 0.06);
    last = y;
  }
}
const POPS = ["tech_glass_pop_01", "tech_glass_pop_02", "tech_glass_pop_03"];
CARDS.forEach((b, k) => hit(POPS[k % 3], tOf(b), 0.2));
for (const b of [B.find, B.london, B.bar, B.treaty]) hit("map_line_whoosh_02", tOf(b), 0.13);
hit("cutaway_sub_hit_02", tOf(B.war), 0.22);
hit("cutaway_sub_hit_03", tOf(B.occupied), 0.26);
hit("cutaway_sub_hit_02", tOf(B.baling), 0.18);
// the counter turns to days: 558, the ticks through the roll, a pop on each of the last three
hit("tech_glass_pop_03", tOf(B.days), 0.2);
place("data_counter_tick_01", tOf(B.roll), tOf(B.tick) - tOf(B.roll), 0.34);
for (let b = B.tick; b < B.day0; b++) hit(POPS[b % 3], tOf(b), 0.16 + 0.03 * (b - B.tick));
// day 0, the arrival at the lectern, the cut into the real film (he speaks)
hit("cutaway_sub_hit_03", tOf(B.day0), 0.3);
hit("map_line_whoosh_02", tOf(B.arrive), 0.16);
hit("cutaway_sub_hit_03", tOf(B.match), 0.3);
// the final drop and the title
hit("cutaway_sub_hit_01", tOf(B.drop), 0.5);
hit("map_line_whoosh_01", tOf(B.title), 0.2, 0.5);

// ------------------------------------------------------------------ mix and loudness
const L = new Float32Array(N);
const R = new Float32Array(N);
for (let i = 0; i < N; i++) {
  L[i] = music[0][i] + archive[0][i] + build[0][i] + fx[0][i];
  R[i] = music[1][i] + archive[1][i] + build[1][i] + fx[1][i];
}
const dir = "public/merdeka/stems";
mkdirSync(dir, { recursive: true });
mkdirSync("public/audio", { recursive: true });
const raw = `${dir}/mix-raw.wav`;
writeWav(raw, L, R);
const measure = (extra = "") => {
  const err = spawnSync("ffmpeg", ["-hide_banner", "-i", raw, "-af", `${extra}loudnorm=I=-14:TP=-2:LRA=20:print_format=json`, "-f", "null", "-"], { encoding: "utf-8" }).stderr;
  return JSON.parse(err.slice(err.lastIndexOf("{"), err.lastIndexOf("}") + 1)) as Record<string, string>;
};
const m1 = measure();
let pre = `volume=${(-14 - Number(m1.input_i)).toFixed(3)}dB,`;
let limited = false;
if (Number(m1.input_tp) + (-14 - Number(m1.input_i)) > -2) {
  pre += "alimiter=limit=0.708:attack=5:release=60:level=false:asc=true,";
  limited = true;
}
const m2 = measure(pre);
const out = "public/audio/merdeka.wav";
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
if (m3.normalization_type !== "linear") throw new Error(`loudnorm went ${m3.normalization_type}`);
const total = -14 - Number(m1.input_i) + (-14 - Number(m2.input_i));
const g = db(total);
writeWav(`${dir}/music.wav`, music[0], music[1], g);
writeWav(`${dir}/archive.wav`, archive[0], archive[1], g);
writeWav(`${dir}/build.wav`, build[0], build[1], g);
writeWav(`${dir}/sfx.wav`, fx[0], fx[1], g);
writeFileSync(`${dir}/hits.json`, JSON.stringify({ bank: HITS, build: BUILD_HITS }));
rmSync(raw);
console.log(`${out}  ${(N / SR).toFixed(2)} s  input ${Number(m1.input_i).toFixed(1)} LUFS → −14 (${total >= 0 ? "+" : ""}${total.toFixed(1)} dB${limited ? ", limiter" : ""})  output ${m3.output_i} LUFS, ${m3.output_tp} dBTP`);
