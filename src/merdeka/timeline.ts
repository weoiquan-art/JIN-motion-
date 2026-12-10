// Merdeka 的时间表（第四版，2026-12-10）：片内第几拍发生什么、档案片的哪一段放在哪里、
// 歌的滤波和音量怎么走、蓄力怎么做。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、
// 自检（scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// JIN 看完第三版：前奏的节拍没问题，但前置的重点不该是体育馆，应该是国父的经历和局限；后面的
// 真实画面照第二版的概念：画出来的人走到台前就变成真实，接着就准备喊口号。
//
// 结构（片内拍，124 BPM，一拍 0.484 s；片内第 0–155 拍 = 歌的第 0–155 拍，第 156 拍起跳过歌的
// 8 小节，见 beat.ts）：
//   0–22     钩子（同第三版）：问句四行；第 12、13、14 拍 MER · DE · KA! 一拍一个音节（只有字）
//   24–108   他一路走过来（Life.tsx）：上方年份，下面一块字幕，镜头横着跟着画出来的他（剪影）
//            24 1903 年亚罗士打（他还没出现）· 40–43 底鼓抽空，镜头找到他 · 44 第一次 Drop，
//            第一步，剑桥 · 52 回吉打当县长 · 60 再去伦敦 · 68 战争（他停步、低头；72–75 底鼓抽空，
//            日本占领）· 76 终于当上律师 · 82 勉强答应领导巫统 · 88 三族一个联盟，52 席赢 51 ·
//            94 想结束丛林战的和谈失败（停步、低头）· 100 伦敦签约，马六甲宣布日子；第 102 拍年份
//            换成天数 558，滚到 3，最后三拍一拍一天
//   108      0 天（同第三版）：镜头从灯塔降到空讲台（第 110 拍日期，第 116 拍两万多人）
//   124–140  他走向讲台，一步一拍（第 124 拍脚的特写，第 132 拍全景，第 140 拍并脚）
//   141      双手搭上讲台斜板的右下端；第 142 拍名牌圈住他的头
//   148–152  真实画面以外压暗
//   152      鼓点骤停（歌的静音小节）：对位剪辑进真实侧面镜头，他的声音同时进来（宣读 A 段）
//   153      宣言引文；第 156 拍歌从它的第 188 拍接回来，压闷；第 160 拍正面镜头（和 A 段同步）
//   165      档案从这里起声画同步、一刀不剪（宣读 B 段；中间一句剪掉，3.85 s）；第 175 拍最后一句
//   180      第一波欢呼
//   185 192 198.5 204.3 210.4 216 221.3   七声 Merdeka 原样（不挪）
//   208–220  蓄力：歌的低通一路打开、军鼓滚奏越来越密、上升噪声
//   220      全部抽掉，只剩他的第七声
//   224      第七声的回应 = 歌最后的大 Drop：一道光画出金色新月，之后 1957 年国旗的 11 角星
//            一拍亮一个角（当年 11 个州）
//   244      结束（118.9 秒）

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK } from "./content.ts";
import { at, FPS, frameAt, SONG_START, songTime, tOf } from "./beat.ts";

export const B = {
  // 1 the hook
  q1: 0, // the whole English question is up on frame 0 (the cover)
  q2: 0,
  qZh: 2,
  qMs: 4,
  answer: 12, // MER · DE · KA! on beats 12, 13, 14
  gloss: 15,
  hookOut: 22,
  // 2 his life: the year at the top, one card at a time, he walks through it (Life.tsx)
  life: 24, // 1903, Alor Setar: the place (he is not in it yet)
  find: 40, // the song's kick drops out: the camera finds him
  road: 44, // the first drop: his first step (the heel on the beat); Cambridge
  kedah: 52,
  london: 60,
  war: 68, // he stops
  occupied: 72, // the kick drops out again: the occupation
  bar: 76, // he walks on
  umno: 82,
  alliance: 88,
  baling: 94, // he stops
  treaty: 100, // he walks on, out of the picture
  days: 102, // the counter turns from the year to the days: 558
  roll: 104, // 558 rolls down …
  tick: 105, // … to 3, then a day a beat
  // 3 day 0, the stadium waiting
  day0: 108,
  date: 110,
  crowd: 116,
  // 4 the walk and the lectern
  walk: 124,
  wide: 132,
  arrive: 140,
  touch: 141,
  name: 142,
  frame: 148,
  // 5 the real film (the second version's, 120 beats later)
  match: 152,
  quote: 153,
  front: 160,
  readB: 165,
  lastLine: 175,
  cheer: 180,
  build: 208,
  mute: 220,
  drop: 224,
  // 6 the ending
  dropDate: 226,
  title: 232,
  final: 236,
  who: 238,
  credits: 240,
  end: 244,
};

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ his life
/** The beat each card of TEXT.life lands on (same order); each leaves just before the next. */
export const CARDS = [B.life + 2, B.road, B.kedah, B.london, B.war, B.bar, B.umno, B.alliance, B.baling, B.treaty];
/** The year on the counter: reached on `at`, rolling over the `roll` beats before it. */
export const YEARS: { at: number; year: number; roll: number }[] = [
  { at: B.life, year: 1903, roll: 0 },
  { at: B.road, year: 1925, roll: 2 },
  { at: B.kedah, year: 1931, roll: 1.5 },
  { at: B.london, year: 1938, roll: 1.5 },
  { at: B.war, year: 1939, roll: 1 },
  { at: B.occupied, year: 1941, roll: 1 }, // the occupation begins (December 1941) …
  { at: B.occupied + 3, year: 1945, roll: 3 }, // … through to 1945, a year at a time
  { at: B.bar, year: 1949, roll: 0.75 },
  { at: B.umno, year: 1951, roll: 1.5 },
  { at: B.alliance, year: 1955, roll: 1.5 },
  { at: B.treaty, year: 1956, roll: 1.5 },
];
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
/** The year the counter shows on beat b (fractional beats allowed). */
export const yearAt = (b: number) => {
  let y = YEARS[0].year;
  for (const k of YEARS) {
    if (b >= k.at) {
      y = k.year;
      continue;
    }
    if (k.roll > 0 && b > k.at - k.roll) return Math.round(y + (k.year - y) * smoother((b - (k.at - k.roll)) / k.roll));
    return y;
  }
  return y;
};
/** Whether the counter is rolling on beat b. */
export const yearRolling = (b: number) => YEARS.some((k) => k.roll > 0 && b > k.at - k.roll && b < k.at);

