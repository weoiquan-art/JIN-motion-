// Self-check for the Merdeka film (sixth version):
//   npm run check:merdeka                     → out/merdeka.mp4
//   npm run check:merdeka -- public/audio/merdeka.wav   (sound only)
//  [1] loudness and true peak (−14 LUFS, ≤ −1.5 dBTP)
//  [2] the song's beat in the film where it plays open: from the first frame to the cut into the
//      real film, but for its two kick-outs (beats 40–43, 72–75) and its silent bar (152–155);
//      after the last drop. The song plays once through, film bar n on song bar n (beat.ts
//      SONG_BARS), so there should be no splices; any there are, are checked as before
//  [3] the three drops: beat 44 (the college gate), 156 (the walk onto the stage), 256 (the crescent)
//  [4] the archive where the timeline puts it: nothing of it before the cut into the real film
//      (JIN: his voice must not be heard early), his first word 0.15 s after the cut (piece A),
//      then piece B: his third phrase, his last line, the cheer and the seven "Merdeka!" exactly
//      where 1957 put them (unbroken; how far each shout is from a beat)
//  [5] his voice over the music and the build (voice band 800 Hz–3 kHz)
//  [6] the build: the music and the build louder bar by bar, then silent from beat 252
//  [7] picture: each planned cut, each shout's punch and the drop show on their frames
//  [8] the sounds of his life (made in the mix script or CC0) against the music under them
// Stems from `npm run audio:merdeka` (public/merdeka/stems/, not committed).

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { FPS, P, SAMPLE_RATE as SR, SPLICES, tOf } from "../src/merdeka/beat.ts";
import { ARCHIVE } from "../src/merdeka/archive.ts";
import { B, CUES, DUCK, DURATION, filmOf, MUSIC, SHOUT_BEAT, SHOUT_T } from "../src/merdeka/timeline.ts";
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
const rmsDb = (x: Float32Array, a: number, b: number, skip?: (t: number) => boolean) => {
  let s = 0;
  let n = 0;
  const i0 = Math.max(0, Math.round(a * SR));
  const i1 = Math.min(x.length, Math.round(b * SR));
  for (let i = i0; i < i1; i++) {
    if (skip && skip(i / SR)) continue;
    s += x[i] * x[i];
    n++;
  }
  return 10 * Math.log10(s / Math.max(1, n) + 1e-14);
};
// normalised cross-correlation of a stretch of the original recording against a stem, around a film time
const findIn = (src: Float32Array, srcT: number, stem: Float32Array, filmT: number, len = 0.3, win = 0.06) => {
  const s0 = Math.round(srcT * SR);
  const n = Math.round(len * SR);
  const t0 = Math.round(filmT * SR);
  let ee = 0;
  for (let j = 0; j < n; j += 2) ee += src[s0 + j] ** 2;
  let best = -Infinity;
  let lag = 0;
  for (let d = -Math.round(win * SR); d <= Math.round(win * SR); d += 2) {
    let c = 0;
    let e2 = 0;
    for (let j = 0; j < n; j += 2) {
      c += src[s0 + j] * stem[t0 + d + j];
      e2 += stem[t0 + d + j] ** 2;
    }
    const r = c / Math.sqrt(ee * e2 + 1e-12);
    if (r > best) {
      best = r;
      lag = d;
    }
  }
  return { ms: (lag / SR) * 1000, r: best };
};

console.log(`\n${file}`);
if (video) {
  const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file]).toString());
  const v = probe.streams.find((s: { codec_type: string }) => s.codec_type === "video");
  console.log(`  video ${v.width}×${v.height} ${v.r_frame_rate}, ${v.nb_frames} frames (timeline ${DURATION})`);
  if (Number(v.nb_frames) !== DURATION) fail(`${v.nb_frames} frames`);
}
const dir = "public/merdeka/stems";
for (const s of ["music", "archive", "build", "sfx"]) if (!existsSync(`${dir}/${s}.wav`)) throw new Error("run npm run audio:merdeka first");
const music = decode(`${dir}/music.wav`);
const archive = decode(`${dir}/archive.wav`);
const build = decode(`${dir}/build.wav`);
const bed = music.map((v, i) => v + build[i]);

