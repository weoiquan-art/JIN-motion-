// Merdeka 的时间表（第七版，2026-12-20）：片内第几拍发生什么、档案片的哪一段放在哪里、
// 歌的滤波和音量怎么走、蓄力怎么做。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、
// 自检（scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// 第七版：JIN 换了歌（“SLOW MOTION”，见 beat.ts），说第六版的成片已经很好，只换节奏和背景音乐，
// 需要的话小改。画面、字卡文字、顺序都照第六版，只把拍点排到新歌上（JIN 选了“第一个 Drop 给 0 天”）：
//
// 结构（片内拍 = 歌的拍，第 24 拍起 105.56 BPM，一拍 0.568 s，歌从第一帧起完整放一遍，见 beat.ts）：
//   0–120    他的一生（Life.tsx，一场一个镜头，镜头在小节线上切，字卡落在切点、下一个切点前退场，
//            每张 8 拍）：0 窗前的孩子 · 8 七个儿子 · 16 第七个亮起来 · 24 英国（歌的过门）· 32 台灯
//            （38 他低头）· 40 剑桥大门 · 48 1938 伦敦雨夜 · 52 合上箱子 · 56 探照灯（62 全黑，歌压闷
//            两拍）· 64 歌的大副歌冲出来：考场 · 68 他的脸 · 72 拉萨上门 · 80 拉萨摇头 · 84 他点头 ·
//            88 三只手、52 席 · 96 歌的人声进来：百姓的金饰 · 104 签字 · 112 马六甲的手 · 116 他的脸
//   120–128  “还有 558 天”，125–127 一拍一天，踩在歌的过门上
//   128–160  歌的第一个 Drop：0 天、日期、“两万多人”，他走上台（136）、双手搭上讲台和侧脸（148）、
//            主观视角（152）、画出来的大全景（156）
//   160–     带人声的副歌本该进来的一拍压成静音，同一个构图变成 1957 年的真实画面，他同时开口；
//            宣读整段（第四到第六版剪掉的一句放回来），在档案自己的一个换镜头处（61.52 s，两句之间
//            的停顿）剪掉 0.25 s；歌在 192 抽掉鼓，七声落在上面；224 歌自己停一小节，只剩第七声；
//            228 最后的大 Drop 是群众第七次回应

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK, TEXT } from "./content.ts";
import { at, beatAt, beatOf, FPS, frameAt, SONG_FILE, tOf } from "./beat.ts";

const A = ARCHIVE.readA;

/** The cut into the real film: piece A of the archive starts here. */
const MATCH = 160;
/** The last drop: the crowd's seventh answer lands on it. */
const DROP = 228;
/** Archive seconds = film seconds + this, in piece A (his first word 0.15 s after the cut). */
const OFF_A = A.from - tOf(MATCH);
/** Archive seconds = film seconds + this, in piece B (the seventh answer on the last drop). */
const OFF_B = ARCHIVE.seventhAnswer - tOf(DROP);
/** What is left out of the archive between pieces A and B (0.25 s, in the pause before his last phrase). */
export const TRIM = OFF_B - OFF_A;
/** The first film frame of piece B's picture: the archive's own cut in that pause (piece A's last frame is the shot before it). */
const JOIN = Math.floor((ARCHIVE.join - OFF_A) * FPS);
if (!(TRIM > 0.1 && TRIM < 0.6)) throw new Error(`the trim between pieces A and B is ${TRIM.toFixed(3)} s`);