// ------------------------------------------------------------------ the 558 days
const DAY = 86400000;
const D_DAY = Date.UTC(1957, 7, 31);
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
// Dry when the cutoff is ≥ 18 kHz. The song is the same loudness from its first beat (a squashed
// rip), so the lead-in's shape is made here: muffled under the question, opening a little on the
// answer and through 1903, whole from the first drop to the cut. Under his voice it is muffled
// again (and comes back softly after the silent bar, at the jump); the build opens it shout by
// shout and it is ducked under each of his shouts (DUCK).
export const MUSIC = {
  file: "merdeka/song.mp3",
  songFrom: songTime(SONG_START),
  filter: [
    { t: 0, hz: 600, db: -7 },
    { t: tOf(B.answer) - 0.004, hz: 700, db: -7 },
    { t: tOf(B.answer), hz: 2200, db: -4 },
    { t: tOf(B.life), hz: 1800, db: -4.5 },
    { t: tOf(B.find), hz: 4500, db: -3 },
    { t: tOf(B.road) - 0.004, hz: 11000, db: -1.5 },
    { t: tOf(B.road), hz: 20000, db: 0 },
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
const LIFE_WHAT = ["1903 · 亚罗士打：苏丹的第七个儿子", "剑桥：有了学位，还不是律师", "1931 · 回吉打当县长", "1938 · 再去伦敦考律师", "战争：他停步", "1949 · 终于当上律师", "1951 · 勉强答应领导巫统", "1955 · 三族一个联盟，52 席赢 51", "1955 · 和谈失败：他停步", "1956 · 伦敦签约，马六甲宣布日子"];
export const CUES: Cue[] = [
  { beat: B.answer, frame: at(B.answer), kind: "hit", what: "钩子的答案 MER（只有字）" },
  { beat: B.answer + 2, frame: at(B.answer + 2), kind: "hit", what: "KA!" },
  ...CARDS.map((b, k) => ({ beat: b, frame: at(b), kind: "text" as const, what: LIFE_WHAT[k] })),
  { beat: B.find, frame: at(B.find), kind: "move", what: "底鼓抽空：镜头找到他" },
  { beat: B.road, frame: at(B.road), kind: "hit", what: "第一次 Drop：他迈出第一步（闪白）" },
  { beat: B.days, frame: at(B.days), kind: "text", what: "年份换成天数：558" },
  ...Array.from({ length: B.day0 - B.tick }, (_, i) => ({ beat: B.tick + i, frame: at(B.tick + i), kind: "hit" as const, what: `还有 ${3 - i} 天` })),
  { beat: B.day0, frame: at(B.day0), kind: "cut", what: "0 天：1957 年 8 月 31 日" },
  { beat: B.date, frame: at(B.date), kind: "text", what: "31 August 1957 · Stadium Merdeka" },
  { beat: B.crowd, frame: at(B.crowd), kind: "text", what: "More than 20,000 people, waiting for one word" },
  { beat: B.walk, frame: at(B.walk), kind: "cut", what: "脚步踩上舞台" },
  { beat: B.wide, frame: at(B.wide), kind: "cut", what: "全景：走向讲台" },
  { beat: B.arrive, frame: at(B.arrive), kind: "cut", what: "走到位，推到真实镜头的构图" },
  { beat: B.touch, frame: at(B.touch), kind: "move", what: "双手搭上讲台" },
  { beat: B.name, frame: at(B.name), kind: "text", what: "名牌：Tunku Abdul Rahman" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "鼓点骤停：对位剪辑进真实影像，他同时开口" },
  { beat: B.quote, frame: at(B.quote), kind: "text", what: "宣言引文" },
  { beat: B.front, frame: at(B.front), kind: "cut", what: "切到正面（声画同步）" },
  { beat: B.readB, frame: at(B.readB), kind: "cut", what: "档案从这里起一刀不剪" },
  ...SHOUT_FRAME.map((f, k) => ({ beat: SHOUT_BEAT[k], frame: f, kind: "shout" as const, what: `第 ${k + 1} 声 Merdeka（原样）` })),
  { beat: B.drop, frame: at(B.drop), kind: "hit", what: "最后的大 Drop：闪白，金色新月（之后 11 角星一拍亮一个角）" },
  { beat: B.title, frame: at(B.title), kind: "text", what: "558 days. One word. Seven times." },
  { beat: B.final, frame: at(B.final), kind: "text", what: "That day, Malaya became independent." },
  { beat: B.who, frame: at(B.who), kind: "text", what: "Tunku Abdul Rahman" },
  { beat: B.credits, frame: at(B.credits), kind: "text", what: "出处" },
];

export const ALL_TEXT = ALL_TEXT_MK;
