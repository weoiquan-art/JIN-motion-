// Postcode 的时间表（第三版，Music-First，2026-12-02）。
//
// 先有拍子，再放旁白。两个版本各有一套拍点时钟（clock.ts）：
//   eleven  = 音频库 trap_01，90 BPM，808 大 Drop 在 21.02 s（第 31 拍）；
//   classic = PenangBridge 的 BGM，112.79 BPM，第一记满能量重拍在 17.43 s（第 32 拍）。
// 旁白按句做成“块”（三句在录音里真有停顿的地方再切开：L08 在“排到”前、L09 在“吉打”前、
// L11 在“评论区”前），用动态规划把每块放进拍点插槽：
//   · 每块有一个锚点，落在拍上。默认是第一个字；三块是关键词：“彭亨”落在盖章那一拍、
//     “34950”落在第二个盖章那一拍、“卡件”落在红灯那一拍；L08 后半句的“86”落在连线
//     跳到柔佛的那一格；
//   · JIN 点名的大切换（Drop 进地图、43000、全马连线、“前两位 ≠ 州界”）锚点落在小节第 1 拍；
//     其他换场景的段落（扫描仪、例外、评论区、片尾）能落在第 1 拍就落，代价小时才让；
//   · 句与句之间留 1–2 拍不说话（目标区间，超出要付代价，见 placeAll）；
//   · Drop 那一拍钉死、不说话：画面闪白甩进 1976 年的全马地图，下一拍旁白才开口。
// 句子里其他要配画面的词（“关丹”“01”“跨海”…）落在离它最近的半拍上；连线每半拍跳一格。
// 画面用 T（整数帧，离拍点最近的一帧），声音用 TX（拍点的精确时间，帧为单位，可带小数）。
// 画面、混音（scripts/gen-audio-postcode.ts）、自检（scripts/check-postcode.ts）共用这份；
// 只用 .ts 后缀的相对 import，不依赖 React。

import { FPS } from "./beat.ts";
import { CLOCKS, type Clock, type Version, VERSIONS } from "./clock.ts";
import { LABELS, OUTRO, STATE_NAMES, VO } from "./content.ts";
import { POSTCODES } from "./postcodes.ts";
import { VO_TIMING } from "./vo-timing.ts";

export type { Version };
export { VERSIONS };

// ------------------------------------------------------------------ text and voice timing
type Timing = {
  durMs: number;
  chunks: readonly { n: number; startMs: number; endMs: number }[];
  pauses: readonly (readonly number[])[];
  real: boolean;
  file: string | null;
};
const timingOf = (id: string) => (id === "OUTRO" ? VO_TIMING.outro : VO_TIMING.lines[id as keyof typeof VO_TIMING.lines]) as unknown as Timing;
const lineOf = (id: string) => VO.find((l) => l.id === id) as (typeof VO)[number];
const textOf = (id: string) => (id === "OUTRO" ? OUTRO.zh : lineOf(id).zh);
const enOf = (id: string) => (id === "OUTRO" ? OUTRO.en : lineOf(id).en);
const isUnit = (c: string) => /[㐀-鿿〇0-9]/.test(c);
const unitsIn = (s: string) => [...s].filter(isUnit).length;

// Cues and captions find a word by counting spoken units in the caption text and reading
// the voice's timing (made from the tts text) at that count, so every phrase of the
// caption must have as many units as the same phrase of the tts.
for (const l of VO) {
  const units = (s: string) => s.replace(/\[邮编:(\d+)\]/g, "$1").split(/(?<=[，。？：；！])/).map(unitsIn).join(",");
  if (units(l.zh) !== units(l.tts)) throw new Error(`${l.id}: caption phrases have ${units(l.zh)} spoken units, tts ${units(l.tts)}`);
}
// ms inside a line's recording at which spoken unit k starts
const unitMs = (id: string, k: number) => {
  const tm = timingOf(id);
  let acc = 0;
  for (const c of tm.chunks) {
    if (k < acc + c.n) return c.startMs + ((k - acc) / c.n) * (c.endMs - c.startMs);
    acc += c.n;
  }
  return tm.durMs;
};
const tokenUnit = (id: string, token: string, occurrence = 0) => {
  const text = textOf(id);
  let idx = -1;
  for (let i = 0; i <= occurrence; i++) idx = text.indexOf(token, idx + 1);
  if (idx < 0) throw new Error(`"${token}" not in ${id}`);
  return unitsIn(text.slice(0, idx));
};

