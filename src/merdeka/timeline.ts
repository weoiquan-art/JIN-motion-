// Merdeka 的时间表（第三版，2026-12-05 夜）：片内第几拍发生什么、档案片的哪一段放在哪里、
// 歌的滤波和音量怎么走、蓄力怎么做。画面（Merdeka.tsx）、混音（scripts/gen-audio-merdeka.ts）、
// 自检（scripts/check-merdeka.ts）共用这一份；只用 .ts 后缀的相对 import，不依赖 React。
//
// JIN 看完第二版：前置太赶（15 秒就切真片，字来不及读），要顺着歌铺满前 1 分 12 秒、到鼓点
// 骤停的断口再切真片；开头不要提前放他的原声；手要搭上讲台；名牌要指对人。
//
// 结构（片内拍 = 歌的拍，124 BPM，一拍 0.484 s；歌从头放，一刀不剪）：
//   0–22     钩子：问句四行在第 0、2、4、6 拍落下；第 12、13、14 拍 MER · DE · KA! 一拍一个音节
//            （只有字，不放他的声音）；歌在这段是闷的（低通），答案那一拍打开一点
//   24–44    许诺：一条金线从 1956.02.20（马六甲宣布日期）画到 1957.08.31（第 30 拍），第 34 拍
//            标出 558 天；第 40–43 拍底鼓抽空，镜头钻进线的起点
//   44       第一次 Drop：长路，天数开始倒数（歌全开）
//   56       340 天：体育场动工，地平线上的体育场一笔笔画出来（卡停到第 70 拍）
//   76–88    天数一路翻到 10，体育场长出看台、顶棚、灯塔
//   88       10 天：体育场完工，灯亮（卡停到第 98 拍）
//   99–107   最后 9 天一拍一天
//   108      0 天：1957 年 8 月 31 日；镜头从灯塔降到空着的讲台（第 110 拍日期，第 116 拍两万多人）
//   124–140  他走向讲台，一步一拍：第 124 拍脚的特写，第 132 拍全景，第 140 拍并脚
//   141      双手搭上讲台斜板的右下端（和真实镜头里他的手同一个位置，JIN 圈出来的）；
//            第 142 拍名牌（字在他那一侧，圈住他的头）
//   148–152  真实画面以外压暗
//   152      鼓点骤停（歌的静音小节）：对位剪辑 → 真实侧面镜头。档案的声音这时还不进来
//   156      第二次 Drop：真实的体育场全景；第 162 拍回到他，第 166 拍看台
//   171.1    档案从这里起声画同步、一刀不剪（场地全景），174.2 拍档案的声音进来，歌闷下去
//   175.9    他开口宣读（第一次听到他的声音）；第 178.2 拍正面镜头；第 207 拍最后一句
//   212      第一波欢呼
//   217 224 230.5 236.3 242.4 248 253.3   七声 Merdeka 原样（不挪）
//   240–252  蓄力：歌的低通一路打开、军鼓滚奏越来越密、上升噪声
//   252      全部抽掉，只剩他的第七声
//   256      第七声的回应 = 歌最后的大 Drop：一道光画出金色新月，之后 1957 年国旗的 11 角星
//            一拍亮一个角（当年 11 个州）
//   276      结束（134.4 秒）

import { ARCHIVE } from "./archive.ts";
import { ALL_TEXT_MK } from "./content.ts";
import { at, FPB, FPS, frameAt, SONG_START, songTime, tOf } from "./beat.ts";

