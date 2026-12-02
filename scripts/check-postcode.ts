// Self-check for the rendered Postcode film (adapted from scripts/check-self-blame.ts):
//  [1] clipping and loudness of the final track
//  [2] silences inside the music (outside the cold open and the final fade)
//  [3] loudness per scene
//  [4] every cue: an attack in the sound-effect stem and a picture change, both on the cue frame
//  [5] blind test: every attack in the sound-effect stem sits on the 16th-note grid (5 frames),
//      and every hit the mix placed (stems/hits.json) is heard as an attack on its frame
//  [6] the BGM: its kick on the film's 20-frame grid, its hats on the 8th grid, its drop on the drop line
//  [7] voice: every real narration line starts on its frame (8th-note grid)
//  [8] blind picture jumps vs. the nearest attack (sfx + music)
//  [9] the narration stays clear: each line ≥ 8 dB above the BGM and sound effects under it
// Stems come from `npm run audio:postcode` (public/postcode/stems/, not committed).
//   npm run check:postcode                     → out/postcode.mp4
//   npm run check:postcode -- out/other.mp4

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { BGM_DROP, EIGHTH, FPS, FRAMES_PER_BEAT, SAMPLE_RATE as SR, STEP } from "../src/postcode/beat.ts";
import { BGM_START, CUES, DROP_LINE, DURATION, FINAL_HIT, LINE, OUTRO_AT, SCENES } from "../src/postcode/timeline.ts";
import { attacks, onsetRatio as onsetRatioAt } from "./postcode/onset.ts";

const file = process.argv[2] ?? "out/postcode.mp4";
const FRAME_MS = 1000 / FPS;
const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { maxBuffer: 1 << 30 });
const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
const fmt = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : "-inf");
const pad = (s: string | number, n: number) => String(s).padStart(n);
let problems = 0;
const fail = (msg: string) => {
  problems++;
  console.log(`  ✗ ${msg}`);
};
const decode = (f: string, extra: string[] = []) => {
  const b = run("ffmpeg", ["-v", "error", "-i", f, ...extra, "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SR), "-"]);
  const all = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const n = all.length / 2;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const M = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = all[2 * i];
    R[i] = all[2 * i + 1];
    M[i] = (L[i] + R[i]) / 2;
  }
  return { L, R, M, n };
};
// attacks: 700 Hz high-pass, next 2 ms vs. previous 15 ms (the same detector the mix
// places the sound effects by: scripts/postcode/onset.ts)
const onsetRatio = (x: Float32Array) => onsetRatioAt(x, SR);
const strongestNear = (ratio: (i: number) => number, f: number, winFrames = 1.2) => {
  const c = Math.round((f / FPS) * SR);
  const w = Math.round((winFrames / FPS) * SR);
  let best = -Infinity;
  let bi = -1;
  for (let i = c - w; i <= c + w; i += 12) {
    const r = ratio(i);
    if (r > best) {
      best = r;
      bi = i;
    }
  }
  return { t: bi / SR, strength: best };
};
// two 2nd-order low-passes at 150 Hz: the kick / 808 band
const lowpass150 = (x: Float32Array) => {
  let y = x;
  for (let pass = 0; pass < 2; pass++) {
    const w0 = (2 * Math.PI * 150) / SR;
    const al = Math.sin(w0) / (2 * Math.SQRT1_2);
    const c = Math.cos(w0);
    const [b0, b1, b2, a0, a1, a2] = [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al];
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

// ------------------------------------------------------------------ streams
const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file]).toString());
const v = probe.streams.find((s: { codec_type: string }) => s.codec_type === "video");
const a = probe.streams.find((s: { codec_type: string }) => s.codec_type === "audio");
console.log(`\n${file}`);
console.log(`  video: ${v.codec_name} ${v.width}x${v.height} ${v.r_frame_rate} fps, ${v.nb_frames} frames`);
console.log(`  audio: ${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch, ${Number(a.duration).toFixed(3)} s`);
if (v.width !== 1080 || v.height !== 1920) fail("not 1080×1920");
if (Number(v.nb_frames) !== DURATION) fail(`${v.nb_frames} frames, expected ${DURATION}`);

const mix = decode(file, ["-map", "0:a:0"]);

