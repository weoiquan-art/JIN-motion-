// Merdeka 的时间表（第二版，2026-12-05 晚）：片内第几拍发生什么、档案片的哪一段放在哪里、
// 歌的滤波和音量怎么走、蓄力怎么做。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、
// 自检（scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// 结构（片内拍，124 BPM，一拍 0.484 s；歌从第 152 拍起一刀不剪）：
//   0–4     钩子·问：歌的静音小节，问句按拍子落下；他第五声 "Mer-de-KA!" 的真声，"KA" 落在第 4 拍
//   4       钩子·答：第二次 Drop，金色 MERDEKA! 砸下
//   8–20    558 天：一点透视的长路通向体育场，天数倒数，三张里程碑卡落在小节线上
//   20      0 天：切到他的脚步踩上舞台（一步一拍）
//   24      全景：他走向讲台
//   28      走到位，镜头推到和真实侧面镜头一样的构图；名牌
//   32      对位剪辑 → 真实侧面镜头；他的真声（宣读宣言）从这一拍进来，歌闷下去
//   40      切到正面（声画同步）
//   45      档案从这里起一刀不剪，直到第七声的回应；第 60 拍第一波欢呼
//   65 72 78.5 84.3 90.4 96 101.3   七声 Merdeka 原样（不挪），第 1、2、6 声正好落在拍上
//   88–100  蓄力：歌的低通一路打开、军鼓滚奏越来越密、上升噪声
//   100     全部抽掉，只剩他的第七声
//   104     第七声的回应 = 歌最后的大 Drop：闪白，一道光画出金色新月；第 105–115 拍 1957 年国旗的
//           11 角星一拍亮一个角（当年 11 个州）
//   124     结束

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK } from "./content.ts";
import { at, FPS, frameAt, SONG_START, songTime, tOf } from "./beat.ts";

export const B = {
  q1: 0,
  q2: 1,
  qSub: 2,
  answer: 4,
  gloss: 5,
  road: 8,
  m2: 12,
  m3: 16,
  walk: 20,
  date: 21,
  wide: 24,
  crowd: 25,
  arrive: 28,
  name: 29,
  frame: 30,
  match: 32,
  quote: 33,
  front: 40,
  readB: 45,
  lastLine: 55,
  cheer: 60,
  build: 88,
  mute: 100,
  drop: 104,
  dropDate: 106,
  title: 112,
  final: 116,
  who: 118,
  credits: 120,
  end: 124,
};
/** The counter's three rolls (one beat each, landing on the next bar). */
export const ROLLS: { from: number; to: number; a: number; b: number }[] = [
  { from: 11, to: 12, a: 558, b: 340 },
  { from: 15, to: 16, a: 340, b: 10 },
  { from: 19, to: 20, a: 10, b: 0 },
];

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ where the archive sits
/** Archive seconds = film seconds + OFFSET from piece B on: the crowd's seventh answer on the last drop. */
export const OFFSET = ARCHIVE.seventhAnswer - tOf(B.drop);
/** Film seconds of an archive time in the unbroken part (piece B). */
export const filmOf = (src: number) => src - OFFSET;
/** The seven shouts in film seconds, film beats and the frames they show on. */
export const SHOUT_T = ARCHIVE.shouts.map(filmOf);
export const SHOUT_BEAT = SHOUT_T.map((t) => t / tOf(1));
export const SHOUT_FRAME = SHOUT_T.map(frameAt);
/** The hook: his fifth shout, placed so that "ka" lands on the beat of the answer. */
export const TEASER_AT = tOf(B.answer) - (ARCHIVE.teaser.ka - ARCHIVE.teaser.from);
export const TEASER_FRAMES = {
  mer: frameAt(TEASER_AT + ARCHIVE.teaser.mer - ARCHIVE.teaser.from),
  de: frameAt(TEASER_AT + ARCHIVE.teaser.de - ARCHIVE.teaser.from),
  ka: at(B.answer),
};

// ------------------------------------------------------------------ the archive's sound
export type AudioPiece = { id: string; src: number; dur: number; at: number; fadeIn: number; fadeOut: number };
const A = ARCHIVE.readA;
const XF = 0.2; // A → B: crossfade of the room tone, inside the pauses
export const ARCHIVE_AUDIO: AudioPiece[] = [
  { id: "teaser", src: ARCHIVE.teaser.from, dur: ARCHIVE.teaser.to - ARCHIVE.teaser.from, at: TEASER_AT, fadeIn: 0.04, fadeOut: 0.4 },
  { id: "readA", src: A.from, dur: A.to - A.from, at: tOf(B.match), fadeIn: 0.04, fadeOut: XF },
  { id: "readB", src: ARCHIVE.readB.from, dur: ARCHIVE.roarEnd - ARCHIVE.readB.from, at: filmOf(ARCHIVE.readB.from), fadeIn: XF, fadeOut: 0.5 },
];
{
  const a = ARCHIVE_AUDIO[1];
  const b = ARCHIVE_AUDIO[2];
  if (Math.abs(a.at + a.dur - (b.at + XF)) > 0.03) throw new Error(`pieces A and B should overlap by ${XF} s, not ${(a.at + a.dur - b.at).toFixed(3)}`);
  if (filmOf(ARCHIVE.readB.voice) - (tOf(B.match) + A.voiceEnd - A.from) < 0.5) throw new Error("no breath between pieces A and B");
}
/** The crowd's seventh answer fades under the drop: full until beat 105, gone by beat 108. */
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
// Dry when the cutoff is ≥ 18 kHz. The build is opened up per shout in the mix and ducked
// under each of his shouts (DUCK).
export const MUSIC = {
  file: "merdeka/song.mp3",
  songFrom: songTime(SONG_START),
  filter: [
    { t: 0, hz: 20000, db: 0 },
    { t: tOf(B.frame), hz: 20000, db: 0 },
    { t: tOf(B.match) - 0.004, hz: 2200, db: -2 },
    { t: tOf(B.match), hz: 320, db: -4 },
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
/** Footsteps: a heel strike on every beat of the walk; the last step brings the feet together. */
export const STEPS = Array.from({ length: B.arrive - B.walk + 1 }, (_, i) => B.walk + i);

// ------------------------------------------------------------------ cues for the self-check
export type Cue = { beat: number; frame: number; kind: "cut" | "shout" | "text" | "hit"; what: string };
export const CUES: Cue[] = [
  { beat: B.answer, frame: at(B.answer), kind: "hit", what: "答案 MERDEKA!（第二次 Drop，“KA”）" },
  { beat: B.road, frame: at(B.road), kind: "cut", what: "558 天：长路" },
  { beat: B.m2, frame: at(B.m2), kind: "hit", what: "340 天：体育场动工" },
  { beat: B.m3, frame: at(B.m3), kind: "hit", what: "10 天：体育场完工" },
  { beat: B.walk, frame: at(B.walk), kind: "cut", what: "0 天：脚步踩上舞台" },
  { beat: B.wide, frame: at(B.wide), kind: "cut", what: "全景：走向讲台" },
  { beat: B.arrive, frame: at(B.arrive), kind: "cut", what: "走到位，推到真实镜头的构图" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "对位剪辑：画 → 真实影像" },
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
