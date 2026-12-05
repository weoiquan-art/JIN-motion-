// Merdeka 的时间表（2026-12-05）：片内第几拍发生什么、档案片的哪一段放在哪里、歌怎么剪、
// 闷音滤波怎么走。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、自检
// （scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// 结构（片内拍，124 BPM，一拍 0.484 s）：
//   0–4    歌的第一个静音小节：黑场里手搭在讲台上，只有暗暗的轮廓
//   4      第二次 Drop：聚光灯亮，手的特写，“1957 年 8 月 31 日”
//   8      甩镜拉远：讲台、麦克风、手；“两万多人 在等一个词”
//   12     再拉远到侧面全身（和真实镜头的构图一样）；歌闷下去，他的真声先进来
//   16     对位剪辑：画的侧影 → 真实影像里同一个机位（他拿着讲稿站在讲台前）
//   24     切到观众（档案片自己的镜头，正好落在这一拍）；他念完“吉隆坡，1957 年 8 月 31 日”
//   32 39 45 51 57 63   第 1–6 声 Merdeka，每声的起音落在一拍上
//   68     第 7 声：歌在这一小节正好静音，只剩他的声音；两万人的回应涌上来
//   72     最后的大 Drop：闪白，切回代码画面，金色光环绕场一圈
//   104    结束
// 七声 Merdeka 原本的间隔是 3.42、3.12、2.80、2.97、2.70、2.56 秒（越喊越快）；按最近的拍子
// 放，每声只挪 0.15 秒以内，增减都在两声之间人群的欢呼里（噪声一样的声音，接缝听不出），
// 他喊的那一声原样不动。

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK } from "./content.ts";
import { at, FPS, JUMP_AT, JUMP_TO, P, SONG_END_BEAT, SONG_START, songTime, tOf } from "./beat.ts";

export const B = {
  lightsOn: 4,
  date: 5,
  venue: 6,
  whip1: 8,
  crowd: 9,
  waiting: 10,
  whip2: 12,
  name: 13,
  match: 16,
  faces: 24,
  shouts: [32, 39, 45, 51, 57, 63, 68] as readonly number[],
  drop: 72,
  dropDate: 74,
  title: 80,
  final: 84,
  who: 88,
  credits: 96,
  end: 104,
};

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ the archive's sound
const PRE = 0.3; // each shout's piece starts this long before his voice (crowd roar)
const XF = 0.05; // crossfade between pieces (inside the roar)
const O = ARCHIVE.shouts;
const S = B.shouts;
export type AudioPiece = { id: string; src: number; dur: number; at: number; fadeIn: number; fadeOut: number };
const shoutStart = (k: number) => tOf(S[k]) - PRE;
// his voice, from the proclamation's closing line up to the first shout's piece
const voiceAt = shoutStart(0) - (O[0] - PRE - ARCHIVE.voiceFrom);
export const ARCHIVE_AUDIO: AudioPiece[] = [
  { id: "proclamation", src: ARCHIVE.voiceFrom, dur: O[0] - PRE - ARCHIVE.voiceFrom + XF, at: voiceAt, fadeIn: 0.04, fadeOut: XF },
  ...S.slice(0, 6).map((_, k) => ({
    id: `shout${k + 1}`,
    src: O[k] - PRE,
    dur: (S[k + 1] - S[k]) * P + XF,
    at: shoutStart(k),
    fadeIn: XF,
    fadeOut: XF,
  })),
  { id: "shout7", src: O[6] - PRE, dur: ARCHIVE.roarEnd - (O[6] - PRE), at: shoutStart(6), fadeIn: XF, fadeOut: 0.4 },
];
// film seconds of a source time inside a piece
export const filmTimeOf = (src: number) => {
  for (const p of ARCHIVE_AUDIO) if (src >= p.src && src < p.src + p.dur - (p.id === "shout7" ? 0 : XF)) return p.at + (src - p.src);
  return NaN;
};
// the crowd's seventh answer fades under the drop: full until beat 73, gone by beat 76
export const ROAR_FADE = { from: tOf(B.drop + 1), to: tOf(B.drop + 4) };

