// Writes src/postcode/vo-timing.ts: how long each narration line is and when
// each phrase is spoken, so the timeline can place lines on the beat grid and
// captions / key visuals can follow the voice.
//   node scripts/postcode/prep-vo.ts
//
// Real voice: public/postcode/vo/vo_L01.mp3 + vo_L01.captions.json … (cloned
// voice, made in the cloud session from docs/cases/2026-12-02-postcode-
// explainer/旁白请求.md, or with scripts/postcode/make-vo.py; not committed, a copy
// is in the private repo weoiquan-art/motion-music, voice/postcode/). A line without its files gets a
// placeholder: 4.8 syllables per second, the rate measured on the bank's
// three outro lines. The outro itself is the bank's
// public/postcode/bank/outros/outro_behind_code_style_010.* (real timing).

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { OUTRO, VO } from "../../src/postcode/content.ts";

const RATE = 4.8;
type Chunk = { n: number; startMs: number; endMs: number };
type Timing = { durMs: number; chunks: Chunk[]; pauses: [number, number][]; onsetMs: number; real: boolean; file: string | null };

// Spoken units: one per CJK character and one per digit (postcodes and years
// are read digit by digit); punctuation, spaces and quotes count nothing.
export const spokenCount = (text: string) =>
  [...text.replace(/\[邮编:(\d+)\]/g, "$1")].filter((c) => /[㐀-鿿〇0-9]/.test(c)).length;

const duration = (file: string) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim()) * 1000;

// The voice tool's captions are chunks of caption text with times. Two repairs:
//  · a number is spoken in Chinese ("三九零零零") but captioned in digits ("39000"); the
//    tool spreads the times over that stretch, so a chunk starting with a number (or the
//    word after it) can start before the chunk before it ends (by 0.1–0.25 s in the
//    2026-12-02 voice). It starts where that chunk ends instead (those are plain Chinese
//    characters with their own times, the more reliable edge);
//  · the units of each chunk are counted on the current caption text (`zh`): a chunk covers
//    the caption from where its own text is found to where the next chunk's text is found.
//    So a caption edited after the voice was made still counts what is said (L09's voice
//    was made with the caption "福隆港是 49" and says "四九开头"; the caption is now "49 开头").
// Chinese numerals are compared as digits on both sides (captions from make-vo.py keep
// the spoken "二五", the caption says "25"); "一" in words becomes "1" on both sides too.
const NUM = "零一二三四五六七八九";
const unitsOf = (s: string) =>
  [...s.replace(/\[邮编:(\d+)\]/g, "$1").replace(/〇/g, "零")]
    .map((c) => (NUM.includes(c) ? String(NUM.indexOf(c)) : c))
    .filter((c) => /[㐀-鿿0-9]/.test(c))
    .join("");
const fromCaptions = (mp3: string, json: string, zh: string): Timing => {
  const caps = JSON.parse(readFileSync(json, "utf-8")) as { text: string; startMs: number; endMs: number }[];
  const chunks = caps.map((c) => ({ n: 0, startMs: c.startMs, endMs: c.endMs }));
  for (let i = 1; i < chunks.length; i++) if (chunks[i].startMs < chunks[i - 1].endMs) chunks[i].startMs = Math.min(chunks[i - 1].endMs, chunks[i].endMs);
  const all = unitsOf(zh);
  const at: number[] = [];
  let from = 0;
  for (const c of caps) {
    const u = unitsOf(c.text);
    const k = u ? all.indexOf(u, from) : from;
    if (k < 0 || (at.length === 0 && k !== 0)) throw new Error(`${json}: "${c.text}" not found in order in the caption "${zh}"`);
    at.push(k);
    from = k + u.length;
  }
  at.forEach((k, i) => (chunks[i].n = (i + 1 < at.length ? at[i + 1] : all.length) - k));
  // the first chunk starts where the voice does (lines are placed by their first word)
  const onsetMs = onsetOf(mp3);
  chunks[0].startMs = Math.min(chunks[0].endMs, Math.max(chunks[0].startMs, onsetMs));
  return { durMs: Math.round(duration(mp3)), chunks, pauses: pausesOf(mp3), onsetMs, real: true, file: mp3.replace(/^public\//, "") };
};

// Pauses inside a line (for cutting it into blocks the timeline can place on separate
// beats): stretches ≥ 60 ms where the 5 ms RMS stays 35 dB under the line's 95th
// percentile, not counting the silence before the first word or after the last.
// Where the voice really starts (the first 5 ms over 30 dB under the line's 95th percentile):
// the voice tool's first caption chunk says 0 ms, but the recordings start 15–150 ms in.
const onsetOf = (mp3: string): number => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", mp3, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const hop = 240;
  const dbs: number[] = [];
  for (let i = 0; i + hop <= x.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + hop; j++) s += x[j] * x[j];
    dbs.push(10 * Math.log10(s / hop + 1e-12));
  }
  const sorted = [...dbs].sort((p, q) => p - q);
  const thr = sorted[Math.floor(sorted.length * 0.95)] - 30;
  const k = dbs.findIndex((d) => d >= thr);
  return Math.max(0, k) * 5;
};

