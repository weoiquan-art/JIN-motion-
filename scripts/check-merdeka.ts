// Self-check for the Merdeka film:
//   npm run check:merdeka                     → out/merdeka.mp4
//   npm run check:merdeka -- public/audio/merdeka.wav   (sound only)
//  [1] loudness and true peak (−14 LUFS, ≤ −1.5 dBTP)
//  [2] the song's beat in the film (both pieces of the song, across the jump at beat 16)
//  [3] the two drops: beat 4 (the lights) and beat 72 (the last one)
//  [4] the seven "Merdeka!": where his voice starts (harmonics in the archive stem) vs. the beat
//  [5] the voice over the music: voice band (800 Hz–3 kHz) of the archive vs. the music
//  [6] the seventh shout alone: the music in beats 68–72 vs. the archive
//  [7] picture: each planned cut and each shout's punch shows on its frame
// Stems from `npm run audio:merdeka` (public/merdeka/stems/, not committed).

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { FPS, P, SAMPLE_RATE as SR, tOf } from "../src/merdeka/beat.ts";
import { ARCHIVE } from "../src/merdeka/archive.ts";
import { B, CUES, DURATION } from "../src/merdeka/timeline.ts";
import { onsetRatio } from "./postcode/onset.ts";

const file = process.argv[2] ?? "out/merdeka.mp4";
const video = file.endsWith(".mp4");
const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { maxBuffer: 1 << 30 });
const fmt = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const sgn = (x: number, d = 1) => (Number.isFinite(x) ? `${x >= 0 ? "+" : ""}${x.toFixed(d)}` : "—");
let problems = 0;
const fail = (m: string) => {
  problems++;
  console.log(`  ✗ ${m}`);
};
const decode = (f: string) => {
  const b = run("ffmpeg", ["-v", "error", "-i", f, "-map", "0:a:0", "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SR), "-"]);
  const all = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const n = all.length / 2;
  const M = new Float32Array(n);
  for (let i = 0; i < n; i++) M[i] = (all[2 * i] + all[2 * i + 1]) / 2;
  return M;
};
const attackNear = (ratio: (i: number) => number, tMs: number, win = 40) => {
  let best = -Infinity;
  let bi = -1;
  for (let i = Math.round(((tMs - win) / 1000) * SR); i <= Math.round(((tMs + win) / 1000) * SR); i += 6) {
    const r = ratio(i);
    if (r > best) {
      best = r;
      bi = i;
    }
  }
  return { ms: (bi / SR) * 1000, db: best };
};
const biquad = (x: Float32Array, fc: number, kind: "lp" | "hp") => {
  let y = x;
  for (const q of [0.5412, 1.3066]) {
    const w0 = (2 * Math.PI * fc) / SR;
    const c = Math.cos(w0);
    const al = Math.sin(w0) / (2 * q);
    const [b0, b1, b2] = kind === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    const [a0, a1, a2] = [1 + al, -2 * c, 1 - al];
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
const rmsDb = (x: Float32Array, a: number, b: number) => {
  let s = 0;
  const i0 = Math.max(0, Math.round(a * SR));
  const i1 = Math.min(x.length, Math.round(b * SR));
  for (let i = i0; i < i1; i++) s += x[i] * x[i];
  return 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-14);
};

console.log(`\n${file}`);
if (video) {
  const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file]).toString());
  const v = probe.streams.find((s: { codec_type: string }) => s.codec_type === "video");
  console.log(`  video ${v.width}×${v.height} ${v.r_frame_rate}, ${v.nb_frames} frames (timeline ${DURATION})`);
  if (Number(v.nb_frames) !== DURATION) fail(`${v.nb_frames} frames`);
}
const dir = "public/merdeka/stems";
for (const s of ["music", "archive", "sfx"]) if (!existsSync(`${dir}/${s}.wav`)) throw new Error("run npm run audio:merdeka first");
const mix = decode(file);
const music = decode(`${dir}/music.wav`);
const archive = decode(`${dir}/archive.wav`);

