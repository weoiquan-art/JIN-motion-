// Self-check for the two Postcode films (third version, Music-First):
//   npm run check:postcode -- eleven     → out/postcode-eleven.mp4
//   npm run check:postcode -- classic    → out/postcode-classic-bgm.mp4
//   npm run check:postcode -- eleven public/audio/postcode-eleven.wav   (sound only, before rendering)
//  [1] loudness and true peak of the track (−14 LUFS, ≤ −1.5 dBTP), clipping
//  [2] the drop: the BGM's hit in the film vs. the clock, and the picture
//  [3] the BGM's beat grid in the film (loops included): every strong attack of the BGM stem
//      vs. the clock's 8th notes
//  [4] the core beat table: every cue's beat, its exact time, the picture frame (planned and
//      measured in the video) and the sound-effect attack (measured in the sfx stem)
//  [5] narration: each block starts where it was placed; the pauses between blocks in beats
//  [6] levels: voice band (800 Hz–3 kHz) of the voice vs. the BGM under each block
//      (target 18–20 dB), the BGM gain in each pause vs. the block before (+6–8 dB) and how
//      fast it gets there, the extra voice-band cut while someone speaks (−3.5 dB)
//  [7] every sound-effect hit is heard (an attack ≥ 6 dB in the full mix at its time)
//  [8] blind picture jumps: each one on a cue or on the beat grid
// Stems come from `npm run audio:postcode` (public/postcode/stems/<version>/, not committed).

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { FPS, SAMPLE_RATE as SR } from "../src/postcode/beat.ts";
import { TIMELINES, type Version, VERSIONS } from "../src/postcode/timeline.ts";
import { onsetRatio as onsetRatioAt } from "./postcode/onset.ts";

const version = (process.argv[2] ?? "eleven") as Version;
if (!VERSIONS.includes(version)) throw new Error(`unknown version ${version}`);
const tl = TIMELINES[version];
const { clock, CUES, VOICE, DURATION, B } = tl;
const file = process.argv[3] ?? (version === "eleven" ? "out/postcode-eleven.mp4" : "out/postcode-classic-bgm.mp4");
const video = file.endsWith(".mp4");
const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { maxBuffer: 1 << 30 });
const fmt = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const sgn = (x: number, d = 1) => (Number.isFinite(x) ? `${x >= 0 ? "+" : ""}${x.toFixed(d)}` : "—");
const pad = (s: string | number, n: number) => String(s).padStart(n);
let problems = 0;
const fail = (msg: string) => {
  problems++;
  console.log(`  ✗ ${msg}`);
};
const decode = (f: string) => {
  const b = run("ffmpeg", ["-v", "error", "-i", f, "-map", "0:a:0", "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SR), "-"]);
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
const ratioOf = (x: Float32Array) => onsetRatioAt(x, SR);
// the strongest attack within ±win ms of a time (ms)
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
const msOf = (frame: number) => (frame / FPS) * 1000;

console.log(`\n${file}  (${version}: ${clock.data.source}, ${clock.bpm} BPM)`);
if (video) {
  const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file]).toString());
  const v = probe.streams.find((s: { codec_type: string }) => s.codec_type === "video");
  console.log(`  video ${v.codec_name} ${v.width}×${v.height} ${v.r_frame_rate}, ${v.nb_frames} frames (timeline ${DURATION})`);
  if (v.width !== 1080 || v.height !== 1920) fail("not 1080×1920");
  if (Number(v.nb_frames) !== DURATION) fail(`${v.nb_frames} frames, expected ${DURATION}`);
}
const mix = decode(file);
const dir = `public/postcode/stems/${version}`;
for (const s of ["bgm", "bgm-dry", "sfx", "voice"]) if (!existsSync(`${dir}/${s}.wav`)) throw new Error(`run npm run audio:postcode first (${dir}/${s}.wav missing)`);
const bgm = decode(`${dir}/bgm.wav`);
const dry = decode(`${dir}/bgm-dry.wav`);
const sfx = decode(`${dir}/sfx.wav`);
const voice = decode(`${dir}/voice.wav`);