console.log("\n[1] 响度 / Loudness");
{
  const eb = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-map", "0:a:0", "-af", "ebur128=framelog=quiet:peak=true", "-f", "null", "-"], { encoding: "utf-8" }).stderr;
  const I = Number((eb.match(/I:\s+(-?[\d.]+) LUFS/) ?? [])[1]);
  const tp = Number((eb.match(/Peak:\s+(-?[\d.]+) dBFS/) ?? [])[1]);
  console.log(`  integrated ${fmt(I)} LUFS · true peak ${fmt(tp)} dBTP`);
  if (!(Math.abs(I + 14) <= 0.5)) fail(`loudness ${fmt(I)}`);
  if (!(tp <= -1.5)) fail(`true peak ${fmt(tp)}`);
}

// the song's low-pass cutoff at a film time (as the mix script interpolates MUSIC.filter)
const cutoffAt = (t: number) => {
  const K = MUSIC.filter;
  if (t <= K[0].t) return K[0].hz;
  for (let i = 1; i < K.length; i++) if (t <= K[i].t) return Math.exp(Math.log(K[i - 1].hz) + (Math.log(K[i].hz) - Math.log(K[i - 1].hz)) * ((t - K[i - 1].t) / Math.max(1e-9, K[i].t - K[i - 1].t)));
  return K[K.length - 1].hz;
};
const musicRatio = onsetRatio(music, SR);
console.log("\n[2] 歌的拍子 / The song's strong attacks vs. the film's beats (60/124 s), where it plays open");
for (const [name, b0, b1] of [
  ["the window to the lamp", 1, B.kick1],
  ["the gate to 1941", B.gate, B.black],
  ["1949 to the last days", B.exam, B.quiet],
  ["the walk to the cut", B.walk, B.match - 1],
  ["after the last drop", B.drop, B.end - 4],
] as const) {
  const offs: number[] = [];
  for (let b = b0; b < b1; b += 0.5) {
    const a = attackNear(musicRatio, tOf(b) * 1000, 30);
    // the song is a squashed rip: its kicks' clicks are 8–13 dB attacks, not the 12+ of a clean file
    if (a.db >= 8) offs.push(a.ms - tOf(b) * 1000);
  }
  offs.sort((p, q) => p - q);
  const med = offs[Math.floor(offs.length / 2)];
  console.log(`  ${name.padEnd(20)} beats ${b0}–${b1}: ${offs.length} attacks, median ${sgn(med)} ms, 10–90 % ${sgn(offs[Math.floor(offs.length * 0.1)])} … ${sgn(offs[Math.floor(offs.length * 0.9)])} ms`);
  if (!(Math.abs(med) <= 8)) fail(`song off the film's beat ${name}`);
}
console.log(SPLICES.length ? "  splices (the song's hit on the bar line after each; a 6 ms crossfade ends 2 ms before it):" : "  splices: none (the song plays once through, bar for bar)");
for (const b of SPLICES) {
  const t = tOf(b);
  const hz = cutoffAt(t);
  const mmss = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  if (hz < 18000) {
    console.log(`    beat ${String(b).padStart(3)}  ${t.toFixed(2).padStart(6)} s (${mmss})  under a ${Math.round(hz)} Hz low-pass: not measurable`);
    continue;
  }
  const a = attackNear(musicRatio, t * 1000, 30);
  console.log(`    beat ${String(b).padStart(3)}  ${t.toFixed(2).padStart(6)} s (${mmss})  hit ${sgn(a.ms - t * 1000)} ms (${fmt(a.db)} dB)`);
  if (Math.abs(a.ms - t * 1000) > 10 || a.db < 8) fail(`splice at beat ${b}: no hit on the bar line`);
}

console.log("\n[3] Drop / The three drops");
for (const b of [B.gate, B.walk, B.drop]) {
  const a = attackNear(musicRatio, tOf(b) * 1000, 40);
  console.log(`  beat ${b} at ${fmt(tOf(b), 3)} s: the song's hit ${sgn(a.ms - tOf(b) * 1000)} ms (${fmt(a.db)} dB)`);
  if (Math.abs(a.ms - tOf(b) * 1000) > 10) fail(`drop on beat ${b} off by ${fmt(a.ms - tOf(b) * 1000)} ms`);
}