export const B = {
  // 1 the hook
  q1: 0, // the whole English question is up on frame 0 (the cover)
  q2: 0,
  qZh: 2,
  qMs: 4,
  answer: 12, // MER · DE · KA! on beats 12, 13, 14
  gloss: 15,
  hookOut: 22,
  // 2 the promise
  promise: 24,
  target: 30,
  span: 34,
  dive: 40,
  // 3 the road
  road: 44,
  roll1: 46,
  m2: 56,
  m2Out: 70,
  roll2: 76,
  m3: 88,
  m3Out: 97,
  last10: 99,
  // 4 day 0, the stadium waiting
  day0: 108,
  date: 110,
  crowd: 116,
  // 5 the walk and the lectern
  walk: 124,
  wide: 132,
  arrive: 140,
  touch: 141,
  name: 142,
  frame: 148,
  // 6 the real film
  match: 152,
  stadium: 156,
  side2: 162,
  stands: 166,
  quote: 176,
  quoteOut: 200,
  lastLine: 207,
  cheer: 212,
  build: 240,
  mute: 252,
  drop: 256,
  // 7 the ending
  dropDate: 258,
  title: 264,
  final: 268,
  who: 270,
  credits: 272,
  end: 276,
};

export const DURATION = at(B.end) + 24;

// ------------------------------------------------------------------ the 558 days
const DAY = 86400000;
const D_DAY = Date.UTC(1957, 7, 31);
/** Days to go as the counter shows them on beat b (fractional beats allowed). */
export const daysAt = (b: number) => {
  const roll = (a: number, z: number, from: number, to: number) => {
    const u = Math.min(1, Math.max(0, (b - from) / (to - from)));
    const e = u * u * u * (u * (u * 6 - 15) + 10);
    return Math.round(a + (z - a) * e);
  };
  if (b < B.roll1) return 558;
  if (b < B.m2) return roll(558, 340, B.roll1, B.m2);
  if (b < B.roll2) return 340;
  if (b < B.m3) return roll(340, 10, B.roll2, B.m3);
  if (b < B.last10) return 10;
  if (b < B.day0) return 10 - (Math.floor(b) - (B.last10 - 1));
  return 0;
};
/** The date that many days before 31 Aug 1957, as dd.mm.yyyy. */
export const dateOfDays = (days: number) => {
  const d = new Date(D_DAY - days * DAY);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
};
/** Day n of the 558 (0 = 20 Feb 1956) of a date. */
export const dayOf = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1956, 1, 20)) / DAY);
{
  // the numbers on screen, from the dates
  const check: [number, number][] = [
    [dayOf(1957, 8, 31), 558],
    [dayOf(1957, 8, 31) - dayOf(1956, 9, 25), 340],
    [dayOf(1957, 8, 31) - dayOf(1957, 8, 21), 10],
  ];
  for (const [got, want] of check) if (got !== want) throw new Error(`days: ${got} ≠ ${want}`);
}

// ------------------------------------------------------------------ where the archive sits
/** Archive seconds = film seconds + OFFSET: the crowd's seventh answer on the last drop. */
export const OFFSET = ARCHIVE.seventhAnswer - tOf(B.drop);
/** Film seconds of an archive time (the unbroken part). */
export const filmOf = (src: number) => src - OFFSET;
/** The seven shouts in film seconds, film beats and the frames they show on. */
export const SHOUT_T = ARCHIVE.shouts.map(filmOf);
export const SHOUT_BEAT = SHOUT_T.map((t) => t / tOf(1));
export const SHOUT_FRAME = SHOUT_T.map(frameAt);
/** From this frame on the archive's picture and sound run together, unbroken, to the drop. */
export const SYNC_FRAME = Math.ceil(filmOf(ARCHIVE.field.from) * FPS);

// ------------------------------------------------------------------ the archive's sound
export type AudioPiece = { id: string; src: number; dur: number; at: number; fadeIn: number; fadeOut: number };
export const ARCHIVE_AUDIO: AudioPiece[] = [
  // one piece: from the near silence before his first word to the end of the seventh answer
  { id: "archive", src: ARCHIVE.soundFrom, dur: ARCHIVE.roarEnd - ARCHIVE.soundFrom, at: filmOf(ARCHIVE.soundFrom), fadeIn: 0.12, fadeOut: 0.5 },
];
if (filmOf(ARCHIVE.soundFrom) <= tOf(B.match)) throw new Error("the archive's sound would start before the cut into the real film");
if (ARCHIVE.soundFrom < 46.4) throw new Error("the archive's sound would carry the narrator");
/** The crowd's seventh answer fades under the drop: full until beat 257, gone by beat 260. */
export const ROAR_FADE = { from: tOf(B.drop + 1), to: tOf(B.drop + 4) };