console.log("\n[1] 响度 / Loudness");
{
  const eb = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-map", "0:a:0", "-af", "ebur128=framelog=quiet:peak=true", "-f", "null", "-"], { encoding: "utf-8" }).stderr;
  const I = Number((eb.match(/I:\s+(-?[\d.]+) LUFS/) ?? [])[1]);
  const tp = Number((eb.match(/Peak:\s+(-?[\d.]+) dBFS/) ?? [])[1]);
  console.log(`  integrated ${fmt(I)} LUFS · true peak ${fmt(tp)} dBTP`);
  if (!(Math.abs(I + 14) <= 0.5)) fail(`loudness ${fmt(I)}`);
  if (!(tp <= -1.5)) fail(`true peak ${fmt(tp)}`);
}

const musicRatio = onsetRatio(music, SR);
console.log("\n[2] 歌的拍子 / The song's strong attacks vs. the film's beats (60/124 s)");
for (const [name, b0, b1] of [["before the jump", 4, 12], ["after the jump", 72, 102]] as const) {
  const offs: number[] = [];
  for (let b = b0; b < b1; b += 0.5) {
    const a = attackNear(musicRatio, tOf(b) * 1000, 30);
    // the song is a squashed rip: its kicks' clicks are 8–13 dB attacks, not the 12+ of a clean file
    if (a.db >= 8) offs.push(a.ms - tOf(b) * 1000);
  }
  offs.sort((p, q) => p - q);
  const med = offs[Math.floor(offs.length / 2)];
  console.log(`  ${name}: ${offs.length} attacks, median ${sgn(med)} ms, 10–90 % ${sgn(offs[Math.floor(offs.length * 0.1)])} … ${sgn(offs[Math.floor(offs.length * 0.9)])} ms`);
  if (!(Math.abs(med) <= 8)) fail(`song off the film's beat ${name}`);
}

console.log("\n[3] Drop / The two drops");
for (const b of [B.lightsOn, B.drop]) {
  const a = attackNear(musicRatio, tOf(b) * 1000, 40);
  console.log(`  beat ${b} at ${fmt(tOf(b), 3)} s: the song's hit ${sgn(a.ms - tOf(b) * 1000)} ms (${fmt(a.db)} dB)`);
  if (Math.abs(a.ms - tOf(b) * 1000) > 10) fail(`drop on beat ${b} off by ${fmt(a.ms - tOf(b) * 1000)} ms`);
}

console.log("\n[4] 七声 Merdeka / Where his voice starts vs. its beat");
{
  const y = biquad(biquad(archive, 70, "hp"), 1000, "lp");
  const win = Math.round(0.04 * SR);
  const harm = (i: number) => {
    let e = 0;
    for (let j = 0; j < win; j++) e += y[i + j] * y[i + j];
    if (e <= 1e-12) return 0;
    let best = 0;
    for (let lag = Math.round(SR / 450); lag <= Math.round(SR / 90); lag++) {
      let c = 0;
      for (let j = 0; j < win - lag; j += 2) c += y[i + j] * y[i + j + lag];
      best = Math.max(best, (2 * c) / e);
    }
    return best;
  };
  void harm;
  // The archive's own sound, 300 ms from each measured onset (spectrograms, src/merdeka/
  // archive.ts), matched against the film's archive stem within ±60 ms of the beat
  // (normalised cross-correlation): where it matches best is where his voice landed. Onset
  // detection is no use here, the crowd's own "Merdeka!" has pitch too.
  const src = decode(`public/${ARCHIVE.file}`);
  B.shouts.forEach((b, k) => {
    const s0 = Math.round(ARCHIVE.shouts[k] * SR);
    const len = Math.round(0.3 * SR);
    const t0 = Math.round(tOf(b) * SR);
    let ee = 0;
    for (let j = 0; j < len; j += 2) ee += src[s0 + j] ** 2;
    let best = -Infinity;
    let lag = 0;
    for (let d = -Math.round(0.06 * SR); d <= Math.round(0.06 * SR); d += 2) {
      let c = 0;
      let e2 = 0;
      for (let j = 0; j < len; j += 2) {
        c += src[s0 + j] * archive[t0 + d + j];
        e2 += archive[t0 + d + j] ** 2;
      }
      const r = c / Math.sqrt(ee * e2 + 1e-12);
      if (r > best) {
        best = r;
        lag = d;
      }
    }
    const err = (lag / SR) * 1000;
    console.log(`  ${k + 1}  beat ${b}  ${fmt(tOf(b), 3)} s  his voice ${sgn(err, 2)} ms from the beat  (match ${fmt(best, 3)})`);
    if (!(Math.abs(err) <= 1) || best < 0.9) fail(`shout ${k + 1} ${fmt(err, 2)} ms from its beat (match ${fmt(best, 3)})`);
  });
}

