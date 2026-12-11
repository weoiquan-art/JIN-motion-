// Merdeka 的时间表（第五版，2026-12-11）：片内第几拍发生什么、档案片的哪一段放在哪里、
// 歌的滤波和音量怎么走、蓄力怎么做。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、
// 自检（scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// JIN 看完第四版：0 天之后全部不变；开头不能剧透（不出现 Merdeka、讲台、人群、独立），改成童年：
// 吉打，小时候的他望着窗外；1903 到 1956 年的每个事件里他本人是画面中心，用第三视角看他亲身做事，
// 字卡只作辅助。分镜表 JIN 确认过（案例记录第五版）。
//
// 结构（片内拍，124 BPM，一拍 0.484 s；歌怎么拼长见 beat.ts SONG_BARS）：
//   0–52     开头（Childhood.tsx）：暗屋里百叶窗透进几道光；第 8 拍他推开窗（歌从这拍进来，压闷）；
//            第 20 拍侧面，下巴搁在手臂上看白鹭；第 32 拍过肩看窗外的稻田、椰树、白鹭，他伸手
//            摸风（第 34 拍字幕）；第 48 拍底鼓抽空，镜头穿过窗口飞向地平线
//   52–516   他的一生（Life.tsx，一场一个事件，镜头在小节线上切）：
//            52 1920 年出海（第一次 Drop，汽笛）· 84 剑桥 · 116 瓜拉尼浪的沼泽 · 148 1938 年伦敦 ·
//            180 1941 年 12 月 8 日夜（第 196 拍歌落进 I′、压闷，第 224 拍底鼓抽空）· 228 日据 ·
//            276 1946–1949 年 · 308 1951 年 · 340 1955 年大选 · 388 华玲（第 404 拍压闷，
//            第 432 拍底鼓抽空）· 436 1956 年伦敦 · 468 马六甲（第 504 拍“还有 558 天”，第 508 拍
//            滚到 3，第 513–515 拍一拍一天）
//   516–     0 天、走上讲台、切真片、七声、最后的大 Drop、结尾：和第四版完全一样，只是整体往后
//            移了 408 拍（V4 + SHIFT）

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK, TEXT } from "./content.ts";
import { at, FPS, frameAt, tOf } from "./beat.ts";

/** The fourth version's beats from day 0 on (its film beats), unchanged; here they are SHIFT later. */
const V4 = {
  // day 0, the stadium waiting
  day0: 108,
  date: 110,
  crowd: 116,
  // the walk and the lectern
  walk: 124,
  wide: 132,
  arrive: 140,
  touch: 141,
  name: 142,
  frame: 148,
  // the real film
  match: 152,
  quote: 153,
  front: 160,
  readB: 165,
  lastLine: 175,
  cheer: 180,
  build: 208,
  mute: 220,
  drop: 224,
  // the ending
  dropDate: 226,
  title: 232,
  final: 236,
  who: 238,
  credits: 240,
  end: 244,
};
export const SHIFT = 408;
const after = Object.fromEntries(Object.entries(V4).map(([k, v]) => [k, v + SHIFT])) as { [K in keyof typeof V4]: number };

