// Merdeka 的时间表（第六版，2026-12-17）：片内第几拍发生什么、档案片的哪一段放在哪里、
// 歌的滤波和音量怎么走、蓄力怎么做。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、
// 自检（scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// JIN 看完第五版（316 秒）：开头 15 秒才出第一个字太长；“没人想到这个孩子会改变这个国家”的钩子
// 很好；画面和字的节奏不同步看了不舒服；整体偏慢；歌最好只放一遍。JIN 认可的分镜（案例记录
// 第六版）：每张字卡只讲他的限制、让他当上领袖的机缘巧合、走向国父的一步；只有他有脸；切真片
// 之前先给他的主观视角，再突然切一个和档案全景一笔一笔对齐的画出来的大全景，线条抖起来，变成
// 1957 年的真实画面。
//
// 结构（片内拍 = 歌的拍，124 BPM，一拍 0.484 s，歌从第一帧起完整放一遍，见 beat.ts）：
//   0–132    他的一生（Life.tsx，一场一个镜头，镜头在小节线上切，字卡落在切点、下一个切点前退场）：
//            0 窗前的孩子转过脸 · 8 七个儿子 · 16 第七个亮起来 · 24 英国 · 32 台灯（40 底鼓抽空，
//            他低头）· 44 第一次 Drop：剑桥大门 · 52 1938 伦敦雨夜 · 60 合上箱子 · 64 探照灯
//            （72 底鼓抽空，全黑）· 76 考场 · 80 他的脸 · 84 拉萨上门 · 92 拉萨摇头 · 96 他点头 ·
//            100 三只手、52 席 · 108 百姓的金饰 · 116 签字 · 124 马六甲的手 · 128 他的脸 ·
//            132 “还有 558 天”，137–139 一拍一天
//   140–184  0 天、日期、“两万多人”、歌自己的静音小节（152）、第二次 Drop 他走上台（156）、
//            双手搭上讲台和侧脸（172）、主观视角（176）、画出来的大全景（180）
//   184–     鼓点骤停（歌的过门小节压成静音），同一个构图变成 1957 年的真实画面，他同时开口；
//            之后和第四版完全一样，只是整体往后移了 32 拍

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK, TEXT } from "./content.ts";
import { at, FPS, frameAt, P, tOf } from "./beat.ts";

const A = ARCHIVE.readA;

export const B = {
  // 1 the hook: a child at a window in Alor Setar turns his face; the song from its first beat
  open: 0,
  // 2 his life: each shot a limit on him, the twist of fate, or a step towards the role
  sons: 8, // seven sons in a row, counted on the beats (1–6 on beats 10–15)
  seven: 16, // the youngest lights up gold: "7"
  england: 24, // 1920: down from a grey spire to him, small
  lamp: 32, // a lamp at night, the books piling up a beat each
  kick1: 40, // the song's kick drops out: his head goes down
  gate: 44, // the first drop: the college gate opens, out he comes in a gown
  rain: 52, // London 1938: rain on the window, the law books
  recall: 60, // the news of the war: he shuts his case on the beat
  war: 64, // 1941: searchlights sweeping on the beats
  black: 72, // the song's kick drops out: black
  exam: 76, // the exam hall: his pen goes down on the beat …
  relief: 80, // … his face: he looks up, relieved
  razak: 84, // 1951: Abdul Razak at his door; he shakes his head, points at Razak
  refuse: 92, // Razak shakes his head, points at himself
  nod: 96, // his face: a beat's pause, then the nod
  alliance: 100, // three hands; the 52 seats light up on the beats
  donation: 108, // the people's gold into the box, a piece a beat
  pen: 116, // London, February 1956: the pen on the paper
  melaka: 124, // Melaka: the hands go up on the beats
  face: 128, // his face, his hand up
  days: 132, // "还有 558 天"
  roll: 134, // 558 rolls down …
  tick: 137, // … to 3, then a day a beat
  // 3 day 0 to the cut (the fourth version's, 32 beats later, with a new run-up to the cut)
  day0: 140,
  date: 142,
  crowd: 148,
  quiet: 152, // the song's own silent bar
  walk: 156, // the second drop: onto the stage, a step a beat
  wide: 164,
  arrive: 172, // close: his hands come down on the lectern …
  touch: 173,
  name: 174, // … his face in profile, the name ring round his head
  pov: 176, // what he sees: two microphones, the paper, the packed stands
  replica: 180, // the stadium wide, drawn line for line over the archive's; the lines shake
  // 4 the real film: as the fourth version from here on, 32 beats later
  match: 184, // the drum stops dead: the same frame turns into 1957, he speaks 0.15 s later
  quote: 185,
  /** the archive's own cut from the field to the front shot (48.44 s), 1.24 s after the match */
  front: 184 + (ARCHIVE.front.from - A.from) / P,
  readB: 197,
  lastLine: 207,
  cheer: 212,
  build: 240,
  mute: 252,
  drop: 256,
  // the ending
  dropDate: 258,
  title: 264,
  final: 268,
  who: 270,
  credits: 272,
  end: 276,
};

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ shots and cards
/** The shots of his life, in order; each starts on a bar (Life.tsx draws them). */
export const SHOTS = [
  { id: "window", from: B.open },
  { id: "sons", from: B.sons },
  { id: "seven", from: B.seven },
  { id: "spire", from: B.england },
  { id: "lamp", from: B.lamp },
  { id: "gate", from: B.gate },
  { id: "rain", from: B.rain },
  { id: "recall", from: B.recall },
  { id: "searchlights", from: B.war },
  { id: "exam", from: B.exam },
  { id: "relief", from: B.relief },
  { id: "razak", from: B.razak },
  { id: "refuse", from: B.refuse },
  { id: "nod", from: B.nod },
  { id: "alliance", from: B.alliance },
  { id: "donation", from: B.donation },
  { id: "pen", from: B.pen },
  { id: "hands", from: B.melaka },
  { id: "face", from: B.face },
  { id: "countdown", from: B.days },
].map((s, i, all) => ({ ...s, to: i + 1 < all.length ? all[i + 1].from : B.day0 }));
export type ShotId = (typeof SHOTS)[number]["id"];
for (const s of SHOTS) if (s.from % 4 !== 0) throw new Error(`shot ${s.id} does not start on a bar`);