console.log("\n[4] 档案的位置 / The archive where the timeline puts it");
{
  // the original recording, matched against the film's archive stem (normalised cross-
  // correlation): onset detection is no use here, the crowd's own "Merdeka!" has pitch too
  const src = decode(`public/${ARCHIVE.file}`);
  // nothing of the archive before the cut into the real film
  const before = rmsDb(archive, 0, tOf(B.match));
  console.log(`  archive stem before the cut (beats 0–${B.match}): ${fmt(before)} dB`);
  if (before > -90) fail("archive sound before the cut");
  // piece A: his first word just after the cut
  const rd = findIn(src, ARCHIVE.readA.voice, archive, tOf(B.match) + (ARCHIVE.readA.voice - ARCHIVE.readA.from), 0.4);
  console.log(`  his first word ${fmt((ARCHIVE.readA.voice - ARCHIVE.readA.from) * 1000, 0)} ms after the cut (piece A): ${sgn(rd.ms, 2)} ms (match ${fmt(rd.r, 3)})`);
  if (!(Math.abs(rd.ms) <= 1) || rd.r < 0.9) fail("his first word is not where the cut needs it");
  // piece B, unbroken from his third phrase to the seventh answer
  const marks: [string, number][] = [
    ["his third phrase", ARCHIVE.readB.voice],
    ["his last line", ARCHIVE.lastLine.from],
    ["the first cheer", ARCHIVE.cheer],
    ...ARCHIVE.shouts.map((t, k) => [`shout ${k + 1}`, t] as [string, number]),
    ["the seventh answer", ARCHIVE.seventhAnswer],
  ];
  for (const [name, t] of marks) {
    const m = findIn(src, t, archive, filmOf(t));
    const fb = filmOf(t) / P;
    const k = ARCHIVE.shouts.indexOf(t as (typeof ARCHIVE.shouts)[number]);
    const beatNote = k >= 0 ? `  beat ${fmt(SHOUT_BEAT[k], 2)}, ${sgn((fb - Math.round(fb)) * P * 1000, 0)} ms from beat ${Math.round(fb)}` : `  beat ${fmt(fb, 2)}`;
    console.log(`  ${name.padEnd(18)} archive ${fmt(t, 2)} s → film ${fmt(filmOf(t), 3)} s: ${sgn(m.ms, 2)} ms (match ${fmt(m.r, 3)})${beatNote}`);
    if (!(Math.abs(m.ms) <= 1) || m.r < 0.9) fail(`${name} moved (${fmt(m.ms, 2)} ms, match ${fmt(m.r, 3)})`);
  }
  // unbroken: the gaps between the shouts are the original ones
  const gaps = SHOUT_T.slice(1).map((t, k) => t - SHOUT_T[k]);
  const orig = ARCHIVE.shouts.slice(1).map((t, k) => t - ARCHIVE.shouts[k]);
  const worst = Math.max(...gaps.map((g, k) => Math.abs(g - orig[k])));
  console.log(`  gaps between the shouts: ${gaps.map((g) => fmt(g, 2)).join(", ")} s (as recorded; largest change ${fmt(worst * 1000, 1)} ms)`);
  if (worst > 0.001) fail("the shouts' spacing was changed");
  const drop = filmOf(ARCHIVE.seventhAnswer) - tOf(B.drop);
  console.log(`  the seventh answer vs. the drop: ${sgn(drop * 1000, 1)} ms`);
  if (Math.abs(drop) > 0.01) fail("the seventh answer is not on the drop");
}

console.log("\n[5] 人声清楚 / His voice band over the music and the build (800 Hz–3 kHz)");
{
  const band = (x: Float32Array) => {
    const lo = biquad(x, 800, "lp");
    const hi = biquad(x, 3000, "hp");
    return x.map((v, i) => v - lo[i] - hi[i]);
  };
  const vb = band(archive);
  const mb = band(bed);
  const a0 = tOf(B.match) + (ARCHIVE.readA.voice - ARCHIVE.readA.from);
  const spans: [string, number, number][] = [
    ["reading A", a0, a0 + (ARCHIVE.readA.voiceEnd - ARCHIVE.readA.voice)],
    ["reading B", filmOf(ARCHIVE.readB.voice), filmOf(ARCHIVE.lastLine.to)],
    ...SHOUT_T.map((t, k) => [`shout ${k + 1}`, t, t + 1.0] as [string, number, number]),
  ];
  let worst = Infinity;
  for (const [name, a, b] of spans) {
    const d = rmsDb(vb, a, b) - rmsDb(mb, a, b);
    worst = Math.min(worst, d);
    console.log(`  ${name.padEnd(10)} ${sgn(d)} dB`);
  }
  if (worst < 12) fail(`voice only ${fmt(worst)} dB over the music`);
}