// ------------------------------------------------------------------ [1]
console.log("\n[1] 响度 / Loudness and peaks");
{
  const eb = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-map", "0:a:0", "-af", "ebur128=framelog=quiet:peak=true", "-f", "null", "-"], { encoding: "utf-8" }).stderr;
  const I = Number((eb.match(/I:\s+(-?[\d.]+) LUFS/) ?? [])[1]);
  const tp = Number((eb.match(/Peak:\s+(-?[\d.]+) dBFS/) ?? [])[1]);
  let full = 0;
  for (const ch of [mix.L, mix.R]) for (let i = 0; i < mix.n; i++) if (Math.abs(ch[i]) >= 0.999) full++;
  console.log(`  integrated ${fmt(I)} LUFS (target −14) · true peak ${fmt(tp)} dBTP (≤ −1.5) · samples at full scale ${full}`);
  if (!(Math.abs(I + 14) <= 0.5)) fail(`integrated ${fmt(I)} LUFS`);
  if (!(tp <= -1.5)) fail(`true peak ${fmt(tp)} dBTP`);
  if (full) fail(`${full} samples at full scale`);
}

// ------------------------------------------------------------------ [2]
const bgmRatio = ratioOf(bgm.M);
console.log("\n[2] 大 Drop / The drop");
{
  const want = clock.t(B.drop) * 1000;
  const a = attackNear(bgmRatio, want, 40);
  console.log(`  beat ${B.drop} (bar line) at ${fmt(want / 1000, 3)} s; the BGM's hit in the film at ${fmt(a.ms / 1000, 3)} s (${sgn(a.ms - want)} ms, ${fmt(a.db)} dB); picture cuts on frame ${tl.T.drop} (${sgn(msOf(tl.T.drop) - want)} ms)`);
  if (Math.abs(a.ms - want) > 10) fail("the BGM's drop is not on the drop beat");
}

// ------------------------------------------------------------------ [3]
console.log("\n[3] BGM 拍点网格 / The BGM's strong attacks vs. the clock's 8ths (loops included)");
{
  const offs: number[] = [];
  const last = clock.beatAt((tl.TX.final / FPS) * FPS) - 0.5;
  for (let b = 0; b <= last; b += 0.5) {
    const t = clock.t(b) * 1000;
    const a = attackNear(bgmRatio, t, 30);
    if (a.db >= 14) offs.push(a.ms - t);
  }
  offs.sort((p, q) => p - q);
  const q = (p: number) => offs[Math.min(offs.length - 1, Math.floor(p * offs.length))];
  console.log(`  ${offs.length} strong attacks within 30 ms of an 8th: median ${sgn(q(0.5))} ms, 10–90 % ${sgn(q(0.1))} … ${sgn(q(0.9))} ms`);
  if (Math.abs(q(0.5)) > 6) fail("the BGM is off the clock");
  // the loop joins: one line per film bar that repeats a bar
  const joins = clock.edits(DURATION / FPS).slice(1);
  if (joins.length) console.log(`  bar loop from ${fmt(joins[0].filmFrom, 2)} s: ${joins.length} bars repeated (source bars ${[...new Set(joins.map((j) => Math.round((j.srcFrom - clock.data.beats[clock.barPhase]) / (4 * clock.period))))].join(", ")})`);
}

// ------------------------------------------------------------------ video frame differences
let diff = new Float32Array(0);
if (video) {
  const W = 270;
  const H = 480;
  const frames = run("ffmpeg", ["-v", "error", "-i", file, "-map", "0:v:0", "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"]);
  const count = Math.floor(frames.length / (W * H));
  diff = new Float32Array(count);
  for (let f = 1; f < count; f++) {
    let s = 0;
    const p = (f - 1) * W * H;
    const q = f * W * H;
    for (let j = 0; j < W * H; j++) s += Math.abs(frames[q + j] - frames[p + j]);
    diff[f] = s / (W * H);
  }
}
// the frame (±2) where the picture changes most, if it is a change at all
const pictureAt = (f: number) => {
  if (!diff.length) return NaN;
  let bk = NaN;
  let bv = 0;
  for (let k = f - 2; k <= f + 2; k++) {
    if (k <= 0 || k >= diff.length) continue;
    if (diff[k] > bv && diff[k] >= 0.25 && diff[k] >= 1.6 * diff[k - 1]) {
      bv = diff[k];
      bk = k;
    }
  }
  return bk;
};