type CapId = keyof typeof TEXT.caps;
/** Each card lands on a cut (`from`) and is gone on a later cut (`to`), beats; one at a time, in order. */
export const CAPTIONS: { id: CapId; from: number; to: number }[] = [
  { id: "child", from: B.open, to: B.sons },
  { id: "son", from: B.seven, to: B.england },
  { id: "england", from: B.england, to: B.lamp },
  { id: "tutor", from: B.lamp, to: B.gate },
  { id: "degree", from: B.gate, to: B.rain },
  { id: "bar", from: B.rain, to: B.war },
  { id: "invasion", from: B.war, to: B.exam },
  { id: "lawyer", from: B.exam, to: B.razak },
  { id: "razak", from: B.razak, to: B.refuse },
  { id: "agrees", from: B.refuse, to: B.alliance },
  { id: "alliance", from: B.alliance, to: B.donation },
  { id: "donation", from: B.donation, to: B.pen },
  { id: "signs", from: B.pen, to: B.melaka },
  { id: "announces", from: B.melaka, to: B.days },
];
{
  const cuts = new Set([...SHOTS.map((s) => s.from), B.day0]);
  for (let i = 0; i < CAPTIONS.length; i++) {
    const c = CAPTIONS[i];
    if (c.to - c.from < 8) throw new Error(`card ${c.id} is up for less than 8 beats`);
    if (i > 0 && c.from < CAPTIONS[i - 1].to) throw new Error(`card ${c.id} comes before ${CAPTIONS[i - 1].id} has gone`);
    if (!cuts.has(c.from) || !cuts.has(c.to)) throw new Error(`card ${c.id} does not land and leave on cuts`);
  }
  if (Object.keys(TEXT.caps).length !== CAPTIONS.length) throw new Error("every card needs its time");
}

/** The year at the top of his life: it changes on the cuts (null: none; `from` rolls up to it). */
export const YEARS: { at: number; year: number | null; from?: number; rollTo?: number }[] = [
  { at: B.open, year: null },
  { at: B.sons, year: 1903 },
  // the seventh son: the big gold "7" takes the top of the picture
  { at: B.seven, year: null },
  { at: B.england, year: 1920 },
  { at: B.gate, year: 1925 },
  { at: B.rain, year: 1938 },
  { at: B.recall, year: 1939 },
  { at: B.war, year: 1941 },
  // the exam: 1924 (he enters the Inner Temple) rolls to 1949, 25 years, landing as the pen goes down
  { at: B.exam, year: 1949, from: 1924, rollTo: B.exam + 2 },
  { at: B.razak, year: 1951 },
  { at: B.alliance, year: 1955 },
  // the donation: the accounts disagree on the year (1954, 1956, 1957), so none
  { at: B.donation, year: null },
  { at: B.pen, year: 1956 },
  { at: B.days, year: null },
];
for (const y of YEARS) if (!SHOTS.some((s) => s.from === y.at)) throw new Error(`the year ${y.year} does not change on a cut`);