export const B = {
  // 1 the hook: a child at a window in Alor Setar turns his face; the song from its first beat
  open: 0,
  // 2 his life: each shot a limit on him, the twist of fate, or a step towards the role
  sons: 8, // seven sons in a row, counted on the beats (1–6 on beats 10–15)
  seven: 16, // the youngest lights up gold: "7"
  portrait: 20, // the phrase's hardest kick: his portrait (black and white, 1957 or earlier) behind the boy (eighth version)
  england: 24, // 1920, on the song's fill: down from a grey spire to him, small
  lamp: 32, // the song's verse: a lamp at night, a book onto the pile on each of beats 33–37
  books: 33, // (eighth version) close on the pile as the book lands, a book a beat
  study: 37, // (eighth version) close on his face under the lamp; on 38 his head goes down
  bow: 38, // his head goes down and stays down
  gate: 40, // 1925: the college gate opens, out he comes in a gown
  gown: 42, // (eighth version) close on him in the cap and gown, walking into the light
  walkOut: 46, // (eighth version) wide again: he walks on out of the gate
  rain: 48, // London 1938: rain on the window, the law books (eighth version: close, through the glass)
  page: 50, // (eighth version) close on the law book: a page turns on the beat
  recall: 52, // the news of the war: he shuts his case on the beat
  lid: 54, // (eighth version) close on the case: the lid slams on the beat
  war: 56, // 1941: searchlights sweeping on the beats
  fire: 58, // (eighth version) a bomb: his face in the firelight
  fire2: 60, // (eighth version) the next bomb: closer on his face
  night: 61, // (eighth version) wide again, the last bomb
  black: 62, // black; the song muffled for its last two beats before the chorus (it has no gap of its own here)
  exam: 64, // the song's chorus bursts in: the exam hall, his pen goes down on the beat …
  relief: 68, // … his face: he looks up, relieved
  razak: 72, // 1951: Abdul Razak at his door; he shakes his head, points at Razak
  over: 76, // (eighth version) over Razak's shoulder: he shakes his head, points at Razak
  refuse: 80, // Razak points at himself; on the heavy kick of 82 he shakes his head
  nod: 84, // his face: a beat's pause, then the nod
  alliance: 88, // three hands; the 52 seats light up on the beats
  donation: 96, // the song's voice comes in, its sub-bass goes: the people's gold into the box, a piece a beat
  pen: 104, // London, February 1956: the pen on the paper
  melaka: 112, // Melaka: the hands go up on the beats
  face: 116, // his face, his hand up
  days: 120, // "还有 558 天"
  roll: 122, // 558 rolls down …
  tick: 125, // … to 3, then a day a beat, on the song's fill
  // 3 day 0 to the cut, on the song's first drop
  day0: 128,
  date: 130,
  crowd: 132,
  walk: 136, // onto the stage, a step a beat
  wide: 142,
  arrive: 148, // close: his hands come down on the lectern …
  touch: 149,
  name: 150, // … his face in profile, the name ring round his head
  pov: 152, // what he sees: two microphones, the paper, the packed stands
  replica: 156, // the stadium wide, drawn line for line over the archive's; the lines shake
  // 4 the real film
  match: MATCH, // the beat the song's chorus would come in, silenced: the same frame turns into 1957, he speaks 0.15 s later
  quote: 161,
  /** the archive's own cut from the field to the front shot (48.44 s), 1.24 s after the match */
  front: beatAt(ARCHIVE.front.from - OFF_A),
  /** piece B from here (beat 185.2), on the archive's own cut in the pause before his last phrase */
  readB: beatOf(JOIN),
  lastLine: 186, // his last line starts 0.11 s after this beat
  /** the first cheer, where 1957 put it (beat 190.5) */
  cheer: beatAt(ARCHIVE.cheer - OFF_B),
  build: 212, // the song's own build in its drumless bar; the snare roll and the riser
  mute: 224, // the song's own stop bar: all music out, his seventh shout alone
  drop: DROP,
  // the ending
  dropDate: 230,
  title: 236,
  final: 240,
  who: 242,
  credits: 244,
  end: 248,
};

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ shots and cards
/** The shots of his life, in order; each starts on a bar (Life.tsx draws them). */
export const SHOTS = [
  { id: "window", from: B.open },
  { id: "sons", from: B.sons },
  { id: "seven", from: B.seven },
  { id: "portrait", from: B.portrait },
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
/** Archive seconds = film seconds + OFFSET in piece B (from beat 185.2 on): the crowd's seventh answer on the last drop. */
export const OFFSET = OFF_B;
/** Film seconds of an archive time in piece B. */
export const filmOf = (src: number) => src - OFFSET;
/** Film seconds of an archive time in piece A (beats 160–185). */
export const filmOfA = (src: number) => src - OFF_A;
/** The seven shouts in film seconds, film beats and the frames they show on. */
export const SHOUT_T = ARCHIVE.shouts.map(filmOf);
export const SHOUT_BEAT = SHOUT_T.map(beatAt);
export const SHOUT_FRAME = SHOUT_T.map(frameAt);

// ------------------------------------------------------------------ the archive's sound
// Seventh version: piece A from the cut (his first word 0.15 s after it) through his third
// phrase; piece B from the pause before his last phrase, unbroken to the seventh answer; the two
// overlap by a crossfade of the room tone inside that pause, 0.25 s of it left out. Nothing
// before the cut.
export type AudioPiece = { id: string; src: number; dur: number; at: number; fadeIn: number; fadeOut: number };
const XF = 0.2; // A → B: crossfade of the room tone, inside the pause
const B_SRC = A.to - XF + TRIM; // piece B's sound starts here, XF before piece A's ends
export const ARCHIVE_AUDIO: AudioPiece[] = [
  { id: "readA", src: A.from, dur: A.to - A.from, at: tOf(B.match), fadeIn: 0.04, fadeOut: XF },
  { id: "readB", src: B_SRC, dur: ARCHIVE.roarEnd - B_SRC, at: filmOf(B_SRC), fadeIn: XF, fadeOut: 0.5 },
];
{
  const [a, b] = ARCHIVE_AUDIO;
  if (Math.abs(a.at + a.dur - (b.at + XF)) > 0.001) throw new Error(`pieces A and B should overlap by ${XF} s, not ${(a.at + a.dur - b.at).toFixed(3)}`);
  if (A.to - XF < A.voiceEnd + 0.1) throw new Error("piece A fades out before his third phrase has ended");
  if (B_SRC + XF > ARCHIVE.readB.voice - 0.1) throw new Error("piece B fades in over his last phrase");
  if (a.at < tOf(B.match)) throw new Error("the archive's sound would start before the cut into the real film");
  if (A.from < ARCHIVE.narratorOut) throw new Error("piece A would carry the narrator");
}
/** The crowd's seventh answer fades under the drop: full until beat 225, gone by beat 228. */
export const ROAR_FADE = { from: tOf(B.drop + 1), to: tOf(B.drop + 4) };

// ------------------------------------------------------------------ the archive's picture
// Pieces of the archive film, each played at 1× from `src` (seconds) on its first frame. The cut
// lands on the field wide the drawn stadium copies, in sync with his voice from the first frame;
// 1.24 s in, the archive cuts by itself to the front shot of him at the lectern. Seventh version:
// piece A runs on through his third phrase; piece B starts on the archive's own next cut.
export type PicturePiece = { id: string; from: number; to: number; src: number };
export const ARCHIVE_PICTURE: PicturePiece[] = [
  // the field wide, then (the archive's own cuts) the front shot and on, in sync with piece A
  { id: "readA", from: at(B.match), to: JOIN, src: at(B.match) / FPS + OFF_A },
  // from the archive's cut in the pause before his last phrase: picture and sound unbroken to the drop
  { id: "readB", from: JOIN, to: at(B.drop), src: JOIN / FPS + OFF_B },
];
for (let i = 1; i < ARCHIVE_PICTURE.length; i++) {
  if (ARCHIVE_PICTURE[i].from !== ARCHIVE_PICTURE[i - 1].to) throw new Error(`archive picture pieces ${i - 1}/${i} do not meet`);
}
{
  const [pa, pb] = ARCHIVE_PICTURE;
  const half = 0.5 / ARCHIVE.fps; // half an archive frame
  if (pa.src < ARCHIVE.field.from || pa.src > ARCHIVE.front.from) throw new Error("the match cut does not land on the field wide");
  if (pa.src + (pa.to - 1 - pa.from) / FPS > ARCHIVE.join - half) throw new Error("piece A's last frame is not the shot before the archive's cut");
  if (pb.src < ARCHIVE.join + half) throw new Error("piece B's first frame is not the shot after the archive's cut");
}
/** The first film frame that shows the archive's front shot. */
export const FRONT_FRAME = Math.ceil(at(B.match) + (ARCHIVE.front.from - ARCHIVE_PICTURE[0].src) * FPS - 1e-6);

// ------------------------------------------------------------------ the song
// Lowpass cutoff (Hz) and gain (dB) through the film, interpolated (cutoff on a log scale).
// Dry when the cutoff is ≥ 18 kHz. Seventh version, the new song whole from its first beat: open
// to the war; muffled for the black (beats 62–64: the song runs straight into its chorus there,
// so the film makes the gap); open again from the chorus to the cut. On the cut the bar where the
// song's sung chorus would come in is silenced (his voice alone); on the next bar it comes back
// muffled under his voice, opens up a little through the song's drumless part and its build, and
// stops for the song's own stop bar, where only his seventh shout is left.
export const MUSIC = {
  file: SONG_FILE,
  filter: [
    { t: 0, hz: 20000, db: 0 },
    { t: tOf(B.black) - 0.01, hz: 20000, db: 0 },
    { t: tOf(B.black), hz: 300, db: -6 },
    { t: tOf(B.exam) - 0.004, hz: 300, db: -6 },
    { t: tOf(B.exam), hz: 20000, db: 0 },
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
  portrait: "重底鼓：他身后出现国父的黑白肖像",
  spire: "1920：从英国的尖塔摇下来，落到他身上",
  lamp: "台灯，书一拍一本往上堆",
  gate: "剑桥大门打开，他穿着袍子走出来",
  rain: "1938 伦敦雨夜，法律书",
  recall: "战争的消息：他合上箱子",
  searchlights: "1941：探照灯踩着拍子扫过",
  exam: "歌的副歌冲出来（闪白）：考场，他放下笔",
  relief: "他的脸：抬头松一口气",
  razak: "1951：拉萨上门，他摇头，指向拉萨",
  refuse: "拉萨指着自己；第 82 拍重底鼓上摇头",
  nod: "他的脸：停一拍，点头",
  alliance: "三只手握在一起，52 席一拍一拍亮",
  donation: "百姓的金饰落进箱子，一拍一件",
  pen: "1956 伦敦：笔落在纸上",
  hands: "马六甲：人群的手一拍一拍举起",
  face: "他的脸：举起手宣布",
  countdown: "还有 558 天",
};
/** Cuts inside a shot (eighth version: the wide scenes cut to close shots on the drums). */
export const SUBCUTS: { beat: number; what: string }[] = [
  { beat: B.books, what: "特写：书堆，书一拍一本砸下来" },
  { beat: B.study, what: "近景：台灯下他的脸，下一拍低下头" },
  { beat: B.gown, what: "近景：穿长袍、戴方帽的他走进阳光" },
  { beat: B.walkOut, what: "全景：他走出大门" },
  { beat: B.page, what: "特写：法律书翻过一页" },
  { beat: B.lid, what: "特写：箱盖砸下来" },
  { beat: B.fire, what: "炸弹：火光照亮他的脸" },
  { beat: B.fire2, what: "又一颗炸弹：更近的脸" },
  { beat: B.night, what: "远景：最后一颗炸弹" },
  { beat: B.over, what: "过肩（拉萨的肩）：他摇头，指向拉萨" },
];
const cueList: Cue[] = [
  ...SUBCUTS.map((c) => ({ beat: c.beat, frame: at(c.beat), kind: "cut" as const, what: c.what })),
  ...SHOTS.filter((s) => s.from > 0).map((s) => ({ beat: s.from, frame: at(s.from), kind: (s.from === B.exam ? "hit" : "cut") as Cue["kind"], what: SHOT_WHAT[s.id] })),
  ...CAPTIONS.map((c) => ({ beat: c.from, frame: at(c.from), kind: "text" as const, what: TEXT.caps[c.id].zh })),
  ...Array.from({ length: 6 }, (_, i) => ({ beat: B.sons + 2 + i, frame: at(B.sons + 2 + i), kind: "text" as const, what: `第 ${i + 1} 个儿子` })),
  { beat: B.bow, frame: at(B.bow), kind: "move", what: "他低下头" },
  { beat: B.black, frame: at(B.black), kind: "cut", what: "全黑，歌压闷两拍" },
  ...Array.from({ length: B.day0 - B.tick }, (_, i) => ({ beat: B.tick + i, frame: at(B.tick + i), kind: "hit" as const, what: `还有 ${3 - i} 天` })),
  { beat: B.day0, frame: at(B.day0), kind: "cut", what: "第一个 Drop：0 天，1957 年 8 月 31 日" },
  { beat: B.date, frame: at(B.date), kind: "text", what: TEXT.theDate.zh },
  { beat: B.crowd, frame: at(B.crowd), kind: "text", what: TEXT.crowd.zh },
  { beat: B.walk, frame: at(B.walk), kind: "cut", what: "脚步踩上舞台（闪白）" },
  { beat: B.wide, frame: at(B.wide), kind: "cut", what: "全景：走向讲台" },
  { beat: B.arrive, frame: at(B.arrive), kind: "cut", what: "特写：双手搭上讲台" },
  { beat: B.name, frame: at(B.name), kind: "cut", what: "侧脸，名牌圈住他的头" },
  { beat: B.pov, frame: at(B.pov), kind: "cut", what: "他的主观视角：麦克风、讲稿、看台" },
  { beat: B.replica, frame: at(B.replica), kind: "cut", what: "突然切大全景（画的），线条一拍比一拍抖" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "歌骤停：变成 1957 年的真实画面，他同时开口" },
  { beat: B.quote, frame: at(B.quote), kind: "text", what: "宣言引文" },
  { beat: B.front, frame: FRONT_FRAME, kind: "cut", what: "档案自己切到正面，名牌圈住他的头" },
  { beat: B.readB, frame: JOIN, kind: "cut", what: "档案自己的切点：从这里起一刀不剪（之前在停顿里剪掉 0.25 秒）" },
  ...SHOUT_FRAME.map((f, k) => ({ beat: SHOUT_BEAT[k], frame: f, kind: "shout" as const, what: `第 ${k + 1} 声 Merdeka（原样）` })),
  { beat: B.drop, frame: at(B.drop), kind: "hit", what: "最后的大 Drop：闪白，金色新月（之后 11 角星一拍亮一个角）" },
  { beat: B.title, frame: at(B.title), kind: "text", what: TEXT.title.zh },
  { beat: B.final, frame: at(B.final), kind: "text", what: TEXT.final.zh },
  { beat: B.who, frame: at(B.who), kind: "text", what: TEXT.name.zh },
  { beat: B.credits, frame: at(B.credits), kind: "text", what: "出处" },
];
export const CUES = cueList.sort((a, b) => a.frame - b.frame);

export const ALL_TEXT = ALL_TEXT_MK;