// ------------------------------------------------------------------ voice blocks
export type Block = {
  id: string;
  line: string;
  /** The piece of the line's recording, ms. */
  fromMs: number;
  toMs: number;
  /** Spoken units [u0, u1) of the line. */
  u0: number;
  u1: number;
  /** Caption text of the block. */
  text: string;
  /** Recording under public/ (null: placeholder timing, no voice yet). */
  file: string | null;
};
const SPLITS: Record<string, readonly string[]> = { L08: ["排到"], L09: ["吉打"], L11: ["评论区"] };
const KEEP_MS = 30; // silence kept on each side of a cut
const blocksOf = (line: string): Block[] => {
  const tm = timingOf(line);
  const text = textOf(line);
  const cuts = (SPLITS[line] ?? []).map((tok) => {
    const idx = text.indexOf(tok);
    if (idx < 0) throw new Error(`"${tok}" not in ${line}`);
    const u = unitsIn(text.slice(0, idx));
    const at = unitMs(line, u);
    let best: readonly number[] | null = null;
    for (const p of tm.pauses) if (Math.abs(p[1] - at) <= 300 && (!best || Math.abs(p[1] - at) < Math.abs(best[1] - at))) best = p;
    if (!best) {
      if (tm.real) throw new Error(`${line}: no pause before "${tok}" (${Math.round(at)} ms) to cut the recording at`);
      best = [at - 120, at];
    }
    return { idx, u, a: best[0], b: best[1] };
  });
  const out: Block[] = [];
  let from = { ms: 0, u: 0, idx: 0 };
  cuts.forEach((c, i) => {
    out.push({ id: `${line}${"abc"[i]}`, line, fromMs: from.ms, toMs: c.a + KEEP_MS, u0: from.u, u1: c.u, text: text.slice(from.idx, c.idx), file: tm.file });
    from = { ms: c.b - KEEP_MS, u: c.u, idx: c.idx };
  });
  out.push({ id: cuts.length ? `${line}${"abc"[cuts.length]}` : line, line, fromMs: from.ms, toMs: tm.durMs, u0: from.u, u1: unitsIn(text), text: text.slice(from.idx), file: tm.file });
  return out;
};
export const BLOCKS: Record<string, Block> = Object.fromEntries([...VO.map((l) => l.id), "OUTRO"].flatMap(blocksOf).map((b) => [b.id, b]));

// ------------------------------------------------------------------ the route (shared geometry)
// Main runs of the first two digits, in number order (Pahang's highland codes 39 / 49 / 69
// are the exceptions, shown later). One run lights per half beat.
const MAIN = POSTCODES.segments.filter((s) => !s.extra);
const PEN = MAIN.filter((s) => Number(s.prefixes[0]) <= 86);
const EAST = MAIN.filter((s) => Number(s.prefixes[0]) > 86);
export const ROUTE_STEP = 0.5; // beats per run
export const ROUTE_RUNS = [...PEN, ...EAST];

// ------------------------------------------------------------------ the slot plan
type Item = {
  id: string;
  block?: Block;
  /** Token whose first spoken unit lands on the beat (default: the block's first unit). */
  anchor?: string;
  /** Anchor on a downbeat (a big scene change). */
  bar?: boolean;
  /** A downbeat if it costs little. */
  preferBar?: boolean;
  /** Beats of silence before it (from the previous item's end): minimum, comfortable maximum. */
  gap: readonly [number, number];
  fixed?: "drop";
  /** The anchor follows the route: "86" lands on the run that lights 79–86. */
  lock?: "route86";
};
const PLAN: Item[] = [
  { id: "L01", block: BLOCKS.L01, gap: [0, 1.5] },
  { id: "JAM", gap: [0.5, 2.5], preferBar: true },
  { id: "L02", block: BLOCKS.L02, anchor: "彭亨", gap: [0.75, 2], preferBar: true },
  { id: "L03", block: BLOCKS.L03, gap: [1, 2.5] },
  { id: "DROP", fixed: "drop", gap: [1, 4] },
  { id: "L04", block: BLOCKS.L04, gap: [1, 1.5] },
  { id: "L05", block: BLOCKS.L05, gap: [1, 1.5] },
  { id: "L06", block: BLOCKS.L06, gap: [1, 1.5], preferBar: true },
  // the big scene changes JIN named: 43000, the route, "前两位 ≠ 州界"
  { id: "L07", block: BLOCKS.L07, gap: [1, 2.5], bar: true },
  { id: "L08a", block: BLOCKS.L08a, gap: [1, 2.5], bar: true },
  { id: "L08b", block: BLOCKS.L08b, anchor: "86", gap: [0.25, 3], lock: "route86" },
  { id: "L09a", block: BLOCKS.L09a, gap: [1, 2], preferBar: true },
  { id: "L09b", block: BLOCKS.L09b, anchor: "34950", gap: [0.25, 1.5] },
  { id: "L10", block: BLOCKS.L10, gap: [1, 2.5], bar: true },
  { id: "L11a", block: BLOCKS.L11a, gap: [1, 2], preferBar: true },
  { id: "L11b", block: BLOCKS.L11b, anchor: "卡件", gap: [0.25, 1.5] },
  { id: "OUTRO", block: BLOCKS.OUTRO, gap: [1, 2], preferBar: true },
  // the last hit on a downbeat: the music plays on under the code card until then
  { id: "FINAL", gap: [0.5, 3.5], bar: true },
];