// ------------------------------------------------------------------ the 558 days
const DAY = 86400000;
const D_DAY = Date.UTC(1957, 7, 31);
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
/** Days to go as the counter shows them on beat b (fractional beats allowed). */
export const daysAt = (b: number) => {
  if (b < B.roll) return 558;
  if (b < B.tick) return Math.round(558 + (3 - 558) * smoother((b - B.roll) / (B.tick - B.roll)));
  if (b < B.day0) return 3 - (Math.floor(b) - B.tick);
  return 0;
};
/** The date that many days before 31 Aug 1957, as dd.mm.yyyy. */
export const dateOfDays = (days: number) => {
  const d = new Date(D_DAY - days * DAY);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
};
/** Day n of the 558 (0 = 20 Feb 1956, the day he named the date in Melaka) of a date. */
export const dayOf = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1956, 1, 20)) / DAY);
if (dayOf(1957, 8, 31) !== 558) throw new Error(`days: ${dayOf(1957, 8, 31)} ≠ 558`);
if (B.day0 - B.tick !== 3) throw new Error("the last three days are one a beat");

// ------------------------------------------------------------------ where the archive sits
/** Archive seconds = film seconds + OFFSET from piece B on: the crowd's seventh answer on the last drop. */
export const OFFSET = ARCHIVE.seventhAnswer - tOf(B.drop);
/** Film seconds of an archive time in the unbroken part (piece B). */
export const filmOf = (src: number) => src - OFFSET;
/** The seven shouts in film seconds, film beats and the frames they show on. */
export const SHOUT_T = ARCHIVE.shouts.map(filmOf);
export const SHOUT_BEAT = SHOUT_T.map((t) => t / tOf(1));
export const SHOUT_FRAME = SHOUT_T.map(frameAt);

// ------------------------------------------------------------------ the archive's sound
// As in the second and fourth versions: piece A from the cut (his first word 0.15 s after it),
// piece B unbroken from the pause before his third phrase to the seventh answer. Nothing before
// the cut.
export type AudioPiece = { id: string; src: number; dur: number; at: number; fadeIn: number; fadeOut: number };
const XF = 0.2; // A → B: crossfade of the room tone, inside the pauses
export const ARCHIVE_AUDIO: AudioPiece[] = [
  { id: "readA", src: A.from, dur: A.to - A.from, at: tOf(B.match), fadeIn: 0.04, fadeOut: XF },
  { id: "readB", src: ARCHIVE.readB.from, dur: ARCHIVE.roarEnd - ARCHIVE.readB.from, at: filmOf(ARCHIVE.readB.from), fadeIn: XF, fadeOut: 0.5 },
];
{
  const [a, b] = ARCHIVE_AUDIO;
  if (Math.abs(a.at + a.dur - (b.at + XF)) > 0.03) throw new Error(`pieces A and B should overlap by ${XF} s, not ${(a.at + a.dur - b.at).toFixed(3)}`);
  if (filmOf(ARCHIVE.readB.voice) - (tOf(B.match) + A.voiceEnd - A.from) < 0.5) throw new Error("no breath between pieces A and B");
  if (a.at < tOf(B.match)) throw new Error("the archive's sound would start before the cut into the real film");
  if (A.from < ARCHIVE.narratorOut) throw new Error("piece A would carry the narrator");
}
/** The crowd's seventh answer fades under the drop: full until beat 225, gone by beat 228. */
export const ROAR_FADE = { from: tOf(B.drop + 1), to: tOf(B.drop + 4) };