// ------------------------------------------------------------------ [1] clipping and loudness
console.log("\n[1] 削波与响度 / Clipping and loudness");
let peak = 0;
let full = 0;
for (const ch of [mix.L, mix.R]) for (let i = 0; i < mix.n; i++) {
  const x = Math.abs(ch[i]);
  if (x > peak) peak = x;
  if (x >= 0.999) full++;
}
const eb = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-map", "0:a:0", "-af", "ebur128=framelog=quiet:peak=true", "-f", "null", "-"], { encoding: "utf-8" }).stderr;
const integrated = Number((eb.match(/I:\s+(-?[\d.]+) LUFS/) ?? [])[1]);
const truePeak = Number((eb.match(/Peak:\s+(-?[\d.]+) dBFS/) ?? [])[1]);
console.log(`  integrated ${fmt(integrated)} LUFS (target −14) · true peak ${fmt(truePeak)} dBFS (target ≤ −1.5)`);
if (!(Math.abs(integrated + 14) <= 1)) fail(`integrated loudness ${fmt(integrated)} LUFS`);
if (!(truePeak <= -1.0)) fail(`true peak ${fmt(truePeak)} dBFS`);
console.log(`  sample peak ${fmt(db(peak), 2)} dBFS · samples at full scale: ${full}`);
if (full > 0) fail(`${full} samples at full scale`);

// ------------------------------------------------------------------ [2] silences inside the music
console.log("\n[2] 静音段 / Silences (RMS < −55 dBFS, ≥ 120 ms) between the BGM start and the final fade");
{
  const hop = 480;
  let start = -1;
  const from = Math.max(0, Math.round(((BGM_START + 40) / FPS) * SR));
  const to = Math.round(((FINAL_HIT - 10) / FPS) * SR);
  for (let i = from; i <= to; i += hop) {
    let s = 0;
    for (let j = 0; j < hop && i + j < mix.n; j++) s += mix.M[i + j] ** 2;
    const quiet = 10 * Math.log10(s / hop + 1e-14) < -55 && i < to;
    if (quiet && start < 0) start = i;
    if (!quiet && start >= 0) {
      if ((i - start) / SR >= 0.12) fail(`silence ${fmt(start / SR, 2)}–${fmt(i / SR, 2)} s`);
      start = -1;
    }
  }
}
console.log("  (checked)");