export type Placed = {
  id: string;
  /** Beat the anchor lands on. */
  beat: number;
  /** Seconds: where the block's recording starts / ends in the film (events: start = end). */
  start: number;
  end: number;
  block?: Block;
  anchor?: string;
};

// Dynamic programming over anchor beats, item by item. Cost: 0.5 per beat of silence over
// the minimum; past the comfortable maximum 2 + 3·overflow per beat more (quadratic, so
// spare beats spread out instead of piling up in one pause); 1.2 for a "preferBar" item
// off the downbeat; 0.4 per beat of film length. A gap under its minimum is not allowed.
const placeAll = (clock: Clock): Placed[] => {
  const P = clock.period;
  const anchorOff = (it: Item) => (it.block ? (unitMs(it.block.line, it.anchor ? tokenUnit(it.block.line, it.anchor) : it.block.u0) - it.block.fromMs) / 1000 : 0);
  const durOf = (it: Item) => (it.block ? (it.block.toMs - it.block.fromMs) / 1000 : 0);
  const snapHalf = (s: number) => Math.round(clock.beatAt(s * FPS) * 2) / 2;
  type Node = { beat: number; start: number; end: number; cost: number; back: number };
  const layers: Node[][] = [];
  let prev: Node[] = [{ beat: -Infinity, start: 0, end: 0, cost: 0, back: -1 }];
  for (const it of PLAN) {
    const off = anchorOff(it);
    const dur = durOf(it);
    const nodes = new Map<number, Node>();
    prev.forEach((p, pi) => {
      let cands: number[] = [];
      if (it.fixed === "drop") cands = [clock.dropBeat];
      else if (it.lock === "route86") {
        const a = BLOCKS.L08a;
        const t01 = p.start + (unitMs("L08", tokenUnit("L08", "01")) - a.fromMs) / 1000;
        cands = [snapHalf(t01) + ROUTE_STEP * (PEN.length - 1)];
      } else {
        const lo = Math.floor(clock.beatAt((p.end + it.gap[0] * P + off) * FPS));
        for (let b = lo; b <= lo + 16; b++) if (!it.bar || clock.isBar(b)) cands.push(b);
      }
      for (const beat of cands) {
        const start = clock.t(beat) - off;
        const gap = (start - p.end) / P;
        if (start < 0 || gap < it.gap[0] - 0.02) continue;
        let c = p.cost + 0.5 * (gap - it.gap[0]);
        if (gap > it.gap[1]) c += 3 * (gap - it.gap[1]) ** 2 + 2 * (gap - it.gap[1]);
        if (it.preferBar && !clock.isBar(beat)) c += 1.2;
        if (it.id === "FINAL") c += 0.4 * beat;
        const cur = nodes.get(beat);
        if (!cur || c < cur.cost) nodes.set(beat, { beat, start, end: start + dur, cost: c, back: pi });
      }
    });
    prev = [...nodes.values()];
    if (!prev.length) throw new Error(`${clock.version}: no room for ${it.id}`);
    layers.push(prev);
  }
  let k = prev.reduce((bi, n, i) => (n.cost < prev[bi].cost ? i : bi), 0);
  const out: Placed[] = [];
  for (let i = PLAN.length - 1; i >= 0; i--) {
    const n = layers[i][k];
    out.unshift({ id: PLAN[i].id, beat: n.beat, start: n.start, end: n.end, block: PLAN[i].block, anchor: PLAN[i].anchor });
    k = n.back;
  }
  return out;
};

