// Mixes the Merdeka soundtrack into public/audio/merdeka.wav (not committed: a commercial
// song and archive sound).
//   · the song (public/merdeka/song.mp3, JIN's "remotion歌"): film beats 0–16 from song beat
//     152, then from song beat 200 (one chorus phrase later, same place in the phrase), 10 ms
//     crossfade at the join; +17 dB (the file is a quiet rip, −33 LUFS); low-passed under the
//     archive as src/merdeka/timeline.ts MUSIC.filter says (two biquads, 24 dB/octave), dry
//     when the filter is open;
//   · the archive's own sound (public/merdeka/archive.mp4): his last line and the seven
//     "Merdeka!" with the crowd's answers, placed piece by piece (ARCHIVE_AUDIO), 50 ms
//     crossfades inside the crowd's roar; the seventh answer fades under the drop;
//   · a few effects from JIN's bank (public/postcode/bank/sfx): whooshes on the drawing's
//     whips and the title, a soft sub hit on the match cut, a sub hit on the drop — each
//     placed so its attack (scripts/postcode/onset.ts) is on the exact beat;
// then −14 LUFS with ffmpeg's loudnorm (linear; a limiter first if the peaks need it).
// Stems (music, archive, sfx) and hits.json go to public/merdeka/stems/ for the self-check.
//   npm run audio:merdeka

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { B as BEAT_DATA } from "../src/merdeka/timeline.ts";
import { SAMPLE_RATE as SR, sampleAt, tOf } from "../src/merdeka/beat.ts";
import { ARCHIVE } from "../src/merdeka/archive.ts";
import { ARCHIVE_AUDIO, DURATION, MUSIC, ROAR_FADE } from "../src/merdeka/timeline.ts";
import { mainAttack } from "./postcode/onset.ts";

const FPS = 30;
const N = Math.round((DURATION / FPS) * SR);
type Bus = [Float32Array, Float32Array];
const bus = (): Bus => [new Float32Array(N), new Float32Array(N)];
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

// ------------------------------------------------------------------ the song
const SONG_GAIN = 10 ** (17 / 20);
const song = load(`public/${MUSIC.file}`);
const music = bus();
const XFM = Math.round(0.01 * SR);
MUSIC.segments.forEach((seg, si) => {
  const d0 = sampleAt(seg.filmFrom);
  const d1 = Math.min(N, sampleAt(seg.filmTo));
  const s0 = sampleAt(seg.songFrom);
  for (let d = d0 - (si > 0 ? XFM : 0); d < d1 + (si < MUSIC.segments.length - 1 ? XFM : 0); d++) {
    if (d < 0 || d >= N) continue;
    const s = s0 + (d - d0);
    if (s < 0 || s >= song[0].length) continue;
    let w = 1;
    if (si > 0 && d < d0 + XFM) w = Math.sin((Math.PI / 2) * ((d - (d0 - XFM)) / (2 * XFM)));
    if (si < MUSIC.segments.length - 1 && d >= d1 - XFM) w = Math.min(w, Math.cos((Math.PI / 2) * ((d - (d1 - XFM)) / (2 * XFM))));
    music[0][d] += song[0][s] * w * SONG_GAIN;
    music[1][d] += song[1][s] * w * SONG_GAIN;
  }
});
// the filter / gain automation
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
      if (k.hz < 18000) {
        const w0 = (2 * Math.PI * k.hz) / SR;
        const c = Math.cos(w0);
        const al = Math.sin(w0) / (2 * Math.SQRT1_2);
        const a0 = 1 + al;
        co = [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, (-2 * c) / a0, (1 - al) / a0];
      } else co = [];
    }
    const g = 10 ** (keyAt(i / SR).db / 20);
    for (let ch = 0; ch < 2; ch++) {
      const x = music[ch][i];
      let y = x;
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
      y = co.length ? y2 : x;
      music[ch][i] = y * g;
    }
  }
}

// ------------------------------------------------------------------ the archive's sound
const ARCH_GAIN = 10 ** (6 / 20);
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
    if (p.id === "shout7") {
      const t = d / SR;
      if (t > ROAR_FADE.from) w *= Math.max(0, 1 - (t - ROAR_FADE.from) / (ROAR_FADE.to - ROAR_FADE.from)) ** 1.5;
    }
    archive[0][d] += arch[0][s0 + i] * w * ARCH_GAIN;
    archive[1][d] += arch[1][s0 + i] * w * ARCH_GAIN;
  }
}

// ------------------------------------------------------------------ effects from the bank
type Meta = { from: number; to: number; file: string | null; align: number };
const manifest = JSON.parse(readFileSync("public/postcode/bank/manifest.json", "utf-8")) as { sfx: Record<string, Meta> };
const fx = bus();
const HITS: { t: number; name: string; gain: number }[] = [];
const hit = (name: string, t: number, gain: number, to?: number) => {
  const m = manifest.sfx[name];
  const src = load(`public/postcode/bank/sfx/${m.file}`);
  const a = Math.round(m.from * SR);
  const b = Math.min(src[0].length, Math.round((to ?? m.to) * SR));
  const mid = new Float32Array(b - a).map((_, i) => (src[0][a + i] + src[1][a + i]) / 2);
  const att = mainAttack(mid, SR);
  if (att === null) throw new Error(`${name} has no attack`);
  const d0 = sampleAt(t) - att;
  for (let i = 0; i < b - a; i++) {
    const d = d0 + i;
    if (d < 0 || d >= N) continue;
    const env = Math.min(1, i / (0.003 * SR), (b - a - i) / (0.02 * SR));
    fx[0][d] += src[0][a + i] * gain * env;
    fx[1][d] += src[1][a + i] * gain * env;
  }
  HITS.push({ t, name, gain });
};
hit("map_line_whoosh_01", tOf(BEAT_DATA.whip1), 0.22, 0.5);
hit("map_line_whoosh_01", tOf(BEAT_DATA.whip2), 0.26, 0.5);
hit("cutaway_sub_hit_03", tOf(BEAT_DATA.match), 0.3);
hit("cutaway_sub_hit_01", tOf(BEAT_DATA.drop), 0.45);
hit("map_line_whoosh_01", tOf(BEAT_DATA.title), 0.2, 0.5);

// ------------------------------------------------------------------ mix and loudness
const L = new Float32Array(N);
const R = new Float32Array(N);
for (let i = 0; i < N; i++) {
  L[i] = music[0][i] + archive[0][i] + fx[0][i];
  R[i] = music[1][i] + archive[1][i] + fx[1][i];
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
const g = 10 ** (total / 20);
writeWav(`${dir}/music.wav`, music[0], music[1], g);
writeWav(`${dir}/archive.wav`, archive[0], archive[1], g);
writeWav(`${dir}/sfx.wav`, fx[0], fx[1], g);
writeFileSync(`${dir}/hits.json`, JSON.stringify(HITS));
rmSync(raw);
console.log(`${out}  ${(N / SR).toFixed(2)} s  input ${Number(m1.input_i).toFixed(1)} LUFS → −14 (${total >= 0 ? "+" : ""}${total.toFixed(1)} dB${limited ? ", limiter" : ""})  output ${m3.output_i} LUFS, ${m3.output_tp} dBTP`);