// ------------------------------------------------------------------ the archive's picture
// Pieces of the archive film, each played at 1× from `src` (seconds) on its first frame.
// Before SYNC_FRAME the pictures are cut to the music (no archive sound under them); from it on
// picture and sound are the archive's own, unbroken.
export type PicturePiece = { id: string; from: number; to: number; src: number };
const LECTERN_1 = (at(B.stadium) - at(B.match)) / FPS;
export const ARCHIVE_PICTURE: PicturePiece[] = [
  // the match cut: the same side shot the drawing copies, in the song's silent bar
  { id: "lectern", from: at(B.match), to: at(B.stadium), src: ARCHIVE.lectern.from },
  // the second drop: the stadium from high up
  { id: "stadium", from: at(B.stadium), to: at(B.side2), src: ARCHIVE.stadium.from + 0.1 },
  // back to him (the side shot runs on)
  { id: "lectern2", from: at(B.side2), to: at(B.stands), src: ARCHIVE.lectern.from + LECTERN_1 },
  // the people in the stands
  { id: "stands", from: at(B.stands), to: SYNC_FRAME, src: ARCHIVE.stands.from + 0.1 },
  // from here the archive's own picture and sound, unbroken, to the drop
  { id: "sync", from: SYNC_FRAME, to: at(B.drop), src: SYNC_FRAME / FPS + OFFSET },
];
for (let i = 1; i < ARCHIVE_PICTURE.length; i++) {
  if (ARCHIVE_PICTURE[i].from !== ARCHIVE_PICTURE[i - 1].to) throw new Error(`archive picture pieces ${i - 1}/${i} do not meet`);
}
{
  const end = (p: PicturePiece) => p.src + (p.to - p.from) / FPS;
  const [lec, sta, lec2, stn, sync] = ARCHIVE_PICTURE;
  if (end(lec2) > ARCHIVE.lectern.cutEnd || end(lec) > ARCHIVE.lectern.cutEnd) throw new Error("the lectern shot runs out");
  if (end(sta) > ARCHIVE.stadium.to) throw new Error("the stadium shot runs out");
  if (end(stn) > ARCHIVE.stands.to) throw new Error("the stands shot runs out");
  if (sync.src < ARCHIVE.field.from) throw new Error("the unbroken part starts before the field shot");
}