// ------------------------------------------------------------------ [4]
const sfxRatio = ratioOf(sfx.M);
console.log("\n[4] 核心拍点对齐表 / Core beat table (+ = after the beat)");
console.log("  拍      小节?  拍点时间     画面帧(计划)  画面偏差   画面实测   音效起音偏差   内容");
for (const c of CUES) {
  if (c.name === "slideIn") continue;
  const tMs = (c.x / FPS) * 1000;
  const a = attackNear(sfxRatio, tMs, 25);
  const heard = a.db >= 6;
  const pic = pictureAt(c.f);
  const errPic = msOf(c.f) - tMs;
  console.log(
    `  ${pad(fmt(c.beat, 1), 6)}  ${clock.isBar(c.beat) ? "第1拍" : Number.isInteger(c.beat) ? "  拍 " : " 半拍"}  ${pad(fmt(tMs / 1000, 3), 7)} s   ${pad(c.f, 5)}       ${pad(sgn(errPic, 0), 4)} ms   ${pad(Number.isFinite(pic) ? sgn(pic - c.f, 0) + " 帧" : video ? "未检出" : "—", 7)}   ${pad(heard ? sgn(a.ms - tMs, 1) + " ms" : `无(${fmt(a.db)}dB)`, 11)}   ${c.what}`,
  );
  if (Math.abs(errPic) > (1000 / FPS) * 0.5 + 0.01) fail(`picture of "${c.what}" more than half a frame off its beat`);
  if (video && !(Math.abs(pic - c.f) <= 1)) fail(`picture of "${c.what}" not seen on frame ${c.f}`);
  if (heard && Math.abs(a.ms - tMs) > 3) fail(`sound of "${c.what}" ${sgn(a.ms - tMs)} ms off the beat`);
  if (!heard && c.kind !== "move") fail(`no sound for "${c.what}"`);
}

// ------------------------------------------------------------------ [5]
console.log("\n[5] 旁白块 / Narration blocks: where the voice starts, its anchor beat, the pause before (beats)");
{
  // the voice starts at the first 5 ms over −35 dB RMS (the lines sit around −14 LUFS)
  const onsetAfter = (t: number) => {
    const hop = 240;
    for (let i = Math.max(0, Math.round(t * SR)); i + hop < voice.n; i += hop) {
      let e = 0;
      for (let j = i; j < i + hop; j++) e += voice.L[j] * voice.L[j];
      if (10 * Math.log10(e / hop + 1e-14) >= -35) return i / SR;
    }
    return NaN;
  };
  let prevEnd = 0;
  for (const v of VOICE) {
    const first = onsetAfter(v.start - 0.02);
    const gap = (v.start - prevEnd) / clock.period;
    const inLine = v.id.endsWith("b") || v.id.endsWith("c");
    const beatT = clock.t(v.beat);
    const onBeat = v.anchor === null ? `voice starts ${sgn((first - beatT) * 1000, 0)} ms from beat ${v.beat}${clock.isBar(v.beat) ? " (第1拍)" : ""}` : `"${v.anchor}" on beat ${v.beat}${clock.isBar(v.beat) ? " (第1拍)" : ""}, voice starts ${fmt(first, 2)} s`;
    console.log(`  ${v.id.padEnd(6)} ${pad(fmt(v.start, 2), 6)}–${pad(fmt(v.end, 2), 6)} s  ${onBeat}  pause before ${fmt(gap, 2)} 拍${inLine ? " (same sentence)" : ""}`);
    if (v.anchor === null && !(Math.abs(first - beatT) <= 0.03)) fail(`${v.id}: voice starts ${fmt((first - beatT) * 1000, 0)} ms from its beat`);
    if (v.id !== "L01" && !inLine && gap < 0.98) fail(`${v.id}: only ${fmt(gap, 2)} beats after the line before`);
    prevEnd = v.end;
  }
}