// ------------------------------------------------------------------ the archive's picture
// Pieces of the archive film, each played at a constant rate from `src` (seconds) on its
// first frame. Between two shouts the picture runs at (natural gap / beat gap), 0.93–1.08×,
// so each shout is seen where it is heard.
export type PicturePiece = { id: string; from: number; to: number; src: number; rate: number };
const frameOf = (t: number) => Math.round(t * FPS);
const piece = (id: string, t0: number, t1: number, srcAtT0: number, rate: number): PicturePiece => {
  const from = frameOf(t0);
  const to = frameOf(t1);
  return { id, from, to, src: srcAtT0 + (from / FPS - t0) * rate, rate };
};
const synced = (t: number) => ARCHIVE.voiceFrom + (t - voiceAt);
export const ARCHIVE_PICTURE: PicturePiece[] = [
  // the match cut: the same side shot the drawing copies
  { id: "lectern", from: at(B.match), to: at(B.faces), src: ARCHIVE.lectern.from, rate: 1 },
  // from beat 24 the picture is the archive's own, in sync with his voice (the cut to the
  // audience at 63.32 s lands on beat 24)
  piece("proclamation", at(B.faces) / FPS, shoutStart(0), synced(at(B.faces) / FPS), 1),
  ...S.slice(0, 6).map((_, k) => piece(`shout${k + 1}`, shoutStart(k), shoutStart(k + 1), O[k] - PRE, (O[k + 1] - O[k]) / ((S[k + 1] - S[k]) * P))),
  piece("shout7", shoutStart(6), at(B.drop) / FPS, O[6] - PRE, 1),
];
for (let i = 1; i < ARCHIVE_PICTURE.length; i++) {
  if (ARCHIVE_PICTURE[i].from !== ARCHIVE_PICTURE[i - 1].to) throw new Error(`archive picture pieces ${i - 1}/${i} do not meet`);
}
const lastPic = ARCHIVE_PICTURE[ARCHIVE_PICTURE.length - 1];
if (lastPic.src + (lastPic.to - lastPic.from) / FPS * lastPic.rate > ARCHIVE.cuts[24]) throw new Error("the seventh shout's shot runs out before the drop");

// ------------------------------------------------------------------ the song
export const MUSIC = {
  file: "merdeka/song.mp3",
  segments: [
    { filmFrom: 0, filmTo: tOf(JUMP_AT), songFrom: songTime(SONG_START) },
    { filmFrom: tOf(JUMP_AT), filmTo: tOf(SONG_END_BEAT - JUMP_TO + JUMP_AT), songFrom: songTime(JUMP_TO) },
  ],
  // muffled (low-pass) under the archive: the song drops away at beat 12, when his voice
  // comes in, opens slowly over the shouts and comes back whole on the drop
  filter: [
    { t: 0, hz: 20000, db: 0 },
    { t: tOf(B.whip2), hz: 20000, db: 0 },
    { t: tOf(B.whip2) + 0.12, hz: 320, db: -4 },
    { t: tOf(30), hz: 320, db: -4 },
    { t: tOf(67.5), hz: 800, db: -4 },
    { t: tOf(B.drop) - 0.004, hz: 800, db: -4 },
    { t: tOf(B.drop), hz: 20000, db: 0 },
    { t: tOf(102), hz: 20000, db: 0 },
    { t: tOf(104.5), hz: 20000, db: -60 },
  ],
};

// ------------------------------------------------------------------ cues for the self-check
export type Cue = { beat: number; frame: number; kind: "cut" | "shout" | "text" | "hit"; what: string };
export const CUES: Cue[] = [
  { beat: B.lightsOn, frame: at(B.lightsOn), kind: "hit", what: "聚光灯亮（第二次 Drop）" },
  { beat: B.whip1, frame: at(B.whip1), kind: "cut", what: "甩镜拉远：讲台和手" },
  { beat: B.whip2, frame: at(B.whip2), kind: "cut", what: "甩镜拉远：侧影全身，歌闷下去" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "对位剪辑：画 → 真实影像" },
  { beat: B.faces, frame: at(B.faces), kind: "cut", what: "切到观众（档案片自己的剪辑点）" },
  ...S.map((b, k) => ({ beat: b, frame: at(b), kind: "shout" as const, what: `第 ${k + 1} 声 Merdeka` })),
  { beat: B.drop, frame: at(B.drop), kind: "hit", what: "最后的大 Drop：闪白，金色体育场" },
  { beat: B.title, frame: at(B.title), kind: "text", what: "“七声”" },
  { beat: B.final, frame: at(B.final), kind: "text", what: "“这一天，马来亚独立”" },
  { beat: B.who, frame: at(B.who), kind: "text", what: "国父 东姑阿都拉曼" },
  { beat: B.credits, frame: at(B.credits), kind: "text", what: "出处" },
];

export const ALL_TEXT = ALL_TEXT_MK;