export const B = {
  // 1 the opening: Alor Setar, a child at a window
  open: 0, // a dark room, light through the shutters' slats; only the room's sound
  shutters: 8, // he pushes the shutters open; the song's first beat (muffled)
  side: 20, // side shot: his chin on his arms on the sill, his eyes on the egrets
  view: 32, // over his shoulder: the paddy, the palms, the egrets; he reaches into the wind
  through: 48, // the song's kick drops out: through the window, towards the horizon
  // 2 his life, an event a scene
  ship: 52, // the first drop: 1920, the horizon turns to sea, the ship's horn
  deck: 60, // at the rail, looking back at the shore …
  turn: 68, // … he turns to face forward
  stern: 72, // pulling back from the stern
  study: 84, // England: a desk under a lamp, struggling
  tutor: 92, // Cambridge, with the tutor; the seasons pass in the window
  gate: 104, // 1925: out of the college gate in a gown
  write: 116, // Kuala Nerang: he writes for money to drain the swamp
  reply: 124, // the answer is no; he writes again
  drain: 132, // the drains are dug, he watches over the work
  rain: 148, // London 1938, rain on the window, his books
  result: 160, // 1939, Part One
  recall: 168, // the recall: he closes his case
  phone: 180, // the night of 8 December 1941: the phone rings
  road: 192, // headlights on a night road
  quiet1: 196, // the song falls into I′, muffled
  father: 208, // he leads his father away into the dark
  kick1: 224, // the kick-out bar
  occupation: 228, // the occupation: at his desk by day (the kick back, very muffled)
  rice: 252, // at night, at the back door, rice for the escapees
  door: 268, // he shuts the door
  train: 276, // the end of 1946: a train into London
  exam: 284, // the exam hall
  penang: 296, // January 1949: home, met at Penang
  razak: 308, // 1951: Abdul Razak in his front room
  refuse: 316, // he shakes his head … and nods
  hall: 328, // the assembly: hands up
  drive: 340, // polling day 1955: he drives himself
  radio: 356, // election night, alone with the radio
  offAir: 368, // the station goes off the air
  seats: 372, // 51 of 52 seats
  school: 388, // Baling, December 1955: the school
  table: 396, // across the table from Chin Peng
  quiet2: 404, // the song falls into I′, muffled
  words: 412, // "one side must give way"
  empty: 420, // the next morning: the chairs across are empty
  kick2: 432, // the kick-out bar
  liner: 436, // 1956: the liner leaves Singapore (open again)
  stairs: 444, // Lancaster House, the stairs
  pen: 456, // 8 February: the pen on the paper
  melaka: 468, // 20 February 1956: the field at Melaka
  platform: 476, // he speaks
  hands: 488, // the hands go up
  counter: 500, // the last shot of his life: the counter comes
  days: 504, // "还有 558 天"
  roll: 508, // 558 rolls down …
  tick: 513, // … to 3, then a day a beat
  // 3 day 0 and everything after it: the fourth version's
  ...after,
};

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ shots and cards
/** The shots of the opening and his life, in order; each starts on a bar (Life.tsx draws them). */
export const SHOTS = [
  { id: "dark", from: B.open },
  { id: "back", from: B.shutters },
  { id: "side", from: B.side },
  { id: "view", from: B.view },
  { id: "through", from: B.through },
  { id: "sea", from: B.ship },
  { id: "deck", from: B.deck },
  { id: "stern", from: B.stern },
  { id: "lamp", from: B.study },
  { id: "tutor", from: B.tutor },
  { id: "gate", from: B.gate },
  { id: "write", from: B.write },
  { id: "reply", from: B.reply },
  { id: "drain", from: B.drain },
  { id: "rain", from: B.rain },
  { id: "result", from: B.result },
  { id: "recall", from: B.recall },
  { id: "phone", from: B.phone },
  { id: "road", from: B.road },
  { id: "father", from: B.father },
  { id: "office", from: B.occupation },
  { id: "rice", from: B.rice },
  { id: "door", from: B.door },
  { id: "train", from: B.train },
  { id: "exam", from: B.exam },
  { id: "penang", from: B.penang },
  { id: "razak", from: B.razak },
  { id: "refuse", from: B.refuse },
  { id: "hall", from: B.hall },
  { id: "drive", from: B.drive },
  { id: "radio", from: B.radio },
  { id: "seats", from: B.seats },
  { id: "school", from: B.school },
  { id: "table", from: B.table },
  { id: "words", from: B.words },
  { id: "empty", from: B.empty },
  { id: "liner", from: B.liner },
  { id: "stairs", from: B.stairs },
  { id: "pen", from: B.pen },
  { id: "field", from: B.melaka },
  { id: "platform", from: B.platform },
  { id: "hands", from: B.hands },
  { id: "countdown", from: B.counter },
].map((s, i, all) => ({ ...s, to: i + 1 < all.length ? all[i + 1].from : B.day0 }));
export type ShotId = (typeof SHOTS)[number]["id"];
for (const s of SHOTS) if (s.from % 4 !== 0) throw new Error(`shot ${s.id} does not start on a bar`);