// ------------------------------------------------------------------ the song
// Lowpass cutoff (Hz) and gain (dB) through the film, interpolated (cutoff on a log scale).
// Dry when the cutoff is ≥ 18 kHz. The song is the same loudness from its first beat (a squashed
// rip), so the lead-in's shape is made here: muffled under the question, opening a little on the
// answer and through the promise, whole from the first drop. Under his voice it is muffled again;
// the build opens it shout by shout and it is ducked under each of his shouts (DUCK).
export const MUSIC = {
  file: "merdeka/song.mp3",
  songFrom: songTime(SONG_START),
  filter: [
    { t: 0, hz: 600, db: -7 },
    { t: tOf(B.answer) - 0.004, hz: 700, db: -7 },
    { t: tOf(B.answer), hz: 2200, db: -4 },
    { t: tOf(B.promise), hz: 1800, db: -4.5 },
    { t: tOf(B.dive), hz: 4500, db: -3 },
    { t: tOf(B.road) - 0.004, hz: 11000, db: -1.5 },
    { t: tOf(B.road), hz: 20000, db: 0 },
    { t: tOf(B.stands + 6), hz: 20000, db: 0 },
    { t: tOf(B.quote) - 0.3, hz: 320, db: -4 },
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
// kinds "text" and "move" are listed for the record only (a fade or a small movement, not a cut the check can see)
export type Cue = { beat: number; frame: number; kind: "cut" | "shout" | "text" | "hit" | "move"; what: string };
export const CUES: Cue[] = [
  { beat: B.answer, frame: at(B.answer), kind: "hit", what: "钩子的答案 MER（只有字）" },
  { beat: B.answer + 2, frame: at(B.answer + 2), kind: "hit", what: "KA!" },
  { beat: B.promise, frame: at(B.promise), kind: "text", what: "许诺：1956.02.20 马六甲（钩子淡出时溶进来，不是硬切）" },
  { beat: B.target, frame: at(B.target), kind: "text", what: "31.08.1957" },
  { beat: B.span, frame: at(B.span), kind: "text", what: "558 days to go" },
  { beat: B.road, frame: at(B.road), kind: "cut", what: "第一次 Drop：长路，558 天" },
  { beat: B.m2, frame: at(B.m2), kind: "hit", what: "340 天：体育场动工" },
  { beat: B.m3, frame: at(B.m3), kind: "hit", what: "10 天：体育场完工，灯亮" },
  ...Array.from({ length: B.day0 - B.last10 }, (_, i) => ({ beat: B.last10 + i, frame: at(B.last10 + i), kind: "hit" as const, what: `还有 ${9 - i} 天` })),
  { beat: B.day0, frame: at(B.day0), kind: "cut", what: "0 天：1957 年 8 月 31 日" },
  { beat: B.date, frame: at(B.date), kind: "text", what: "31 August 1957 · Stadium Merdeka" },
  { beat: B.crowd, frame: at(B.crowd), kind: "text", what: "More than 20,000 people, waiting for one word" },
  { beat: B.walk, frame: at(B.walk), kind: "cut", what: "脚步踩上舞台" },
  { beat: B.wide, frame: at(B.wide), kind: "cut", what: "全景：走向讲台" },
  { beat: B.arrive, frame: at(B.arrive), kind: "cut", what: "走到位，推到真实镜头的构图" },
  { beat: B.touch, frame: at(B.touch), kind: "move", what: "双手搭上讲台" },
  { beat: B.name, frame: at(B.name), kind: "text", what: "名牌：Tunku Abdul Rahman" },
  { beat: B.match, frame: at(B.match), kind: "cut", what: "鼓点骤停：对位剪辑进真实影像" },
  { beat: B.stadium, frame: at(B.stadium), kind: "cut", what: "第二次 Drop：真实的体育场" },
  { beat: B.side2, frame: at(B.side2), kind: "cut", what: "回到他" },
  { beat: B.stands, frame: at(B.stands), kind: "cut", what: "看台" },
  { beat: SYNC_FRAME / FPB, frame: SYNC_FRAME, kind: "cut", what: "档案从这里起声画同步、一刀不剪" },
  { beat: B.quote, frame: at(B.quote), kind: "text", what: "宣言引文" },
  ...SHOUT_FRAME.map((f, k) => ({ beat: SHOUT_BEAT[k], frame: f, kind: "shout" as const, what: `第 ${k + 1} 声 Merdeka（原样）` })),
  { beat: B.drop, frame: at(B.drop), kind: "hit", what: "最后的大 Drop：闪白，金色新月（之后 11 角星一拍亮一个角）" },
  { beat: B.title, frame: at(B.title), kind: "text", what: "558 days. One word. Seven times." },
  { beat: B.final, frame: at(B.final), kind: "text", what: "That day, Malaya became independent." },
  { beat: B.who, frame: at(B.who), kind: "text", what: "Tunku Abdul Rahman" },
  { beat: B.credits, frame: at(B.credits), kind: "text", what: "出处" },
];

export const ALL_TEXT = ALL_TEXT_MK;
