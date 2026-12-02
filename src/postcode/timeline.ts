// Postcode 的时间表：每句旁白落在哪一帧、BGM 从哪里进、画面的重点动作在哪一帧。
// 旁白时长来自 vo-timing.ts（有真实旁白用真实时长，没有就用估算），所以换了旁白、
// 跑一次 scripts/postcode/prep-vo.ts，整片的时间就跟着变。
// 画面、混音脚本、自检脚本共用这一份；只用 .ts 后缀的相对 import，不依赖 React。

import { BGM_DROP, BGM_FRAMES, FPS, onBeat, onEighth, onStep, STEP } from "./beat.ts";
import { LABELS, OUTRO, STATE_NAMES, VO } from "./content.ts";
import { POSTCODES } from "./postcodes.ts";
import { VO_TIMING } from "./vo-timing.ts";

const msToF = (ms: number) => (ms / 1000) * FPS;

// ------------------------------------------------------------------ narration placement
// Every line starts on an 8th note (10 frames); the line where the BGM drops
// (the reveal "前两位是派送区") starts on a beat, and the BGM is placed so its
// drop lands exactly there. Pause after each line, in frames:
const GAP_AFTER: Record<string, number> = {
  L01: 20, // the machine jams between question and answer (an 8th after the question, an 8th before the answer)
  L02: 4,
  L03: 12, // hook → history
  L04: 4,
  L05: 4,
  L06: 8,
  L07: 6,
  L08: 6,
  L09: 8,
  L10: 4,
  L11: 14,
};
export const DROP_LINE = "L07";
const FIRST = 10; // L01 starts after the letter has slid in

export type Placed = { id: string; from: number; to: number; real: boolean };
const LINES: Placed[] = [];
{
  let t = FIRST;
  for (const l of VO) {
    const tm = VO_TIMING.lines[l.id as keyof typeof VO_TIMING.lines];
    const from = l.id === DROP_LINE ? onBeat(t) : onEighth(t);
    const to = from + msToF(tm.durMs);
    LINES.push({ id: l.id, from, to, real: tm.real });
    t = to + (GAP_AFTER[l.id] ?? 6);
  }
}
export const LINE: Record<string, Placed> = Object.fromEntries(LINES.map((l) => [l.id, l]));
export const OUTRO_AT: Placed = (() => {
  const from = onBeat(LINE.L11.to + (GAP_AFTER.L11 ?? 10));
  return { id: "OUTRO", from, to: from + msToF(VO_TIMING.outro.durMs), real: true };
})();

// BGM: its drop on the drop line. bgmStart < 0 means the file is entered part-way.
export const BGM_START = LINE[DROP_LINE].from - BGM_DROP;
export const FINAL_HIT = onBeat(OUTRO_AT.to + 8);
export const DURATION = FINAL_HIT + 40;
if (BGM_START + BGM_FRAMES < DURATION) throw new Error("the BGM ends before the film");

// ------------------------------------------------------------------ word timing
type Timing = { durMs: number; chunks: readonly { n: number; startMs: number; endMs: number }[] };
const timingOf = (id: string): Timing =>
  id === "OUTRO" ? VO_TIMING.outro : VO_TIMING.lines[id as keyof typeof VO_TIMING.lines];
const placedOf = (id: string) => (id === "OUTRO" ? OUTRO_AT : LINE[id]);
const displayOf = (id: string) => (id === "OUTRO" ? OUTRO.zh : (VO.find((l) => l.id === id) as (typeof VO)[number]).zh);

const isUnit = (c: string) => /[㐀-鿿〇0-9]/.test(c);
// Cues and captions find a word by counting spoken units in the caption text and
// reading the voice's timing (made from the tts text) at that count, so every phrase
// of the caption must have as many units as the same phrase of the tts.
for (const l of VO) {
  const units = (s: string) =>
    s.replace(/\[邮编:(\d+)\]/g, "$1").split(/(?<=[，。？：；！])/).map((p) => [...p].filter(isUnit).length).join(",");
  if (units(l.zh) !== units(l.tts)) throw new Error(`${l.id}: caption phrases have ${units(l.zh)} spoken units, tts ${units(l.tts)}`);
}
// Film frame (fractional) at which spoken unit k of a line starts.
export const unitFrame = (id: string, k: number) => {
  const tm = timingOf(id);
  let acc = 0;
  for (const c of tm.chunks) {
    if (k < acc + c.n) return placedOf(id).from + msToF(c.startMs + ((k - acc) / c.n) * (c.endMs - c.startMs));
    acc += c.n;
  }
  return placedOf(id).to;
};
const unitsBefore = (text: string, idx: number) => [...text.slice(0, idx)].filter(isUnit).length;