console.log("\n[5] 人声清楚 / His voice band over the music (800 Hz–3 kHz)");
{
  const band = (x: Float32Array) => {
    const lo = biquad(x, 800, "lp");
    const hi = biquad(x, 3000, "hp");
    return x.map((v, i) => v - lo[i] - hi[i]);
  };
  const vb = band(archive);
  const mb = band(music);
  const spans: [string, number, number][] = [["proclamation", tOf(B.match) + 1.4, tOf(27)], ...B.shouts.map((b, k) => [`shout ${k + 1}`, tOf(b), tOf(b) + 1.0] as [string, number, number])];
  let worst = Infinity;
  for (const [name, a, b] of spans) {
    const d = rmsDb(vb, a, b) - rmsDb(mb, a, b);
    worst = Math.min(worst, d);
    console.log(`  ${name.padEnd(13)} ${sgn(d)} dB`);
  }
  if (worst < 12) fail(`voice only ${fmt(worst)} dB over the music`);
}

console.log("\n[6] 第七声 / The seventh shout in the song's silent bar");
{
  // only the quiet half: in beats 70–72 the song builds into the drop under the crowd's answer
  const m = rmsDb(music, tOf(68), tOf(70));
  const a = rmsDb(archive, tOf(68), tOf(70));
  console.log(`  beats 68–70: music ${fmt(m)} dB, archive ${fmt(a)} dB (${sgn(a - m)} dB)`);
  if (a - m < 15) fail("the music is not out of the way of the seventh shout");
}

if (video) {
  console.log("\n[7] 画面 / Each cut and each shout's punch on its frame");
  const W = 270;
  const H = 480;
  const frames = run("ffmpeg", ["-v", "error", "-i", file, "-map", "0:v:0", "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"]);
  const count = Math.floor(frames.length / (W * H));
  const diff = new Float32Array(count);
  for (let f = 1; f < count; f++) {
    let s = 0;
    for (let j = 0; j < W * H; j++) s += Math.abs(frames[f * W * H + j] - frames[(f - 1) * W * H + j]);
    diff[f] = s / (W * H);
  }
  for (const c of CUES) {
    if (c.kind === "text") continue;
    let bk = NaN;
    let bv = 0;
    for (let k = c.frame - 2; k <= c.frame + 2; k++) if (k > 0 && k < count && diff[k] > bv && diff[k] >= 1.6 * diff[k - 1]) {
      bv = diff[k];
      bk = k;
    }
    const ms = (c.frame / FPS - tOf(c.beat)) * 1000;
    console.log(`  beat ${String(c.beat).padStart(3)}  frame ${String(c.frame).padStart(4)} (${sgn(ms, 0)} ms from the beat)  seen ${Number.isFinite(bk) ? sgn(bk - c.frame, 0) + " 帧" : "—"}  Δ${fmt(bv)}  ${c.what}`);
    if (!(Math.abs(bk - c.frame) <= 1)) fail(`"${c.what}" not seen on its frame`);
  }
}
void P;
console.log(problems ? `\n${problems} 个问题。` : "\n全部通过。");
process.exitCode = problems ? 1 : 0;