type CapId = keyof typeof TEXT.caps;
/** Each card: lands on `from`, leaves just after `to` (beats); one at a time, in order. */
export const CAPTIONS: { id: CapId; from: number; to: number }[] = [
  { id: "child", from: 34, to: 46 },
  { id: "son", from: 53, to: 62 },
  { id: "sail", from: 64, to: 80 },
  { id: "tutor", from: 86, to: 100 },
  { id: "degree", from: 105, to: 115 },
  { id: "service", from: 118, to: 128 },
  { id: "swamp", from: 133, to: 146 },
  { id: "bar", from: 150, to: 160 },
  { id: "partOne", from: 163, to: 178 },
  { id: "invasion", from: 181, to: 191 },
  { id: "regent", from: 193, to: 206 },
  { id: "father", from: 210, to: 225 },
  { id: "occupation", from: 230, to: 240 },
  { id: "stays", from: 241, to: 251 },
  { id: "escapees", from: 254, to: 272 },
  { id: "again", from: 278, to: 290 },
  { id: "lawyer", from: 297, to: 306 },
  { id: "razak", from: 310, to: 320 },
  { id: "agrees", from: 322, to: 337 },
  { id: "alliance", from: 342, to: 354 },
  { id: "radio", from: 358, to: 370 },
  { id: "seats", from: 374, to: 386 },
  { id: "baling", from: 390, to: 401 },
  { id: "giveWay", from: 405, to: 418 },
  { id: "fail", from: 422, to: 434 },
  { id: "delegation", from: 438, to: 450 },
  { id: "signs", from: 456, to: 466 },
  { id: "melaka", from: 470, to: 480 },
  { id: "announces", from: 483, to: 498 },
];
for (let i = 0; i < CAPTIONS.length; i++) {
  const c = CAPTIONS[i];
  if (c.to - c.from < 9) throw new Error(`card ${c.id} is up for less than 9 beats`);
  if (i > 0 && c.from <= CAPTIONS[i - 1].to) throw new Error(`card ${c.id} comes before ${CAPTIONS[i - 1].id} has gone`);
}
if (Object.keys(TEXT.caps).length !== CAPTIONS.length) throw new Error("every card needs its time");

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
// As in the second version: piece A from the cut (his first word 0.15 s after it), piece B
// unbroken from the pause before his third phrase to the seventh answer. Nothing before the cut.
export type AudioPiece = { id: string; src: number; dur: number; at: number; fadeIn: number; fadeOut: number };
const A = ARCHIVE.readA;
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
// Pieces of the archive film, each played at 1× from `src` (seconds) on its first frame.
export type PicturePiece = { id: string; from: number; to: number; src: number };
const srcA = (frame: number) => A.from + (frame / FPS - tOf(B.match));
export const ARCHIVE_PICTURE: PicturePiece[] = [
  // the match cut: the same side shot the drawing copies (not in sync with his voice)
  { id: "lectern", from: at(B.match), to: at(B.front), src: ARCHIVE.lectern.from },
  // the front shot, in sync with piece A
  { id: "front", from: at(B.front), to: at(B.readB), src: srcA(at(B.front)) },
  // from here the archive's own picture and sound, unbroken, to the drop
  { id: "readB", from: at(B.readB), to: at(B.drop), src: at(B.readB) / FPS + OFFSET },
];
for (let i = 1; i < ARCHIVE_PICTURE.length; i++) {
  if (ARCHIVE_PICTURE[i].from !== ARCHIVE_PICTURE[i - 1].to) throw new Error(`archive picture pieces ${i - 1}/${i} do not meet`);
}
{
  const [lec, front] = ARCHIVE_PICTURE;
  if (lec.src + (lec.to - lec.from) / FPS > ARCHIVE.lectern.cutEnd) throw new Error("the lectern shot runs out");
  if (front.src < ARCHIVE.front.from || front.src + (front.to - front.from) / FPS > ARCHIVE.front.to) throw new Error("the front piece leaves the front shot");
}