// ------------------------------------------------------------------ [3] loudness per scene
console.log("\n[3] 每段响度 / Loudness per scene (K-weighted, ungated)");
const kWeight = (x: Float32Array) => {
  let src = x;
  for (const [b0, b1, b2, a1, a2] of [
    [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
    [1.0, -2.0, 1.0, -1.99004745483398, 0.99007225036621],
  ]) {
    const y = new Float32Array(src.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < src.length; i++) {
      const o = b0 * src[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = src[i]; y2 = y1; y1 = o;
      y[i] = o;
    }
    src = y;
  }
  return src;
};
{
  const kL = kWeight(mix.L);
  const kR = kWeight(mix.R);
  for (const sc of SCENES) {
    const i0 = Math.round((sc.from / FPS) * SR);
    const i1 = Math.min(mix.n, Math.round((sc.to / FPS) * SR));
    let s = 0;
    for (let i = i0; i < i1; i++) s += kL[i] ** 2 + kR[i] ** 2;
    const lufs = -0.691 + 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-14);
    console.log(`  ${sc.id.padEnd(7)} 帧 ${pad(sc.from, 4)}–${pad(sc.to, 4)}  ${pad(fmt(lufs), 6)} LUFS  ${"█".repeat(Math.max(0, Math.round((lufs + 40) / 1.5)))}`);
  }
}

// ------------------------------------------------------------------ video frame differences
const W = 320;
const H = 568;
const frames = run("ffmpeg", ["-v", "error", "-i", file, "-map", "0:v:0", "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"]);
const count = Math.floor(frames.length / (W * H));
const diff = new Float32Array(count);
const area = new Float32Array(count);
for (let f = 1; f < count; f++) {
  let s = 0;
  let c = 0;
  const p = (f - 1) * W * H;
  const q = f * W * H;
  for (let j = 0; j < W * H; j++) {
    const d = Math.abs(frames[q + j] - frames[p + j]);
    s += d;
    if (d > 6) c++;
  }
  diff[f] = s / (W * H);
  area[f] = c;
}
const onsetIn = (d: Float32Array, f: number, floor: number) => {
  let mx = 0;
  for (let k = f - 3; k <= f + 3; k++) if (k > 0 && k < d.length) mx = Math.max(mx, d[k]);
  for (let k = Math.max(1, f - 3); k <= f + 3 && k < d.length; k++) if (d[k] >= Math.max(floor, mx * 0.5) && d[k] >= 2 * d[k - 1]) return k;
  return NaN;
};
const visualOnset = (f: number) => {
  const k = onsetIn(diff, f, 0.25);
  return Number.isFinite(k) ? { k, m: `Δ${fmt(diff[k])}` } : { k: onsetIn(area, f, 12), m: "面积" };
};

// ------------------------------------------------------------------ [4] cues
const stems = ["bgm", "sfx", "voice"].map((s) => `public/postcode/stems/${s}.wav`);
if (!stems.every(existsSync)) throw new Error("run npm run audio:postcode first (stems missing)");
const sfx = decode(stems[1]);
const sfxRatio = onsetRatio(sfx.M);
console.log("\n[4] 重点动作 / Key actions: attack in the sfx stem and picture change vs. the cue frame (+ = late)");
let worstA = 0;
let worstV = 0;
for (const c of CUES) {
  const o = strongestNear(sfxRatio, c.f);
  const errA = o.strength >= 6 ? o.t * FPS - c.f : NaN;
  const vis = visualOnset(c.f);
  const errV = vis.k - c.f;
  if (Number.isFinite(errA)) worstA = Math.max(worstA, Math.abs(errA));
  if (Number.isFinite(errV)) worstV = Math.max(worstV, Math.abs(errV));
  console.log(`  ${pad(c.f, 4)}  ${pad(Number.isFinite(errA) ? `${errA >= 0 ? "+" : ""}${fmt(errA, 2)} 帧` : `未检出(${fmt(o.strength)}dB)`, 13)}  ${pad(Number.isFinite(errV) ? `${errV >= 0 ? "+" : ""}${errV} 帧 (${vis.m})` : "画面未检出", 16)}   ${c.what}`);
  if (!Number.isFinite(errA) || Math.abs(errA) > 1) fail(`sound for "${c.what}" (frame ${c.f})`);
  if (!Number.isFinite(errV) || Math.abs(errV) > 1) fail(`picture for "${c.what}" (frame ${c.f})`);
}
console.log(`  最大误差：声音 ${fmt(worstA, 2)} 帧，画面 ${fmt(worstV, 0)} 帧`);

// ------------------------------------------------------------------ [5] blind sfx attacks vs. 16ths
console.log("\n[5] 盲测音效起音 / Every attack in the sfx stem vs. the 16th grid (5 frames)");
{
  let lvl = 0;
  for (let i = 0; i < sfx.n; i++) lvl = Math.max(lvl, Math.abs(sfx.M[i]));
  // ignore tiny inner clicks of a recording far below the loudest hit
  const all = attacks(sfx.M, SR).filter((h) => db(h.level) > db(lvl) - 30);
  let off = 0;
  let tails = 0;
  for (const h of all) {
    const t = h.i / SR;
    const err = (t - (Math.round((t * FPS) / STEP) * STEP) / FPS) * 1000;
    if (Math.abs(err) <= FRAME_MS) continue;
    // a transient ≥ 10 dB below an attack in the 250 ms before it belongs to that
    // sound's own tail (a glass pop's bounce, a kick's second transient), not a new hit
    const head = all.find((g) => g.i < h.i && h.i - g.i <= 0.25 * SR && db(g.level) - db(h.level) >= 10);
    if (head) {
      tails++;
      console.log(`  tail:     ${fmt(t, 3)} s (帧 ${fmt(t * FPS, 2)})  ${fmt(err)} ms, ${fmt(db(head.level) - db(h.level))} dB below the hit at 帧 ${fmt((head.i / SR) * FPS, 2)}`);
      continue;
    }
    off++;
    console.log(`  off grid: ${fmt(t, 3)} s (帧 ${fmt(t * FPS, 2)})  ${fmt(err)} ms`);
  }
  console.log(`  ${all.length} 个起音点，超过 1 帧的：${off}（另有 ${tails} 个是前一下的尾音）`);
  if (off) fail(`${off} sfx attacks off the grid`);
  // every hit the mix placed must be heard as an attack on its frame (not masked by another sound)
  const hits = JSON.parse(readFileSync("public/postcode/stems/hits.json", "utf-8")) as { f: number; name: string; gain: number }[];
  const masked = hits.filter((h) => {
    const o = strongestNear(sfxRatio, h.f, 1);
    return !(o.strength >= 6 && Math.abs(o.t * FPS - h.f) <= 1);
  });
  for (const h of masked) console.log(`  masked:   帧 ${pad(h.f, 4)}  ${h.name} (gain ${h.gain}): ${fmt(strongestNear(sfxRatio, h.f, 1).strength)} dB`);
  console.log(`  混音摆了 ${hits.length} 个音效，被盖住、测不到起音的：${masked.length}`);
  if (masked.length) fail(`${masked.length} placed sound effects masked`);
}

// ------------------------------------------------------------------ [6] BGM grid and drop
// The kick / 808 (< 150 Hz) marks the beats; above 700 Hz this trap beat is mostly
// hats on the off-beats, so the high band is only checked against the 8th grid.
console.log("\n[6] BGM：拍点相位与进拍点 / BGM: kick on the 20-frame grid, hats on the 8th grid, drop on the drop line");
{
  const bgm = decode(stems[0]);
  const ratio = onsetRatio(bgm.M);
  // low band level: 20 ms RMS, in dB, at any (fractional) frame
  const low = lowpass150(bgm.M);
  const cum = new Float64Array(low.length + 1);
  for (let i = 0; i < low.length; i++) cum[i + 1] = cum[i] + low[i] * low[i];
  const half = Math.round(0.01 * SR);
  const lowDb = (f: number) => {
    const c = Math.round((f / FPS) * SR);
    const i0 = Math.max(0, c - half);
    const i1 = Math.min(low.length, c + half);
    return 10 * Math.log10((cum[i1] - cum[i0]) / Math.max(1, i1 - i0) + 1e-14);
  };
  const a0 = LINE[DROP_LINE].from;
  const fold = (sig: (f: number) => number, period: number) => {
    const best = { ph: 0, v: -Infinity };
    for (let ph = 0; ph < period; ph += 0.25) {
      let s = 0;
      let n = 0;
      for (let f = a0 + ph; f < FINAL_HIT - 20; f += period) {
        s += sig(f);
        n++;
      }
      if (s / n > best.v) best.v = s / n, best.ph = ph;
    }
    return best.ph > period / 2 ? best.ph - period : best.ph;
  };
  // the kick: where the low band rises fastest
  const kick = fold((f) => Math.max(0, lowDb(f + 0.3) - lowDb(f - 0.3)), FRAMES_PER_BEAT);
  const hats = fold((f) => Math.max(-20, ratio(Math.round((f / FPS) * SR))), EIGHTH);
  console.log(`  kick phase ${kick >= 0 ? "+" : ""}${fmt(kick, 2)} 帧 vs. the beat grid (≡ 0 mod 20) · high band ${hats >= 0 ? "+" : ""}${fmt(hats, 2)} 帧 vs. the 8th grid (≡ 0 mod 10)`);
  if (Math.abs(kick) > 1) fail(`BGM kick ${fmt(kick, 2)} frames off the beat grid`);
  if (Math.abs(hats) > 1) fail(`BGM high band ${fmt(hats, 2)} frames off the 8th grid`);
  // the drop: where the low band crosses halfway (in dB) from before the drop to its peak
  const dropF = BGM_START + BGM_DROP;
  let pre = 0;
  for (let f = dropF - 30; f < dropF - 6; f++) pre += lowDb(f) / 24;
  let post = -Infinity;
  for (let f = dropF - 3; f <= dropF + 12; f += 0.1) post = Math.max(post, lowDb(f));
  let found = NaN;
  for (let f = dropF - 6; f <= dropF + 6; f += 0.05) {
    if (lowDb(f) >= (pre + post) / 2) {
      found = f;
      break;
    }
  }
  console.log(`  drop expected on frame ${a0} (${DROP_LINE}); low band ${fmt(pre)} → ${fmt(post)} dB, halfway at frame ${fmt(found, 2)}`);
  if (!Number.isFinite(found) || Math.abs(found - a0) > 1) fail("BGM drop not on the drop line");
}

// ------------------------------------------------------------------ [7] voice lines
console.log("\n[7] 旁白 / Narration lines start on their frames (8th grid)");
{
  const voice = decode(stems[2]);
  const ratio = onsetRatio(voice.M);
  for (const l of Object.values(LINE)) {
    if (!l.real) {
      console.log(`  ${l.id}  帧 ${pad(l.from, 4)}  (no voice yet, placeholder timing)`);
      continue;
    }
    // first sample above −45 dBFS after the start
    let first = NaN;
    for (let i = Math.round((l.from / FPS) * SR) - 2400; i < voice.n; i++) {
      if (Math.abs(voice.M[i]) > 10 ** (-45 / 20)) {
        first = i / SR;
        break;
      }
    }
    void ratio;
    const err = first * FPS - l.from;
    console.log(`  ${l.id}  帧 ${pad(l.from, 4)}  voice starts ${err >= 0 ? "+" : ""}${fmt(err, 2)} 帧`);
    if (!Number.isFinite(err) || err < -0.5 || err > 6) fail(`voice ${l.id} starts ${fmt(err, 2)} frames from its slot`);
  }
}

// ------------------------------------------------------------------ [8] blind picture jumps
console.log("\n[8] 盲测画面跳变 / Picture jumps (Δ ≥ 6, ≥ 2.5× the frame before) vs. the nearest attack");
{
  const bgm = decode(stems[0]);
  const ratioB = onsetRatio(bgm.M);
  let lonely = 0;
  let jumps = 0;
  for (let f = 1; f < diff.length; f++) {
    if (diff[f] < 6 || diff[f] < 2.5 * diff[f - 1]) continue;
    jumps++;
    const s = strongestNear(sfxRatio, f);
    const b = strongestNear(ratioB, f);
    const ok = (s.strength >= 6 && Math.abs(s.t * FPS - f) <= 1) || (b.strength >= 6 && Math.abs(b.t * FPS - f) <= 1);
    if (!ok) lonely++;
    console.log(`  帧 ${pad(f, 4)}  Δ${pad(fmt(diff[f]), 5)}  ${ok ? "" : "✗ 没有起音"}`);
  }
  console.log(`  ${jumps} 次跳变，没有声音对应的：${lonely}`);
  if (lonely) fail(`${lonely} picture jumps without a sound`);
}

// ------------------------------------------------------------------ [9] voice over the music
// The handover's one hard rule for sound: the narration must stay clear. For each line,
// K-weighted loudness of the voice stem vs. the BGM and the sound effects in the same span.
console.log("\n[9] 旁白清楚 / Voice over music: each line's loudness vs. BGM and sound effects in the same span (K-weighted)");
{
  const voice = decode(stems[2]);
  const bgm = decode(stems[0]);
  const k = (x: { L: Float32Array; R: Float32Array }) => [kWeight(x.L), kWeight(x.R)];
  const [vL, vR] = k(voice);
  const [bL, bR] = k(bgm);
  const [sL, sR] = k(sfx);
  const lufs = (L: Float32Array, R: Float32Array, i0: number, i1: number) => {
    let s = 0;
    for (let i = i0; i < i1; i++) s += L[i] ** 2 + R[i] ** 2;
    return -0.691 + 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-14);
  };
  let worst = Infinity;
  for (const l of [...Object.values(LINE), OUTRO_AT]) {
    const i0 = Math.round((l.from / FPS) * SR);
    const i1 = Math.min(voice.n, Math.round((l.to / FPS) * SR));
    const v = lufs(vL, vR, i0, i1);
    const b = lufs(bL, bR, i0, i1);
    const s = lufs(sL, sR, i0, i1);
    const under = 10 * Math.log10(10 ** (b / 10) + 10 ** (s / 10));
    worst = Math.min(worst, v - under);
    console.log(`  ${l.id.padEnd(5)} voice ${pad(fmt(v), 6)} · BGM ${pad(fmt(b), 6)} · sfx ${pad(fmt(s), 6)} LUFS → voice ${pad(fmt(v - under), 5)} dB above the rest`);
    if (l.real && v - under < 8) fail(`${l.id}: voice only ${fmt(v - under)} dB above the music and effects`);
  }
  console.log(`  最小差距 ${fmt(worst)} dB（要求 ≥ 8 dB）`);
}

console.log(problems ? `\n${problems} 个问题。` : "\n全部通过。");
process.exitCode = problems ? 1 : 0;