// ------------------------------------------------------------------ one version's timeline
export type CueKind = "cut" | "hit" | "appear" | "accent" | "move";
export type Phrase = { line: string; from: number; to: number; zh: string; en: string };
export type RouteStep = (typeof ROUTE_RUNS)[number] & { beat: number; f: number; x: number };

const buildTimeline = (version: Version) => {
  const clock = CLOCKS[version];
  const items = placeAll(clock);
  const item = (id: string) => items.find((x) => x.id === id) as Placed;
  const at = (beat: number) => Math.round(clock.f(beat));
  const snapHalf = (s: number) => Math.round(clock.beatAt(s * FPS) * 2) / 2;
  // film seconds at which a token is spoken
  const wordS = (line: string, token: string, occurrence = 0) => {
    const u = tokenUnit(line, token, occurrence);
    const blk = items.find((x) => x.block && x.block.line === line && u >= x.block.u0 && u < x.block.u1) as Placed;
    if (!blk?.block) throw new Error(`${line}: no block for "${token}"`);
    return blk.start + (unitMs(line, u) - blk.block.fromMs) / 1000;
  };
  const word = (line: string, token: string, occurrence = 0) => snapHalf(wordS(line, token, occurrence));
  const beatOf = (id: string) => item(id).beat;

  // ---------------- key moments, in beats
  const L03end = clock.beatAt(item("L03").end * FPS);
  const drop = clock.dropBeat;
  const sort = Math.ceil(L03end + 0.5);
  const B = {
    scan: word("L01", "39000"),
    quiz: word("L01", "哪一州"),
    jam: beatOf("JAM"),
    perak: word("L02", "霹雳"),
    reveal: beatOf("L02"),
    kuantan: word("L03", "关丹"),
    genting: word("L03", "云顶"),
    // the three Pahang letters drop into one bin, one per beat, if the intro has room
    sort: sort + 2 <= drop - 1 ? sort : NaN,
    build: drop - 4,
    drop,
    y1976: drop,
    year: beatOf("L04"),
    kl: word("L04", "吉隆坡"),
    dg: word("L05", "邮政总监"),
    france: word("L05", "法国邮政"),
    officer: word("L05", "官员"),
    nation: word("L05", "全国编号"),
    ocr: beatOf("L06"),
    digits: word("L06", "机器"),
    smooth: word("L06", "分拣更顺"),
    rule: beatOf("L07"),
    area: word("L07", "前两位"),
    office: word("L07", "后三位"),
    route: beatOf("L08a"),
    north: word("L08", "最北"),
    r01: word("L08", "01"),
    r86: beatOf("L08b"),
    sea: word("L08", "跨海"),
    r98: word("L08", "98"),
    except: beatOf("L09a"),
    fraser: word("L09", "福隆港"),
    kedah: word("L09", "吉打"),
    n34950: beatOf("L09b"),
    perak34: word("L09", "霹雳"),
    neq: beatOf("L10"),
    bait: beatOf("L11a"),
    comments: word("L11", "评论区"),
    jamQ: beatOf("L11b"),
    outro: beatOf("OUTRO"),
    code: word("OUTRO", "代码"),
    follow: word("OUTRO", "关注我"),
    final: beatOf("FINAL"),
  };
  type CueName = keyof typeof B | "slideIn";
  const T = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, Number.isNaN(b) ? NaN : at(b)])) as Record<CueName, number>;
  const TX = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, Number.isNaN(b) ? NaN : clock.f(b)])) as Record<CueName, number>;
  T.slideIn = 0;
  TX.slideIn = 0;
  const DURATION = T.final + 45;

  // ---------------- the route: one run per half beat, 01 → 86 on the peninsula, then
  // East Malaysia after the camera has crossed the sea, the last run on "98"
  const eastStep = B.r98 - 2 * ROUTE_STEP >= B.sea + 1.25 ? ROUTE_STEP : 0.25;
  const ROUTE: RouteStep[] = [
    ...PEN.map((s, i) => ({ ...s, beat: B.r01 + ROUTE_STEP * i })),
    ...EAST.map((s, i) => ({ ...s, beat: B.r98 - eastStep * (EAST.length - 1 - i) })),
  ].map((r) => ({ ...r, f: at(r.beat), x: clock.f(r.beat) }));
  if (ROUTE[PEN.length - 1].beat !== B.r86) throw new Error(`${version}: the route does not reach 86 on "86"`);

  // ---------------- scenes (cut on their beat)
  const SCENES = [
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

  // ---------------- voice blocks in the film
  const VOICE = items
    .filter((x) => x.block)
    .map((x) => {
      const b = x.block as Block;
      return { id: x.id, line: b.line, file: b.file, fromMs: b.fromMs, toMs: b.toMs, start: x.start, end: x.end, beat: x.beat, anchor: x.anchor ?? null };
    });

  // ---------------- captions: one phrase at a time, changing on the half-beat nearest its
  // first word (the picture's grid); the English line stays for the whole sentence
  const PHRASES: Phrase[] = [];
  for (const x of items) {
    if (!x.block) continue;
    const b = x.block;
    const parts = b.text.split(/(?<=[，。？：；！])/).filter((p) => [...p].some(isUnit));
    let idx = 0;
    let u = b.u0;
    const starts: number[] = [];
    for (const p of parts) {
      const s = x.start + (unitMs(b.line, u) - b.fromMs) / 1000;
      starts.push(Math.max(starts.length ? starts[starts.length - 1] + 6 : 0, at(snapHalf(s))));
      u += unitsIn(p);
      idx += p.length;
    }
    void idx;
    parts.forEach((p, i) => {
      const end = i + 1 < parts.length ? starts[i + 1] : Math.ceil(x.end * FPS + 6);
      PHRASES.push({ line: b.line, from: starts[i], to: end, zh: p.trim(), en: enOf(b.line) });
    });
  }
  for (let i = 0; i < PHRASES.length - 1; i++) if (PHRASES[i + 1].from - PHRASES[i].to < 24) PHRASES[i].to = PHRASES[i + 1].from;

  // ---------------- cues for the self-check
  const cue = (name: CueName, kind: CueKind, what: string) => ({ name, beat: name === "slideIn" ? NaN : B[name as keyof typeof B], f: T[name], x: TX[name], kind, what });
  const CUES = [
    cue("scan", "appear", "扫描读出 39000"),
    cue("quiz", "appear", "三个选项弹出"),
    cue("jam", "hit", "红框 JAM：分拣机卡件"),
    cue("reveal", "hit", "盖章：彭亨 · 金马仑"),
    cue("kuantan", "appear", "关丹 25503"),
    cue("genting", "appear", "云顶 69000"),
    ...(Number.isNaN(B.sort) ? [] : [cue("sort", "move", "三封信落进彭亨")]),
    cue("drop", "cut", "Drop：闪白甩进 1976 年全马地图"),
    cue("year", "accent", "年份停在 1976"),
    cue("kl", "accent", "吉隆坡亮起"),
    cue("france", "appear", "法国邮政来信"),
    cue("nation", "accent", "全国撒点编号"),
    cue("ocr", "cut", "扫描仪特写"),
    cue("digits", "accent", "数字一格格框出"),
    cue("rule", "cut", "43000 砸下"),
    cue("area", "accent", "前两位：派送区"),
    cue("office", "accent", "后三位：主派送邮局"),
    cue("route", "cut", "全马连线"),
    cue("r01", "accent", "01 玻璃市亮起"),
    cue("r86", "accent", "86 柔佛"),
    cue("sea", "move", "镜头甩过海到东马"),
    cue("r98", "accent", "98 砂拉越"),
    cue("except", "cut", "镜头推到彭亨高原"),
    cue("fraser", "appear", "福隆港 49 亮红"),
    cue("kedah", "move", "镜头移到吉打霹雳边界"),
    cue("n34950", "hit", "盖章：吉打 · Bandar Baru"),
    cue("neq", "hit", "前两位 ≠ 州界 砸字"),
    cue("bait", "cut", "空白信封"),
    cue("jamQ", "hit", "红框 JAM：会不会卡件"),
    cue("outro", "cut", "代码卡"),
    cue("final", "hit", "片尾最后一下"),
  ];

  return {
    version,
    clock,
    items,
    VOICE,
    B,
    T,
    TX,
    at,
    /** Integer frame `beats` beats after a beat (for steps inside a scene). */
    plus: (beat: number, beats: number) => at(beat + beats),
    /** The beat count as frame `frame` shows it (a beat turns on the frame nearest to it, like `at`). */
    beatNow: (frame: number) => clock.beatAt(frame + 0.5),
    SCENES,
    ROUTE,
    PHRASES,
    CUES,
    DURATION,
  };
};

export type Timeline = ReturnType<typeof buildTimeline>;
export type SceneId = Timeline["SCENES"][number]["id"];
export const TIMELINES: Record<Version, Timeline> = { eleven: buildTimeline("eleven"), classic: buildTimeline("classic") };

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