// ------------------------------------------------------------------ the song
// Lowpass cutoff (Hz) and gain (dB) through the film, interpolated (cutoff on a log scale).
// Dry when the cutoff is ≥ 18 kHz. The song is the same loudness everywhere (a squashed rip), so
// the shape is made here: muffled from its first beat at the window, opening as the camera goes
// out through it, whole from the first drop. The two low points (the night of the invasion,
// Baling) are muffled from the bar the song falls into I′; after the first the song comes back
// very muffled and opens year by year to the election (whole on 51 of 52 seats); after Baling
// it is whole again from 1956. From day 0 on, as the fourth version.
const OPENING = [
  { b: B.shutters, hz: 420, db: -9 },
  { b: B.side, hz: 520, db: -8 },
  { b: B.view, hz: 800, db: -6.5 },
  { b: B.through - 4, hz: 1500, db: -5 },
  { b: B.through, hz: 2600, db: -4 },
  { b: B.ship - 0.01, hz: 9000, db: -2 },
  { b: B.ship, hz: 20000, db: 0 },
  { b: B.quiet1 - 0.01, hz: 20000, db: 0 },
  { b: B.quiet1, hz: 1200, db: -4 },
  { b: B.quiet1 + 2, hz: 420, db: -7 },
  { b: B.occupation - 0.01, hz: 420, db: -7 },
  { b: B.occupation, hz: 300, db: -6 },
  { b: B.train, hz: 650, db: -5 },
  { b: B.razak, hz: 1500, db: -3.5 },
  { b: B.drive, hz: 3500, db: -2 },
  { b: B.seats, hz: 20000, db: 0 },
  { b: B.quiet2 - 0.01, hz: 20000, db: 0 },
  { b: B.quiet2, hz: 1200, db: -4 },
  { b: B.quiet2 + 2, hz: 420, db: -7 },
  { b: B.liner - 0.01, hz: 420, db: -7 },
  { b: B.liner, hz: 20000, db: 0 },
];
export const MUSIC = {
  file: "merdeka/song.mp3",
  filter: [
    ...OPENING.map(({ b, hz, db }) => ({ t: tOf(b), hz, db })),
    // day 0 to the cut: whole (as the fourth version); under his voice muffled again
    { t: tOf(B.match) - 0.004, hz: 20000, db: 0 },
    { t: tOf(B.match), hz: 320, db: -4 },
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
  dark: "暗屋，百叶窗透光",
  back: "他推开窗（歌进来）",
  side: "侧面：看白鹭",
  view: "过肩：窗外，他伸手摸风",
  through: "底鼓抽空：穿过窗口",
  sea: "第一次 Drop：1920 年出海（闪白）",
  deck: "船舷：回头看岸",
  stern: "船尾拉远",
  lamp: "英国：台灯下，功课吃力",
  tutor: "剑桥：私人老师",
  gate: "1925：穿长袍走出学院",
  write: "瓜拉尼浪：写信要钱",
  reply: "回信：不批；再写",
  drain: "挖沟排水，他在岸上看着",
  rain: "1938 伦敦：雨，书",
  result: "1939：第一部分考过",
  recall: "召回：合上箱子",
  phone: "1941.12.8 夜：电话响",
  road: "夜路车灯",
  father: "他扶父亲走进黑暗",
  office: "日据：白天在县署",
  rice: "夜里后门：给逃出来的人饭",
  door: "关门",
  train: "1946 年底：火车进伦敦",
  exam: "考场",
  penang: "1949：槟城码头",
  razak: "1951：阿都拉萨来访",
  refuse: "摇头……点头",
  hall: "大会：举手",
  drive: "1955 投票日：他自己开车",
  radio: "大选夜：一个人守着收音机",
  seats: "52 席赢 51 席",
  school: "华玲：学校",
  table: "长桌两边",
  words: "“总得有一方让步”",
  empty: "第二天：对面空了",
  liner: "1956：邮轮离开新加坡",
  stairs: "兰卡斯特宫的楼梯",
  pen: "2 月 8 日：笔落在纸上",
  field: "马六甲：人山人海",
  platform: "他在台上",
  hands: "举起的手",
  countdown: "还有 558 天",
};
const cueList: Cue[] = [
  ...SHOTS.filter((s) => s.from > 0).map((s) => ({ beat: s.from, frame: at(s.from), kind: (s.from === B.ship ? "hit" : "cut") as Cue["kind"], what: SHOT_WHAT[s.id] })),
  ...CAPTIONS.map((c) => ({ beat: c.from, frame: at(c.from), kind: "text" as const, what: TEXT.caps[c.id].zh })),
  { beat: B.days, frame: at(B.days), kind: "text", what: "还有 558 天" },
  ...Array.from({ length: B.day0 - B.tick }, (_, i) => ({ beat: B.tick + i, frame: at(B.tick + i), kind: "hit" as const, what: `还有 ${3 - i} 天` })),
  { beat: B.day0, frame: at(B.day0), kind: "cut", what: "0 天：1957 年 8 月 31 日" },
  { beat: B.date, frame: at(B.date), kind: "text", what: TEXT.theDate.zh },
  { beat: B.crowd, frame: at(B.crowd), kind: "text", what: TEXT.crowd.zh },
  { beat: B.walk, frame: at(B.walk), kind: "cut", what: "脚步踩上舞台" },
  { beat: B.wide, frame: at(B.wide), kind: "cut", what: "全景：走向讲台" },
  { beat: B.arrive, frame: at(B.arrive), kind: "cut", what: "走到位，推到真实镜头的构图" },
  { beat: B.touch, frame: at(B.touch), kind: "move", what: "双手搭上讲台" },
  { beat: B.name, frame: at(B.name), kind: "text", what: "名牌：东姑阿都拉曼" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "鼓点骤停：对位剪辑进真实影像，他同时开口" },
  { beat: B.quote, frame: at(B.quote), kind: "text", what: "宣言引文" },
  { beat: B.front, frame: at(B.front), kind: "cut", what: "切到正面（声画同步）" },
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