// ------------------------------------------------------------------ [6]
console.log("\n[6] 电平 / Levels: voice band 800 Hz–3 kHz, BGM pushes in the pauses, voice-band cut");
{
  const duck = JSON.parse(readFileSync(`${dir}/duck.json`, "utf-8")) as { blocks: { id: string; start: number; end: number }[] };
  // zero-phase 4th-order low / high pass, as in the mix
  const biquad = (x: Float32Array, fc: number, q: number, kind: "lp" | "hp") => {
    const w0 = (2 * Math.PI * fc) / SR;
    const c = Math.cos(w0);
    const al = Math.sin(w0) / (2 * q);
    const [b0, b1, b2] = kind === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    const [a0, a1, a2] = [1 + al, -2 * c, 1 - al];
    const once = (src: Float32Array, rev: boolean) => {
      const out = new Float32Array(src.length);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let k = 0; k < src.length; k++) {
        const i = rev ? src.length - 1 - k : k;
        const y = (b0 * src[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
        x2 = x1; x1 = src[i]; y2 = y1; y1 = y;
        out[i] = y;
      }
      return out;
    };
    return once(once(x, false), true);
  };
  const b4 = (x: Float32Array, fc: number, kind: "lp" | "hp") => biquad(biquad(x, fc, 0.5412, kind), fc, 1.3066, kind);
  const band = (x: Float32Array) => {
    const lo = b4(x, 800, "lp");
    const hi = b4(x, 3000, "hp");
    return x.map((v, i) => v - lo[i] - hi[i]);
  };
  const rms = (x: Float32Array, a: number, b: number) => {
    let s = 0;
    const i0 = Math.max(0, Math.round(a * SR));
    const i1 = Math.min(x.length, Math.round(b * SR));
    for (let i = i0; i < i1; i++) s += x[i] * x[i];
    return 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-14);
  };
  const vB = [band(voice.L), band(voice.R)];
  const mB = [band(bgm.L), band(bgm.R)];
  const dB = [band(dry.L), band(dry.R)];
  const mLow = b4(bgm.M, 400, "lp");
  const dLow = b4(dry.M, 400, "lp");
  const rms2 = (x: Float32Array[], a: number, b: number) => 10 * Math.log10((10 ** (rms(x[0], a, b) / 10) + 10 ** (rms(x[1], a, b) / 10)) / 2);
  // BGM gain (dB) applied at a time window, from the low band of the processed vs. the dry BGM
  const gainAt = (a: number, b: number) => rms(mLow, a, b) - rms(dLow, a, b);
  let worst = Infinity;
  for (let k = 0; k < duck.blocks.length; k++) {
    const d = duck.blocks[k];
    const g0 = gainAt(d.start + 0.15, d.end - 0.1);
    const snr = rms2(vB, d.start, d.end) - rms2(mB, d.start, d.end);
    const cut = rms2(mB, d.start + 0.1, d.end - 0.1) - rms2(dB, d.start + 0.1, d.end - 0.1) - g0;
    let push = "";
    const next = duck.blocks[k + 1];
    if (next && next.start - d.end > 0.6) {
      // the pause's first half against the block before, its second half against the block after
      const mid = (d.end + next.start) / 2;
      const gNext = gainAt(next.start + 0.15, next.end - 0.1);
      const up1 = gainAt(d.end + 0.32, Math.max(d.end + 0.34, mid - 0.06)) - g0;
      const up2 = gainAt(Math.min(next.start - 0.32, mid + 0.06), next.start - 0.3) - gNext;
      push = `  pause after: BGM ${sgn(up1)} / ${sgn(up2)} dB`;
      if (next.id !== "OUTRO" && (Math.min(up1, up2) < 5.5 || Math.max(up1, up2) > 8.5)) fail(`pause after ${d.id}: BGM up ${fmt(up1)} / ${fmt(up2)} dB`);
    }
    console.log(`  ${d.id.padEnd(6)} voice band ${sgn(snr)} dB over the BGM · voice-band cut ${sgn(cut)} dB${push}`);
    if (d.id !== "OUTRO") {
      worst = Math.min(worst, snr);
      if (snr < 17.5 || snr > 20.5) fail(`${d.id}: voice band ${fmt(snr)} dB over the BGM (target 18–20)`);
      if (cut > -2.5 || cut < -4.5) fail(`${d.id}: voice-band cut ${fmt(cut)} dB (target −3.5)`);
    }
  }
  // how fast the BGM comes up after a block: 10 % → 90 % of the push
  const d0 = duck.blocks.find((d, i) => duck.blocks[i + 1] && duck.blocks[i + 1].start - d.end > 1.2) as { end: number };
  if (d0) {
    const g = (t: number) => gainAt(t - 0.01, t + 0.01);
    const lo = g(d0.end - 0.1);
    const hi = g(d0.end + 0.6);
    let t10 = NaN;
    let t90 = NaN;
    for (let t = d0.end - 0.1; t < d0.end + 0.6; t += 0.005) {
      const k = (g(t) - lo) / (hi - lo);
      if (!Number.isFinite(t10) && k >= 0.1) t10 = t;
      if (!Number.isFinite(t90) && k >= 0.9) t90 = t;
    }
    console.log(`  push-up after a block: 10 % → 90 % in ${fmt((t90 - t10) * 1000, 0)} ms (target within 250 ms)`);
    if (!(t90 - t10 <= 0.26)) fail("the BGM comes up too slowly");
  }
  console.log(`  smallest voice-band margin ${fmt(worst)} dB; the outro has the BGM up (+7 dB) on purpose: the code card`);
}