// ------------------------------------------------------------------ the archive's picture
// Pieces of the archive film, each played at 1× from `src` (seconds) on its first frame. Sixth
// version: the cut lands on the field wide the drawn stadium copies, in sync with his voice from
// the first frame (the fifth version's side shot ran about 10 s ahead of his voice); 1.24 s in,
// the archive cuts by itself to the front shot of him at the lectern.
export type PicturePiece = { id: string; from: number; to: number; src: number };
const srcA = (frame: number) => A.from + (frame / FPS - tOf(B.match));
export const ARCHIVE_PICTURE: PicturePiece[] = [
  // the field wide, then (the archive's own cut) the front shot, in sync with piece A
  { id: "field", from: at(B.match), to: at(B.readB), src: srcA(at(B.match)) },
  // from here the archive's own picture and sound, unbroken, to the drop
  { id: "readB", from: at(B.readB), to: at(B.drop), src: at(B.readB) / FPS + OFFSET },
];
for (let i = 1; i < ARCHIVE_PICTURE.length; i++) {
  if (ARCHIVE_PICTURE[i].from !== ARCHIVE_PICTURE[i - 1].to) throw new Error(`archive picture pieces ${i - 1}/${i} do not meet`);
}
{
  const [field] = ARCHIVE_PICTURE;
  if (field.src < ARCHIVE.field.from || field.src > ARCHIVE.front.from) throw new Error("the match cut does not land on the field wide");
  if (field.src + (field.to - field.from) / FPS > ARCHIVE.front.to) throw new Error("the first piece runs past the front shot");
}
/** The first film frame that shows the archive's front shot. */
export const FRONT_FRAME = Math.ceil(at(B.match) + (ARCHIVE.front.from - ARCHIVE_PICTURE[0].src) * FPS - 1e-6);

// ------------------------------------------------------------------ the song
// Lowpass cutoff (Hz) and gain (dB) through the film, interpolated (cutoff on a log scale).
// Dry when the cutoff is ≥ 18 kHz. Sixth version: the song whole from its first beat (JIN: the
// opening must not drag), to the cut. On the cut the song's fill bar is silenced (the drum stops
// dead, his voice alone); on its next bar (song beat 188) it comes back muffled under his voice;
// from there as the fourth version.
export const MUSIC = {
  file: "merdeka/song.mp3",
  filter: [
    { t: 0, hz: 20000, db: 0 },
    { t: tOf(B.match) - 0.01, hz: 20000, db: 0 },
    { t: tOf(B.match), hz: 20000, db: -80 },
    { t: tOf(B.match + 4) - 0.004, hz: 320, db: -80 },
    { t: tOf(B.match + 4), hz: 320, db: -10 },
    { t: tOf(B.match + 6), hz: 320, db: -4 },
    { t: tOf(B.cheer) - 0.004, hz: 320, db: -4 },
    { t: tOf(B.cheer), hz: 380, db: -6 },
    { t: tOf(B.build), hz: 1000, db: -2 },
    { t: tOf(B.mute) - 0.03, hz: 3000, db: 2 },
    { t: tOf(B.mute), hz: 3000, db: -80 },
    { t: tOf(B.drop) - 0.004, hz: 3000, db: -80 },
    { t: tOf(B.drop), hz: 20000, db: 0 },
    { t: tOf(B.end - 3), hz: 20000, db: 0 },
    { t: tOf(B.end + 0.5), hz: 20000, db: -60 },
  ],
};
for (let i = 1; i < MUSIC.filter.length; i++) if (MUSIC.filter[i].t <= MUSIC.filter[i - 1].t) throw new Error(`music keys out of order at ${i}`);
/** Under each shout (his voice), the music and the build duck by this much. */
export const DUCK = { db: -11, before: 0.06, hold: 0.85, release: 0.35 };
/** The build: a snare roll on the song's grid, faster each bar, and a rising noise. */
export const BUILD = {
  roll: [
    { from: B.build, to: B.build + 4, step: 0.5 },
    { from: B.build + 4, to: B.build + 8, step: 0.25 },
    { from: B.build + 8, to: B.mute, step: 0.125 },
  ],
  riser: { from: B.build, to: B.mute, hz0: 400, hz1: 7000 },
};
/** Footsteps: a heel strike on every beat of the walk onto the stage; the last step brings the feet together. */
export const STEPS = Array.from({ length: B.arrive - B.walk + 1 }, (_, i) => B.walk + i);