// Frame of the first spoken unit of `token` in a line's caption text, on the 16th grid.
export const at = (id: string, token: string, occurrence = 0) => {
  const text = displayOf(id);
  let idx = -1;
  for (let i = 0; i <= occurrence; i++) idx = text.indexOf(token, idx + 1);
  if (idx < 0) throw new Error(`"${token}" not in ${id}`);
  return onStep(unitFrame(id, unitsBefore(text, idx)));
};

// ------------------------------------------------------------------ captions
// One phrase at a time (split at Chinese punctuation), following the voice;
// the English line stays for the whole sentence. A phrase changes on the 16th grid
// (≤ 2.5 frames from its first word), like the cues: when a cue is on a phrase's
// first word, caption and picture change on the same frame instead of two apart.
export type Phrase = { line: string; from: number; to: number; zh: string; en: string };
export const PHRASES: Phrase[] = [];
for (const id of [...VO.map((l) => l.id), "OUTRO"]) {
  const text = displayOf(id);
  const en = id === "OUTRO" ? OUTRO.en : (VO.find((l) => l.id === id) as (typeof VO)[number]).en;
  const parts = text.split(/(?<=[，。？：；！])/).filter((p) => [...p].some(isUnit));
  let idx = 0;
  const starts: number[] = [];
  for (const p of parts) {
    starts.push(onStep(unitFrame(id, unitsBefore(text, text.indexOf(p, idx)))));
    idx = text.indexOf(p, idx) + p.length;
  }
  parts.forEach((p, i) => {
    const end = i + 1 < parts.length ? starts[i + 1] : Math.ceil(placedOf(id).to + 6);
    PHRASES.push({ line: id, from: starts[i], to: end, zh: p.trim(), en });
  });
}
// Hold each sentence's last phrase until the next line starts (no blank flicker in short gaps).
for (let i = 0; i < PHRASES.length - 1; i++) {
  if (PHRASES[i + 1].from - PHRASES[i].to < 24) PHRASES[i].to = PHRASES[i + 1].from;
}

// ------------------------------------------------------------------ key moments
const L = LINE;
export const T = {
  // hook
  slideIn: 0,
  scan: at("L01", "39000"),
  quiz: at("L01", "哪一州"),
  jam: onEighth(L.L01.to + 2),
  perak: at("L02", "霹雳"),
  reveal: at("L02", "彭亨"),
  kuantan: at("L03", "关丹"),
  genting: at("L03", "云顶"),
  // 1976
  y1976: L.L04.from,
  kl: at("L04", "吉隆坡"),
  dg: at("L05", "邮政总监"),
  france: at("L05", "法国邮政"),
  officer: at("L05", "官员"),
  nation: at("L05", "全国编号"),
  // machines read digits
  ocr: L.L06.from,
  digits: at("L06", "机器"),
  smooth: at("L06", "分拣更顺"),
  // the rule (BGM drop)
  rule: L.L07.from,
  area: at("L07", "前两位"),
  office: at("L07", "后三位"),
  // the route
  route: L.L08.from,
  north: at("L08", "最北"),
  r01: at("L08", "01"),
  weave: at("L08", "来回绕"),
  r86: at("L08", "86"),
  sea: at("L08", "跨海"),
  r98: at("L08", "98"),
  // exceptions
  except: L.L09.from,
  fraser: at("L09", "福隆港"),
  kedah: at("L09", "吉打"),
  n34950: at("L09", "34950"),
  perak34: at("L09", "霹雳"),
  // not the state line
  neq: L.L10.from,
  // your postcode
  bait: L.L11.from,
  comments: at("L11", "评论区"),
  jamQ: at("L11", "卡件"),
  // outro
  outro: OUTRO_AT.from,
  code: at("OUTRO", "代码"),
  follow: at("OUTRO", "关注我"),
  final: FINAL_HIT,
} as const;