const pausesOf = (mp3: string): [number, number][] => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", mp3, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const hop = 240;
  const dbs: number[] = [];
  for (let i = 0; i + hop <= x.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + hop; j++) s += x[j] * x[j];
    dbs.push(10 * Math.log10(s / hop + 1e-12));
  }
  const sorted = [...dbs].sort((p, q) => p - q);
  const thr = sorted[Math.floor(sorted.length * 0.95)] - 35;
  const out: [number, number][] = [];
  let k = 0;
  while (k < dbs.length) {
    if (dbs[k] >= thr) {
      k++;
      continue;
    }
    let j = k;
    while (j < dbs.length && dbs[j] < thr) j++;
    if (k > 0 && j < dbs.length && (j - k) * 5 >= 60) out.push([k * 5, j * 5]);
    k = j;
  }
  return out;
};

const placeholder = (tts: string): Timing => {
  const phrases = tts.replace(/\[邮编:(\d+)\]/g, "$1").split(/(?<=[，。？：；！])/).filter((p) => spokenCount(p) > 0);
  const chunks: Chunk[] = [];
  let t = 0;
  for (const p of phrases) {
    const n = spokenCount(p);
    const d = (n / RATE) * 1000;
    chunks.push({ n, startMs: Math.round(t), endMs: Math.round(t + d) });
    t += d + 120; // a short breath at the comma
  }
  return { durMs: Math.round(t - 120), chunks, pauses: [], onsetMs: 0, real: false, file: null };
};

const lines: Record<string, Timing> = {};
for (const l of VO) {
  const mp3 = `public/postcode/vo/vo_${l.id}.mp3`;
  const json = `public/postcode/vo/vo_${l.id}.captions.json`;
  lines[l.id] = existsSync(mp3) && existsSync(json) ? fromCaptions(mp3, json, l.zh) : placeholder(l.tts);
}
const outroBase = `public/postcode/bank/outros/${OUTRO.id}`;
if (!existsSync(`${outroBase}.mp3`)) throw new Error(`missing ${outroBase}.mp3 — copy the bank first (see case.md)`);
const outro = fromCaptions(`${outroBase}.mp3`, `${outroBase}.captions.json`, OUTRO.zh);

const ts =
  "// Generated by scripts/postcode/prep-vo.ts. Do not edit by hand.\n" +
  "// durMs: length of the line; chunks: spoken units (n) and their time inside the line.\n" +
  "// real = false means the line has no voice yet and uses a 4.8-syllables-per-second placeholder.\n\n" +
  `export const VO_TIMING = ${JSON.stringify({ lines, outro }, null, 1)} as const;\n`;
writeFileSync("src/postcode/vo-timing.ts", ts);
const real = Object.values(lines).filter((l) => l.real).length;
const total = Object.values(lines).reduce((s, l) => s + l.durMs, 0) + outro.durMs;
console.log(`src/postcode/vo-timing.ts: ${real}/${VO.length} lines with real voice, ${(total / 1000).toFixed(1)} s of speech incl. outro`);