console.log("\n[6] 蓄力 / The build: music + build per bar (outside the ducks), then the silence");
{
  const inDuck = (t: number) => SHOUT_T.some((T) => t > T - DUCK.before && t < T + DUCK.hold + DUCK.release);
  const bars: number[] = [];
  const row: string[] = [];
  for (let b = B.cheer; b < B.mute; b += 4) {
    const v = rmsDb(bed, tOf(b), tOf(b + 4), inDuck);
    bars.push(v);
    row.push(`${b}: ${fmt(v)}`);
  }
  console.log(`  dB  ${row.join("  ")}`);
  const rises = bars.slice(1).filter((v, i) => v > bars[i] - 0.3).length;
  console.log(`  ${rises}/${bars.length - 1} bars at least as loud as the one before; last vs. first ${sgn(bars[bars.length - 1] - bars[0])} dB`);
  if (bars[bars.length - 1] - bars[0] < 6) fail("the build does not grow");
  const m = rmsDb(bed, tOf(B.mute) + 0.03, tOf(B.drop) - 0.01);
  const a = rmsDb(archive, tOf(B.mute) + 0.03, tOf(B.drop) - 0.01);
  console.log(`  beats ${B.mute}–${B.drop}: music + build ${fmt(m)} dB, archive ${fmt(a)} dB (${sgn(a - m)} dB)`);
  if (a - m < 40) fail("the music is not silent before the drop");
}

if (video) {
  console.log("\n[7] 画面 / Each cut, each shout's punch and the drop on its frame");
  const W = 180; // 9,489 frames at 270×480 would be 1.2 GB of raw pixels, over the 1 GiB buffer
  const H = 320;
  const frames = run("ffmpeg", ["-v", "error", "-i", file, "-map", "0:v:0", "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"]);
  const count = Math.floor(frames.length / (W * H));
  const diff = new Float32Array(count);
  for (let f = 1; f < count; f++) {
    let s = 0;
    for (let j = 0; j < W * H; j++) s += Math.abs(frames[f * W * H + j] - frames[(f - 1) * W * H + j]);
    diff[f] = s / (W * H);
  }
  for (const c of CUES) {
    if (c.kind === "text" || c.kind === "move") continue;
    let bk = NaN;
    let bv = 0;
    for (let k = c.frame - 2; k <= c.frame + 2; k++) if (k > 0 && k < count && diff[k] > bv && diff[k] >= 1.6 * diff[k - 1]) {
      bv = diff[k];
      bk = k;
    }
    const ms = (c.frame / FPS - tOf(c.beat)) * 1000;
    console.log(`  beat ${fmt(c.beat, 2).padStart(6)}  frame ${String(c.frame).padStart(4)} (${sgn(ms, 0)} ms)  seen ${Number.isFinite(bk) ? sgn(bk - c.frame, 0) + " 帧" : "—"}  Δ${fmt(bv)}  ${c.what}`);
    if (!(Math.abs(bk - c.frame) <= 1)) fail(`"${c.what}" not seen on its frame`);
  }
}
console.log("\n[8] 生平段的声音 / The sounds of his life against the music under them (RMS over each sound's span)");
{
  const sfx = decode(`${dir}/sfx.wav`);
  const life = (JSON.parse(readFileSync(`${dir}/hits.json`, "utf-8")) as { life: { name: string; t: number; dur: number; rel: number }[] }).life;
  for (const e of life) {
    const a = Math.max(0, e.t);
    const d = rmsDb(sfx, a, a + e.dur) - rmsDb(music, a, a + e.dur);
    console.log(`  beat ${fmt(a / P, 1).padStart(5)}  ${sgn(d)} dB  ${e.name}`);
  }
  console.log("  (a sound above the music, or within a few dB of it in its own band, should be heard; nobody has listened)");
}
console.log(problems ? `\n${problems} 个问题。` : "\n全部通过。");
process.exitCode = problems ? 1 : 0;