// ------------------------------------------------------------------ cues for the self-check
// kinds "text" and "move" are listed for the record only (a fade or a small movement, not a cut the check can see)
export type Cue = { beat: number; frame: number; kind: "cut" | "shout" | "text" | "hit" | "move"; what: string };
const SHOT_WHAT: Record<string, string> = {
  sons: "七个儿子排成一排（1–6 一拍一个）",
  seven: "第七个亮起金光：7",
  spire: "1920：从英国的尖塔摇下来，落到他身上",
  lamp: "台灯，书一拍一本往上堆",
  gate: "第一次 Drop：剑桥大门打开（闪白）",
  rain: "1938 伦敦雨夜，法律书",
  recall: "战争的消息：他合上箱子",
  searchlights: "1941：探照灯踩着拍子扫过",
  exam: "考场：他放下笔",
  relief: "他的脸：抬头松一口气",
  razak: "1951：拉萨上门，他摇头，指向拉萨",
  refuse: "拉萨摇头，指着自己",
  nod: "他的脸：停一拍，点头",
  alliance: "三只手握在一起，52 席一拍一拍亮",
  donation: "百姓的金饰落进箱子，一拍一件",
  pen: "1956 伦敦：笔落在纸上",
  hands: "马六甲：人群的手一拍一拍举起",
  face: "他的脸：举起手宣布",
  countdown: "还有 558 天",
};
const cueList: Cue[] = [
  ...SHOTS.filter((s) => s.from > 0).map((s) => ({ beat: s.from, frame: at(s.from), kind: (s.from === B.gate ? "hit" : "cut") as Cue["kind"], what: SHOT_WHAT[s.id] })),
  ...CAPTIONS.map((c) => ({ beat: c.from, frame: at(c.from), kind: "text" as const, what: TEXT.caps[c.id].zh })),
  ...Array.from({ length: 6 }, (_, i) => ({ beat: B.sons + 2 + i, frame: at(B.sons + 2 + i), kind: "text" as const, what: `第 ${i + 1} 个儿子` })),
  { beat: B.kick1, frame: at(B.kick1), kind: "move", what: "底鼓抽空：他低下头" },
  { beat: B.black, frame: at(B.black), kind: "cut", what: "底鼓抽空：全黑" },
  ...Array.from({ length: B.day0 - B.tick }, (_, i) => ({ beat: B.tick + i, frame: at(B.tick + i), kind: "hit" as const, what: `还有 ${3 - i} 天` })),
  { beat: B.day0, frame: at(B.day0), kind: "cut", what: "0 天：1957 年 8 月 31 日" },
  { beat: B.date, frame: at(B.date), kind: "text", what: TEXT.theDate.zh },
  { beat: B.crowd, frame: at(B.crowd), kind: "text", what: TEXT.crowd.zh },
  { beat: B.walk, frame: at(B.walk), kind: "cut", what: "第二次 Drop：脚步踩上舞台" },
  { beat: B.wide, frame: at(B.wide), kind: "cut", what: "全景：走向讲台" },
  { beat: B.arrive, frame: at(B.arrive), kind: "cut", what: "特写：双手搭上讲台" },
  { beat: B.name, frame: at(B.name), kind: "cut", what: "侧脸，名牌圈住他的头" },
  { beat: B.pov, frame: at(B.pov), kind: "cut", what: "他的主观视角：麦克风、讲稿、看台" },
  { beat: B.replica, frame: at(B.replica), kind: "cut", what: "突然切大全景（画的），线条一拍比一拍抖" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "鼓点骤停：变成 1957 年的真实画面，他同时开口" },
  { beat: B.quote, frame: at(B.quote), kind: "text", what: "宣言引文" },
  { beat: B.front, frame: FRONT_FRAME, kind: "cut", what: "档案自己切到正面，名牌圈住他的头" },
  { beat: B.readB, frame: at(B.readB), kind: "cut", what: "档案从这里起一刀不剪" },
  ...SHOUT_FRAME.map((f, k) => ({ beat: SHOUT_BEAT[k], frame: f, kind: "shout" as const, what: `第 ${k + 1} 声 Merdeka（原样）` })),
  { beat: B.drop, frame: at(B.drop), kind: "hit", what: "最后的大 Drop：闪白，金色新月（之后 11 角星一拍亮一个角）" },
  { beat: B.title, frame: at(B.title), kind: "text", what: TEXT.title.zh },
  { beat: B.final, frame: at(B.final), kind: "text", what: TEXT.final.zh },
  { beat: B.who, frame: at(B.who), kind: "text", what: TEXT.name.zh },
  { beat: B.credits, frame: at(B.credits), kind: "text", what: "出处" },
];
export const CUES = cueList.sort((a, b) => a.frame - b.frame);

export const ALL_TEXT = ALL_TEXT_MK;