export const SCENES = [
  { id: "hook", from: 0, to: T.y1976 },
  { id: "y1976", from: T.y1976, to: T.ocr },
  { id: "ocr", from: T.ocr, to: T.rule },
  { id: "rule", from: T.rule, to: T.route },
  { id: "route", from: T.route, to: T.except },
  { id: "except", from: T.except, to: T.neq },
  { id: "neq", from: T.neq, to: T.bait },
  { id: "bait", from: T.bait, to: T.outro },
  { id: "outro", from: T.outro, to: DURATION },
] as const;
export type SceneId = (typeof SCENES)[number]["id"];

// ------------------------------------------------------------------ the route
// Main runs of the first two digits, in number order (Pahang's three highland
// codes 39 / 49 / 69 are the exceptions, shown in the next scene). Peninsula
// steps fill 01 → 86 on 16th notes; East Malaysia after "跨海".
const MAIN = POSTCODES.segments.filter((s) => !s.extra);
const PEN = MAIN.filter((s) => Number(s.prefixes[0]) <= 86);
const EAST = MAIN.filter((s) => Number(s.prefixes[0]) > 86);
const spread = (n: number, a: number, b: number) =>
  Array.from({ length: n }, (_, i) => onStep(a + ((b - a) * i) / Math.max(1, n - 1)));
export const ROUTE = [
  ...PEN.map((s, i) => ({ ...s, f: spread(PEN.length, T.r01, T.r86)[i] })),
  ...EAST.map((s, i) => ({ ...s, f: spread(EAST.length, onStep(T.sea + STEP * 2), T.r98)[i] })),
];

// ------------------------------------------------------------------ cues for the self-check
export type CueKind = "cut" | "hit" | "appear" | "accent" | "move";
export const CUES: { f: number; kind: CueKind; what: string }[] = [
  { f: T.scan, kind: "appear", what: "扫描读出 39000" },
  { f: T.quiz, kind: "appear", what: "三个选项弹出" },
  { f: T.jam, kind: "hit", what: "分拣机卡件" },
  { f: T.reveal, kind: "hit", what: "盖章：彭亨 · 金马仑" },
  { f: T.kuantan, kind: "appear", what: "关丹 25503" },
  { f: T.genting, kind: "appear", what: "云顶 69000" },
  { f: T.y1976, kind: "cut", what: "回到 1976" },
  { f: T.kl, kind: "accent", what: "吉隆坡亮起" },
  { f: T.france, kind: "appear", what: "法国邮政来信" },
  { f: T.nation, kind: "accent", what: "全国撒点编号" },
  { f: T.ocr, kind: "cut", what: "扫描仪特写" },
  { f: T.digits, kind: "accent", what: "数字一格格框出" },
  { f: T.rule, kind: "hit", what: "BGM 进拍：43000 砸下" },
  { f: T.area, kind: "accent", what: "前两位：派送区" },
  { f: T.office, kind: "accent", what: "后三位：主派送邮局" },
  { f: T.route, kind: "cut", what: "全马地图" },
  { f: T.north, kind: "accent", what: "最北：玻璃市描边" },
  { f: T.sea, kind: "move", what: "镜头跨海到东马" },
  { f: T.except, kind: "cut", what: "镜头推到彭亨高原" },
  { f: T.fraser, kind: "appear", what: "福隆港 49 亮红" },
  { f: T.kedah, kind: "move", what: "镜头移到吉打霹雳边界" },
  { f: T.n34950, kind: "hit", what: "34950 盖章：吉打" },
  { f: T.neq, kind: "cut", what: "前两位 ≠ 州界" },
  { f: T.bait, kind: "cut", what: "空白信封" },
  { f: T.outro, kind: "cut", what: "代码卡" },
  { f: T.final, kind: "hit", what: "片尾最后一下" },
];

// Every character on screen, for the font downloader and loader.
const two = (l: { zh: string; en: string }) => l.zh + l.en;
export const ALL_TEXT_PC = [
  ...VO.map((l) => l.zh + l.en),
  OUTRO.zh + OUTRO.en,
  ...Object.values(LABELS).flatMap((v) =>
    typeof v === "string" ? [v] : Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : two(x))) : [two(v as { zh: string; en: string })],
  ),
  ...Object.values(STATE_NAMES).map(two),
  ...POSTCODES.perak34.map((r) => r.city + r.postcode),
  ...POSTCODES.segments.map((s) => s.label),
  "0123456789–—·,.:;!?()/≠→←↑↓+-×%#_“”‘’…，。？：；！、",
].join("");