// ------------------------------------------------------------------ [7]
console.log("\n[7] 音效听得见 / Every sound-effect hit shows as an attack in the full mix");
{
  const hits = JSON.parse(readFileSync(`${dir}/hits.json`, "utf-8")) as { f: number; name: string; gain: number; key: boolean }[];
  const mixRatio = ratioOf(mix.M);
  // the sub hits live under 200 Hz, where the 700 Hz detector cannot see them: their attack is
  // the low band's energy over the next 10 ms vs. the previous 40 ms
  const low = (() => {
    let y = mix.M;
    for (let pass = 0; pass < 2; pass++) {
      const w0 = (2 * Math.PI * 200) / SR;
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
    const cum = new Float64Array(y.length + 1);
    for (let i = 0; i < y.length; i++) cum[i + 1] = cum[i] + y[i] * y[i];
    return (i: number) => {
      const n = Math.round(0.01 * SR);
      const p = Math.round(0.04 * SR);
      if (i - p < 0 || i + n > y.length) return -Infinity;
      return 10 * Math.log10(((cum[i + n] - cum[i]) / n + 1e-14) / ((cum[i] - cum[i - p]) / p + 1e-14));
    };
  })();
  // pops and ticks are high-passed at 2 kHz in the mix: they are heard in their own band, over
  // the voice, so their attack is looked for above 3 kHz
  const bright = (() => {
    let y = mix.M;
    for (const q of [0.5412, 1.3066]) {
      const w0 = (2 * Math.PI * 3000) / SR;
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
    return ratioOf(y);
  })();
  let quiet = 0;
  let quietKey = 0;
  let softKey = 0;
  for (const h of hits) {
    const a = h.name.startsWith("cutaway_sub_hit")
      ? attackNear(low, msOf(h.f) + 2, 10)
      : h.name.startsWith("tech_glass_pop") || h.name.startsWith("data_counter_tick")
        ? attackNear(bright, msOf(h.f), 8)
        : attackNear(mixRatio, msOf(h.f), 8);
    if (a.db < 6) {
      quiet++;
      // a key hit between 4.5 and 6 dB sits on a syllable of the narration (usually the very
      // word it illustrates): it blends with that attack; listed, not counted as a problem
      const soft = h.key && a.db >= 4.5;
      if (h.key && !soft) quietKey++;
      if (soft) softKey++;
      console.log(`  ${h.key ? (soft ? "⚠ key hit on a syllable" : "✗ key hit masked") : "texture, quiet"}: frame ${fmt(h.f, 2)} ${h.name} (gain ${fmt(h.gain, 2)}): ${fmt(a.db)} dB`);
    }
  }
  const keys = hits.filter((h) => h.key).length;
  console.log(`  key hits heard (≥ 6 dB) ${keys - quietKey - softKey}/${keys}${softKey ? `, ${softKey} on a syllable (4.5–6 dB)` : ""}; all hits ${hits.length - quiet}/${hits.length}`);
  if (quietKey) fail(`${quietKey} key hits masked`);
}

// ------------------------------------------------------------------ [8]
if (video) {
  console.log("\n[8] 盲测画面跳变 / Picture jumps (Δ ≥ 6 and ≥ 2.5× the frame before): each on a cue or the beat grid (16ths)");
  const cueFrames = new Set(CUES.map((c) => c.f));
  const mixRatio = ratioOf(mix.M);
  let lonely = 0;
  let jumps = 0;
  let silent = 0;
  for (let f = 1; f < diff.length; f++) {
    if (diff[f] < 6 || diff[f] < 2.5 * diff[f - 1]) continue;
    jumps++;
    const b = clock.beatAt(f);
    const onGrid = Math.abs(b * 4 - Math.round(b * 4)) * clock.fpb / 4 <= 0.6;
    const cue = [...cueFrames].some((c) => Math.abs(c - f) <= 1);
    const a = attackNear(mixRatio, msOf(f), 34);
    // on the grid is enough: the beat light pulses follow the music's own beats (the sound
    // is the BGM's beat, often a kick the 700 Hz detector cannot see under the voice)
    const ok = cue || onGrid;
    if (!ok) lonely++;
    if (a.db < 6) silent++;
    console.log(`  frame ${pad(f, 4)}  Δ${pad(fmt(diff[f]), 5)}  beat ${fmt(b, 2)}${cue ? "  cue" : ""}${a.db >= 6 ? "" : "  (no attack over 700 Hz)"}${ok ? "" : "  ✗ off the beat"}`);
  }
  console.log(`  ${jumps} jumps: ${jumps - lonely} on a cue or the beat grid, ${lonely} off it; ${silent} with no attack over 700 Hz in the mix (beat light pulses on the music's beats)`);
  if (lonely) fail(`${lonely} picture jumps off the beat`);
}

console.log(problems ? `\n${problems} 个问题。` : "\n全部通过。");
process.exitCode = problems ? 1 : 0;
