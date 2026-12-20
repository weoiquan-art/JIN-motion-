// Self-check for the Merdeka film (seventh version, the new song):
//   npm run check:merdeka                     → out/merdeka.mp4
//   npm run check:merdeka -- public/audio/merdeka.wav   (sound only)
//  [1] loudness and true peak (−14 LUFS, ≤ −1.5 dBTP)
//  [2] the song's beat in the film where it plays open: from the first frame to the war's black
//      (beat 62), the chorus to day 0, day 0 to the cut, after the last drop. The song plays once
//      through from its first hit, no splices (beat.ts: its beats measured, anchors in between)
//  [3] the song's three big hits: beat 64 (its chorus, out of the black: the exam), 128 (its first
//      drop: day 0), 228 (the last drop: the crescent)
//  [4] the archive where the timeline puts it: nothing of it before the cut into the real film
//      (JIN: his voice must not be heard early); piece A: his first word 0.15 s after the cut, his
//      second and third phrases; piece B (0.25 s of the pause before it left out): his last line,
//      the cheer and the seven "Merdeka!" exactly where 1957 put them (unbroken; how far each
//      shout is from a beat)
//  [5] his voice over the music and the build (voice band 800 Hz–3 kHz)
//  [6] the build: the music and the build louder bar by bar from the first bar line after the
//      cheer, then silent from beat 224 (the song's own stop bar)
//  [7] picture: each planned cut, each shout's punch and the drop show on their frames
//  [8] the sounds of his life (made in the mix script or CC0) against the music under them
// Stems from `npm run audio:merdeka` (public/merdeka/stems/, not committed).

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { beatAt, BPM, FPS, SAMPLE_RATE as SR, tOf } from "../src/merdeka/beat.ts";
import { ARCHIVE } from "../src/merdeka/archive.ts";
import { B, CUES, DUCK, DURATION, filmOf, filmOfA, SHOUT_BEAT, SHOUT_T, TRIM } from "../src/merdeka/timeline.ts";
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

const musicRatio = onsetRatio(music, SR);
console.log(`\n[2] 歌的拍子 / The song's strong attacks vs. the film's beats (${BPM.toFixed(2)} BPM, the intro a little slower), where it plays open`);
for (const [name, b0, b1] of [
  ["the window to the war", 1, B.black],
  ["the chorus to day 0", B.exam, B.day0],
  ["day 0 to the cut", B.day0, B.match],
  ["after the last drop", B.drop, B.end - 4],
] as const) {
  const offs: number[] = [];
  for (let b = b0; b < b1; b += 0.5) {
    const a = attackNear(musicRatio, tOf(b) * 1000, 30);
    // the song is mastered loud (−8.6 LUFS): outside its first drop few attacks reach 8 dB, so 6
    if (a.db >= 6) offs.push(a.ms - tOf(b) * 1000);
  }
  offs.sort((p, q) => p - q);
  const med = offs[Math.floor(offs.length / 2)];
  console.log(`  ${name.padEnd(20)} beats ${b0}–${b1}: ${offs.length} attacks, median ${sgn(med)} ms, 10–90 % ${sgn(offs[Math.floor(offs.length * 0.1)])} … ${sgn(offs[Math.floor(offs.length * 0.9)])} ms`);
  if (!(Math.abs(med) <= 8)) fail(`song off the film's beat ${name}`);
}
console.log("  splices: none (the song plays once through from its first hit)");

console.log("\n[3] Drop / The song's three big hits: its chorus out of the black, its first drop, the last drop");
for (const b of [B.exam, B.day0, B.drop]) {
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
  // the rest of piece A (his second and third phrases), then piece B unbroken from his last line
  // to the seventh answer
  console.log(`  between the pieces, in the pause before his last line: ${fmt(TRIM * 1000, 0)} ms of the archive left out`);
  const marks: [string, number, (t: number) => number][] = [
    ["his second phrase", ARCHIVE.phrases[1][0], filmOfA],
    ["his third phrase", ARCHIVE.phrases[2][0], filmOfA],
    ["his last line", ARCHIVE.lastLine.from, filmOf],
    ["the first cheer", ARCHIVE.cheer, filmOf],
    ...ARCHIVE.shouts.map((t, k) => [`shout ${k + 1}`, t, filmOf] as [string, number, (t: number) => number]),
    ["the seventh answer", ARCHIVE.seventhAnswer, filmOf],
  ];
  for (const [name, t, film] of marks) {
    const m = findIn(src, t, archive, film(t));
    const fb = beatAt(film(t));
    const k = ARCHIVE.shouts.indexOf(t as (typeof ARCHIVE.shouts)[number]);
    const beatNote = k >= 0 ? `  beat ${fmt(SHOUT_BEAT[k], 2)}, ${sgn((film(t) - tOf(Math.round(fb))) * 1000, 0)} ms from beat ${Math.round(fb)}` : `  beat ${fmt(fb, 2)}`;
    console.log(`  ${name.padEnd(18)} archive ${fmt(t, 2)} s → film ${fmt(film(t), 3)} s: ${sgn(m.ms, 2)} ms (match ${fmt(m.r, 3)})${beatNote}`);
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
  // a real band-pass: 800 Hz high-pass, then 3 kHz low-pass (each 24 dB/octave). Up to the sixth
  // version this was x − LP800(x) − HP3000(x), which does not cancel (the phases differ): it let
  // 400 Hz through at +2 dB, 200 Hz at −4, 8 kHz at −1 (2026-12-20, measured on tones), so it
  // measured nearly the whole spectrum but the deep bass
  const band = (x: Float32Array) => biquad(biquad(x, 800, "hp"), 3000, "lp");
  const vb = band(archive);
  const mb = band(bed);
  const a0 = tOf(B.match) + (ARCHIVE.readA.voice - ARCHIVE.readA.from);
  const spans: [string, number, number][] = [
    ["reading A", a0, a0 + (ARCHIVE.readA.voiceEnd - ARCHIVE.readA.voice)],
    ["last line", filmOf(ARCHIVE.readB.voice), filmOf(ARCHIVE.lastLine.to)],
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
  for (let b = Math.ceil(B.cheer / 4) * 4; b < B.mute; b += 4) {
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
    console.log(`  beat ${fmt(beatAt(a), 1).padStart(5)}  ${sgn(d)} dB  ${e.name}`);
  }
  console.log("  (a sound above the music, or within a few dB of it in its own band, should be heard; nobody has listened)");
}
console.log(problems ? `\n${problems} 个问题。` : "\n全部通过。");
process.exitCode = problems ? 1 : 0;
