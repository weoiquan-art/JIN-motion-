// Mixes the Merdeka soundtrack into public/audio/merdeka.wav (not committed: a commercial
// song and archive sound). Fifth version (2026-12-11):
//   · the song (public/merdeka/song.mp3, JIN's "remotion歌"), +17 dB (the file is a quiet rip,
//     −33 LUFS), laid bar by bar as beat.ts SONG_BARS says: runs of the song's own consecutive
//     bars play straight on; where a run starts (a splice, or the song's first bar at film beat 8)
//     it comes in over the 6 ms ending 2 ms before the bar line while the run before goes out
//     (equal power), so the kick after the line is whole. No song in film beats 0–8 (the room).
//     Low-passed and turned up and down as src/merdeka/timeline.ts MUSIC.filter says (two
//     biquads, 24 dB/octave; dry when open), ducked under each of his shouts (DUCK);
//   · the archive's own sound (public/merdeka/archive.mp4) from the cut into the real film, as
//     the fourth version (nothing of it before the cut);
//   · the build, made here, as the fourth version: a snare roll and a rising noise before the
//     last drop; footsteps on the walk onto the stage, a soft touch at the lectern;
//   · the sounds of his life: the room and the birds of the opening and the window he opens
//     (Freesound 608154, CC0, from public/self-blame/sfx/), a pen on paper (Freesound 211247,
//     CC0, same folder), and, made here, a ship's horn, a telephone bell, a car, rain, a train,
//     a radio, doors, crickets; each is scaled to a level relative to the open song's (MUSIC_REF);
//   · effects from JIN's bank (public/postcode/bank/sfx), each placed so its attack
//     (scripts/postcode/onset.ts) is on the exact beat: whooshes, low hits, the counter's ticks;
// then −14 LUFS with ffmpeg's loudnorm (linear; a limiter first if the peaks need it).
// Stems (music, archive, build, sfx) and hits.json go to public/merdeka/stems/ for the self-check.
//   npm run audio:merdeka

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { P, SAMPLE_RATE as SR, sampleAt, SONG_BARS, SONG_T0, SPLICES, tOf } from "../src/merdeka/beat.ts";
import { ARCHIVE } from "../src/merdeka/archive.ts";
import { ARCHIVE_AUDIO, B, BUILD, DUCK, DURATION, MUSIC, ROAR_FADE, SHOUT_T, STEPS } from "../src/merdeka/timeline.ts";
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
/** A running biquad: call it sample by sample. */
const filt = (kind: "lp" | "hp" | "bp", hz: number, q = Math.SQRT1_2) => {
  const c = biq(kind, hz, q);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => {
    const y = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
};
// a deterministic noise source
let seed = 0x9e3779b9;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1;
};
const rmsOf = (b: Bus, a: number, z: number) => {
  let s = 0;
  for (let i = Math.max(0, a); i < Math.min(N, z); i++) s += (b[0][i] ** 2 + b[1][i] ** 2) / 2;
  return 10 * Math.log10(s / Math.max(1, z - a) + 1e-20);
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

// ------------------------------------------------------------------ the song, bar by bar
const SONG_GAIN = db(17);
const song = load(`public/${MUSIC.file}`);
const music = bus();
{
  // runs of consecutive song bars: film sample d plays song sample d + off
  type Run = { from: number; to: number; off: number; bar: number };
  const runs: Run[] = [];
  SONG_BARS.forEach((bar, k) => {
    if (bar === null) return;
    const prev = k > 0 ? SONG_BARS[k - 1] : null;
    const from = sampleAt(tOf(4 * k));
    const to = sampleAt(tOf(4 * (k + 1)));
    if (prev !== null && prev !== undefined && bar === prev + 1 && runs.length) runs[runs.length - 1].to = to;
    else runs.push({ from, to, off: sampleAt(SONG_T0 + 4 * bar * P) - from, bar });
  });
  const xf = Math.round(0.006 * SR);
  const pre = Math.round(0.008 * SR); // each fade runs from 8 ms to 2 ms before the bar line
  runs.forEach((r, i) => {
    const next = runs[i + 1];
    const out = next !== undefined && next.from === r.to;
    const end = next === undefined ? N : out ? r.to - pre + xf : r.to;
    for (let d = Math.max(0, r.from - pre); d < Math.min(N, end); d++) {
      let w = Math.sin((Math.PI / 2) * Math.min(1, (d - (r.from - pre)) / xf));
      if (out && d >= r.to - pre) w *= Math.cos((Math.PI / 2) * Math.min(1, (d - (r.to - pre)) / xf));
      const s = d + r.off;
      if (s < 0) continue;
      music[0][d] += (song[0][s] ?? 0) * w * SONG_GAIN;
      music[1][d] += (song[1][s] ?? 0) * w * SONG_GAIN;
    }
  });
  console.log(`song: ${runs.length} runs; splices at film beats ${SPLICES.join(", ")}`);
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
/** The open song's level (RMS dB) from the first drop to the night of 8 December 1941. */
const MUSIC_REF = rmsOf(music, sampleAt(tOf(B.ship)), sampleAt(tOf(B.quiet1)));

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
  const hp = filt("hp", 1700);
  const bp = filt("bp", 3800, 0.9);
  const g = db(gdb);
  for (let j = 0; j < len; j++) {
    const tt = j / SR;
    const h = hp(rnd());
    const p = bp(h);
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
// footsteps on the walk onto the stage: a low thump and a small click on each beat
for (const n of STEPS) {
  const i0 = sampleAt(tOf(n));
  const soft = n === STEPS[STEPS.length - 1] ? db(-4) : 1;
  const hp = filt("hp", 2200);
  for (let j = 0; j < Math.round(0.18 * SR); j++) {
    const tt = j / SR;
    const thump = Math.sin(2 * Math.PI * (92 - 30 * tt / 0.18) * tt) * Math.exp(-tt / 0.055) * Math.min(1, tt / 0.003);
    const click = hp(rnd()) * Math.exp(-tt / 0.006);
    addMono(build, i0 + j, (db(-17) * thump + db(-30) * click) * soft, 0);
  }
}
// his hands come to rest on the lectern: a soft, low touch
{
  const i0 = sampleAt(tOf(B.touch));
  const lp = filt("lp", 1400);
  for (let j = 0; j < Math.round(0.25 * SR); j++) {
    const tt = j / SR;
    const thump = Math.sin(2 * Math.PI * (74 - 20 * tt / 0.25) * tt) * Math.exp(-tt / 0.07) * Math.min(1, tt / 0.004);
    const pat = lp(rnd()) * Math.exp(-tt / 0.02) * Math.min(1, tt / 0.002);
    addMono(build, i0 + j, db(-19) * thump + db(-24) * pat, 0);
  }
}
// the silence before the drop: nothing of the build rings into it (10 ms fade)
{
  const a = sampleAt(tOf(B.mute));
  const f = Math.round(0.01 * SR);
  for (let i = a; i < Math.min(N, sampleAt(tOf(B.drop))); i++) {
    const w = i < a + f ? 1 - (i - a) / f : 0;
    build[0][i] *= w;
    build[1][i] *= w;
  }
}

// ------------------------------------------------------------------ the sounds of his life
const fx = bus();
const SYN: { name: string; t: number; dur: number; rel: number }[] = [];
const make = (dur: number, fn: (tt: number) => number) => {
  const x = new Float32Array(Math.round(dur * SR));
  for (let j = 0; j < x.length; j++) x[j] = fn(j / SR);
  return x;
};
/** Adds a mono sound at film time t, scaled so its RMS (over its whole length) is `rel` dB from the open song's. */
const fxAdd = (name: string, t: number, x: Float32Array, rel: number, pan = 0) => {
  let s = 0;
  for (let j = 0; j < x.length; j++) s += x[j] * x[j];
  const g = db(MUSIC_REF + rel) / Math.sqrt(s / x.length + 1e-20);
  const d0 = sampleAt(t);
  for (let j = 0; j < x.length; j++) addMono(fx, d0 + j, x[j] * g, pan);
  SYN.push({ name, t, dur: x.length / SR, rel });
};
const span = (b0: number, b1: number) => [tOf(b0), tOf(b1) - tOf(b0)] as const;

// the opening: birds outside the closed shutters (muffled), the window he pushes open on beat 8,
// then the birds in the open air until the camera has flown out over the paddy (beat 52)
const CC0 = "public/self-blame/sfx";
{
  const w = load(`${CC0}/fs_608154_Open-window-and-birds-singing-in-the-mor.mp3`);
  const mid = Float32Array.from({ length: Math.round(3 * SR) }, (_, i) => (w[0][i] + w[1][i]) / 2);
  const att = mainAttack(mid, SR) ?? Math.round(1.0 * SR);
  // the birds' own level (the file from 5 s on is birds only), for the gains below
  let s = 0;
  const b0 = Math.round(5 * SR);
  const b1 = Math.round(20 * SR);
  for (let i = b0; i < b1; i++) s += (w[0][i] ** 2 + w[1][i] ** 2) / 2;
  const birdRms = Math.sqrt(s / (b1 - b0));
  const open = sampleAt(tOf(B.shutters));
  // closed: the birds from 20 s into the file, low-passed hard, from the first frame
  {
    const g = db(MUSIC_REF - 20) / birdRms;
    const src0 = Math.round(20 * SR);
    const end = open + Math.round(0.35 * SR);
    for (let ch = 0; ch < 2; ch++) {
      const f1 = filt("lp", 600);
      const f2 = filt("lp", 600);
      for (let d = 0; d < end; d++) {
        const env = Math.min(1, d / (1.2 * SR), d < open ? 1 : 1 - (d - open) / (0.35 * SR));
        fx[ch][d] += f2(f1(w[ch][src0 + d])) * g * env;
      }
    }
    SYN.push({ name: "birds behind the shutters", t: 0, dur: end / SR, rel: -20 });
  }
  // open: the file from its start, its window on beat 8, the birds to beat 52
  {
    const g = db(MUSIC_REF - 13) / birdRms;
    const d0 = open - att;
    const fade0 = sampleAt(tOf(B.through));
    const fade1 = sampleAt(tOf(B.ship));
    for (let ch = 0; ch < 2; ch++) {
      const hp = filt("hp", 150);
      const lp = filt("lp", 10000);
      for (let d = Math.max(0, d0); d < fade1; d++) {
        const i = d - d0;
        if (i >= w[ch].length) break;
        const env = Math.min(1, i / (0.01 * SR), d < fade0 ? 1 : Math.cos((Math.PI / 2) * ((d - fade0) / (fade1 - fade0))));
        fx[ch][d] += lp(hp(w[ch][i])) * g * env;
      }
    }
    SYN.push({ name: `window (file ${(att / SR).toFixed(2)} s on beat ${B.shutters}) and birds`, t: d0 / SR, dur: (fade1 - d0) / SR, rel: -13 });
  }
}

// a ship's horn: a deep reed tone, a slight rise as it catches, and its echo off the water
const horn = (dur: number, f0: number) => {
  const lp1 = filt("lp", 1100);
  const lp2 = filt("lp", 1100);
  let ph = 0;
  let ph2 = 0;
  const x = make(dur + 1.4, (tt) => {
    const on = tt < dur ? Math.min(1, tt / 0.14) : Math.max(0, 1 - (tt - dur) / 0.45);
    const glide = 1 - 0.035 * Math.exp(-tt / 0.09);
    ph += (f0 * glide) / SR;
    ph2 += (f0 * 1.004 * glide) / SR;
    let v = 0;
    for (let h = 1; h <= 14; h++) v += (Math.sin(2 * Math.PI * h * ph) + 0.8 * Math.sin(2 * Math.PI * h * ph2 + h)) / h;
    return lp2(lp1(v * 0.25 + rnd() * 0.05)) * on;
  });
  const D = Math.round(0.42 * SR);
  const echo = filt("lp", 700);
  const e = new Float32Array(x.length);
  for (let j = D; j < x.length; j++) e[j] = echo(x[j - D]);
  for (let j = D; j < x.length; j++) x[j] += 0.3 * e[j];
  return x;
};
fxAdd("ship's horn (the first drop)", tOf(B.ship), horn(2.4, 110), -6);
fxAdd("the liner's horn", tOf(B.liner + 1), horn(1.6, 98), -7, -0.2);

// a pen on paper: the dense part of a scribble (0.42–0.92 s of the file), again and again
const scribble = load(`${CC0}/fs_211247_Scribble.mp3`);
const writing = (b0: number, b1: number, gap = 0.08) => {
  const [t0, len] = span(b0, b1);
  const x = new Float32Array(Math.round(len * SR));
  let at0 = 0;
  let k = 0;
  while (at0 < x.length) {
    const from = Math.round((0.36 + 0.06 * (k % 3)) * SR);
    const n = Math.round(0.5 * SR);
    const g = db(-2 * (k % 2));
    const hp = filt("hp", 900);
    for (let j = 0; j < n && at0 + j < x.length; j++) {
      const env = Math.min(1, j / (0.015 * SR), (n - j) / (0.03 * SR), (x.length - at0 - j) / (0.03 * SR));
      x[at0 + j] += hp((scribble[0][from + j] + scribble[1][from + j]) / 2) * g * env;
    }
    at0 += n + Math.round(gap * SR * (1 + 0.5 * (k % 2)));
    k++;
  }
  return { t0, x };
};
for (const [name, b0, b1, rel] of [
  ["writing to ask for money for the drains", 116.5, 122, -10],
  ["writing again", 128.8, 132, -10],
  ["the exam hall's pens", 284.3, 293.8, -22],
  ["the signature", 457, 463, -8],
] as const) {
  const { t0, x } = writing(b0, b1, b0 === 284.3 ? 0.01 : 0.08);
  fxAdd(name, t0, x, rel, 0.1);
}

// rain: a bed of noise and the drops on the glass
const rain = (dur: number, fadeIn: number, fadeOut: number) => {
  const lp = filt("lp", 5000);
  const hp = filt("hp", 500);
  const dropBp = filt("bp", 3200, 1.5);
  let drop = 0;
  return make(dur, (tt) => {
    if (rnd() > 0.9993) drop = 0.5 + 0.5 * Math.abs(rnd());
    drop *= 0.9965;
    const env = Math.min(1, tt / fadeIn, (dur - tt) / fadeOut);
    return (hp(lp(rnd())) * 0.5 + dropBp(rnd()) * drop * 1.5) * env;
  });
};
{
  const [t0, len] = span(B.rain, B.result + 4);
  fxAdd("rain on the window, London 1938", t0, rain(len, 0.6, tOf(4)), -12, -0.1);
  const [t1, len1] = span(B.school, B.kick2);
  fxAdd("rain at Baling", t1, rain(len1, 0.5, tOf(4)), -18, 0.1);
}

// doors: a low body, the wood, the latch
const thud = (f: number, knock: number) => {
  const bp = filt("bp", 450, 1.2);
  const hp = filt("hp", 3000);
  return make(0.45, (tt) => {
    const body = Math.sin(2 * Math.PI * (f - 20 * tt / 0.45) * tt) * Math.exp(-tt / 0.06) * Math.min(1, tt / 0.002);
    const wood = bp(rnd()) * Math.exp(-tt / 0.03) * knock;
    const latch = tt > 0.035 ? hp(rnd()) * Math.exp(-(tt - 0.035) / 0.006) * 0.5 : 0;
    return body + wood + latch;
  });
};
fxAdd("his case shut (the recall)", tOf(175.6), thud(110, 0.6), -9);
fxAdd("the car door", tOf(201), thud(85, 0.5), -12, 0.2);
fxAdd("the back door shut", tOf(273.5), thud(70, 1), -6);

// the telephone: a bell the hammer strikes 22 times a second, three rings (beats 180–182)
const bell = (burst: number) =>
  make(burst + 0.4, (tt) => {
    const a = tt < burst ? 0.35 + 0.65 * Math.exp(-(tt % (1 / 22)) / 0.015) : 0.35 * Math.exp(-(tt - burst) / 0.15);
    const v = Math.sin(2 * Math.PI * 1150 * tt) + 0.6 * Math.sin(2 * Math.PI * 2380 * tt + 1) + 0.35 * Math.sin(2 * Math.PI * 3610 * tt + 2) + 0.25 * Math.sin(2 * Math.PI * 1163 * tt);
    return v * a;
  });
for (const b of [B.phone, B.phone + 1, B.phone + 2]) fxAdd(`telephone bell (beat ${b})`, tOf(b), bell(tOf(0.5)), -10, 0.25);
{
  const bp = filt("bp", 1800, 1.1);
  fxAdd("he lifts the receiver", tOf(183.2), make(0.06, (tt) => bp(rnd()) * Math.exp(-tt / 0.006)), -20, 0.25);
}

// a car: the engine's low harmonics and the tyres on the road
const engine = (dur: number, speed: (tt: number) => number) => {
  const lp1 = filt("lp", 320);
  const lp2 = filt("lp", 320);
  const road = filt("lp", 700);
  let ph = 0;
  return make(dur, (tt) => {
    const v = speed(tt);
    ph += (26 + 24 * v) / SR;
    let s = 0;
    for (let h = 1; h <= 8; h++) s += Math.sin(2 * Math.PI * h * ph + h) / h;
    const env = Math.min(1, tt / 0.02, (dur - tt) / 0.03);
    return (lp2(lp1(s * (0.4 + 0.6 * v))) + road(rnd()) * 0.5 * v) * env;
  });
};
{
  // the night road: full speed, slowing after beat 196 to a stop on 200, the engine off at 200.6
  const [t0, len] = span(B.road, 200.6);
  fxAdd("the car on the night road", t0, engine(len, (tt) => Math.min(1, Math.max(0, 1 - (tt / P + B.road - 196) / 4)) * 0.9 + 0.1), -14);
  const [t1, len1] = span(B.drive, B.radio);
  fxAdd("polling day: he drives", t1, engine(len1, (tt) => 0.75 + 0.1 * Math.sin(tt * 0.9)), -9);
}

// a train: the whistle as it comes in, its chuffs slowing, the steam let off as it stops (beat 280)
{
  const bp = filt("bp", 1800, 1.2);
  const whistle = make(1.4, (tt) => {
    const on = tt < 1.0 ? Math.min(1, tt / 0.08) : Math.max(0, 1 - (tt - 1.0) / 0.35);
    const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * tt);
    const v = Math.sin(2 * Math.PI * 523 * vib * tt) + 0.8 * Math.sin(2 * Math.PI * 659 * vib * tt) + 0.6 * Math.sin(2 * Math.PI * 784 * vib * tt) + 0.25 * Math.sin(2 * Math.PI * 1046 * vib * tt);
    return (v * 0.6 + bp(rnd()) * 1.2) * on;
  });
  fxAdd("the train's whistle", tOf(B.train), whistle, -8, 0.3);
  for (const b of [276, 276.5, 277, 277.6, 278.3, 279.1]) {
    const f = filt("bp", 700, 0.8);
    fxAdd(`a chuff (beat ${b})`, tOf(b), make(0.3, (tt) => f(rnd()) * Math.min(1, tt / 0.01) * Math.exp(-tt / 0.1)), -16 - (b - 276) * 1.5, 0.3 - (b - 276) * 0.08);
  }
  const hp = filt("hp", 2500);
  fxAdd("the steam let off", tOf(280), make(1.6, (tt) => hp(rnd()) * Math.min(1, tt / 0.05) * Math.max(0, 1 - tt / 1.6) ** 1.5), -18);
}

// crickets for the nights at home (the back door, Razak's visit)
const crickets = (dur: number) =>
  make(dur, (tt) => {
    const chirp = (f: number, period: number, off: number) => {
      const p = (tt + off) % period;
      const pulse = p < 0.09 ? Math.max(0, Math.sin(Math.PI * ((p % 0.03) / 0.03))) : 0;
      return Math.sin(2 * Math.PI * f * tt) * pulse;
    };
    const env = Math.min(1, tt / 0.4, (dur - tt) / 0.3);
    return (chirp(4300, 0.62, 0) + 0.7 * chirp(4850, 0.71, 0.23) + 0.5 * chirp(3900, 0.83, 0.41)) * env;
  });
{
  const [t0, len] = span(B.rice, B.train);
  fxAdd("crickets: the back door", t0, crickets(len - 0.1), -26, -0.15);
  const [t1, len1] = span(B.razak, B.hall);
  fxAdd("crickets: Razak's visit", t1, crickets(len1 - 0.05), -26, -0.15);
}

// the radio: a distant voice (band-passed noise in syllables), its hiss and crackle; at beat 368
// the station goes off the air and only the hiss is left, dying away
{
  const bp1 = filt("bp", 900, 0.9);
  const bp2 = filt("bp", 1600, 1.1);
  const hiss = filt("hp", 2500);
  const crack = filt("bp", 2500, 0.7);
  const [t0, len] = span(B.radio, B.offAir + 3);
  const off = tOf(B.offAir - B.radio);
  let c = 0;
  fxAdd(
    "the radio, then off the air",
    t0,
    make(len, (tt) => {
      const syl = 0.5 + 0.5 * Math.sin(2 * Math.PI * (4.6 + 0.8 * Math.sin(tt * 0.7)) * tt);
      const phrase = Math.sin(2 * Math.PI * 0.21 * tt) > -0.5 ? 1 : 0.1;
      const voice = tt < off ? (bp1(rnd()) * 0.8 + bp2(rnd()) * 0.5) * syl * syl * phrase : 0;
      if (rnd() > 0.9994) c = Math.abs(rnd());
      c *= 0.99;
      const h = hiss(rnd()) * (tt < off ? 0.08 : 0.22 * Math.max(0, 1 - (tt - off) / tOf(3)));
      return (voice + h + crack(rnd()) * c * 0.6) * Math.min(1, tt / 0.03);
    }),
    -8,
    0.2,
  );
}

// ------------------------------------------------------------------ effects from the bank
type Meta = { from: number; to: number; file: string | null; align: number };
const manifest = JSON.parse(readFileSync("public/postcode/bank/manifest.json", "utf-8")) as { sfx: Record<string, Meta> };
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
// the camera flies out of the window towards the sea
hit("map_line_whoosh_03", tOf(B.through), 0.15);
// the two low points: the song falls into I′
hit("cutaway_sub_hit_02", tOf(B.quiet1), 0.22);
hit("cutaway_sub_hit_02", tOf(B.quiet2), 0.2);
// 51 of 52 seats light up
// (the bank's ticks run 2 s; the seats take 3.4 s, so a second tick sound takes over)
place("data_counter_tick_02", tOf(B.seats + 0.5), 2.0, 0.2);
place("data_counter_tick_01", tOf(B.seats + 0.5) + 2.0, tOf(7) - 2.0, 0.2);
// the counter: 558, the ticks through the roll, a pop on each of the last three days
const POPS = ["tech_glass_pop_01", "tech_glass_pop_02", "tech_glass_pop_03"];
hit("tech_glass_pop_03", tOf(B.days), 0.2);
place("data_counter_tick_01", tOf(B.roll), tOf(B.tick) - tOf(B.roll), 0.34);
for (let b = B.tick; b < B.day0; b++) hit(POPS[b % 3], tOf(b), 0.16 + 0.03 * (b - B.tick));
// day 0, the arrival at the lectern, the cut into the real film (he speaks): as the fourth version
hit("cutaway_sub_hit_03", tOf(B.day0), 0.3);
hit("map_line_whoosh_02", tOf(B.arrive), 0.16);
hit("cutaway_sub_hit_03", tOf(B.match), 0.3);
// the final drop and the title
hit("cutaway_sub_hit_01", tOf(B.drop), 0.5);
hit("map_line_whoosh_01", tOf(B.title), 0.2, 0.5);
// nothing of the effects before the cut may carry the archive's sound: they are all made here or CC0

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
writeFileSync(`${dir}/hits.json`, JSON.stringify({ bank: HITS, build: BUILD_HITS, life: SYN }));
rmSync(raw);
console.log(`${out}  ${(N / SR).toFixed(2)} s  input ${Number(m1.input_i).toFixed(1)} LUFS → −14 (${total >= 0 ? "+" : ""}${total.toFixed(1)} dB${limited ? ", limiter" : ""})  output ${m3.output_i} LUFS, ${m3.output_tp} dBTP`);
