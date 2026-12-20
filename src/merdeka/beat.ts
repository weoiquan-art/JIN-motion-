// Merdeka 的画幅、节拍常量。没有 import：Node 直接运行的混音、自检脚本也读它。
//
// 第七版（2026-12-20）换歌：public/merdeka/slow-motion.mp3（JIN 给的 “SLOW MOTION”，半枝桃，
// 187.4 s，不提交）。JIN：“上一个的背景音乐其实不是很合”，用这首重新排节奏。
//
// 歌的拍子（2026-12-20 量，scripts 在案例记录“第七版”）：用自检同一个起音检测（700 Hz 高通，
// 后 2 ms 对前 15 ms 的能量比，scripts/postcode/onset.ts）在每一拍附近找起音，分段拟合直线。
//   · 前奏（第 0–23 拍）稍慢：约 576.4 ms 一拍（104.1 BPM），第 0 拍是第一下重拍（文件 0.288 s）。
//     中间略有起伏，所以第 8、16 拍也各放一个锚点。
//   · 第 24 拍起是 105.56 BPM（568.399 ms 一拍），第 24–324 拍 51 个强起音对这条直线的残差 2.0 ms。
//   · 每段的起音对下面的锚点：前奏、主歌、副歌、第一个 Drop、最后的大 Drop 的中位误差都在 ±2 ms 内。
//   · 同一首歌，本机另一个工程（《槟城，慢慢逛》，../PenangFilm/src/clock.ts）量的锚点和这里差
//     3–11 ms（它的第 n 拍是这里的第 n + 32 拍），两边印证。
// 片内第 n 拍就是歌的第 n 拍；成片第 0 帧是歌的第一下重拍（文件的 SONG_T0 秒），歌一刀不剪放到片尾。
// 换算一律从锚点插值出绝对秒数再取整（不要每拍累加 17 帧：一拍 17.05 帧，256 拍会差 14 帧）。
//
// 歌的段落（第 n 拍；括号里是成片秒数）：
//   0 前奏，第一拍就是整套鼓 · 24（13.8）低音铺满、镲片抽掉的过门 · 32（18.4）主歌律动，52 起往上推 ·
//   64（36.6）合成器大副歌 · 96（54.7）人声进来、超低音抽掉 · 108（61.6）低音回来一半，127 过门 ·
//   128（72.9）第一个 Drop · 160（91.1）带人声的副歌 · 192（109.3）鼓抽掉，只剩铺底和合唱，
//   212 起自己的节奏推上去 · 224（127.5）停一小节，低音全空 · 228（129.8）最后的大 Drop ·
//   292（166.2）尾奏

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

export const SONG_FILE = "merdeka/slow-motion.mp3";
/** Measured beats of the song: [beat, file seconds of its attack]; straight lines in between, extended past the ends. */
export const SONG_ANCHORS: [number, number][] = [
  [0, 0.288],
  [8, 4.903],
  [16, 9.518],
  [23, 13.546],
  [24, 14.1143],
  [324, 184.634],
];
export const SONG_T0 = SONG_ANCHORS[0][1]; // the file time on the film's first frame (the first hit)

/** The tempo from beat 24 on (105.56 BPM); P and FPB are for durations counted in beats there. */
export const BPM = 60 / ((SONG_ANCHORS[5][1] - SONG_ANCHORS[4][1]) / (SONG_ANCHORS[5][0] - SONG_ANCHORS[4][0]));
export const P = 60 / BPM; // seconds per beat
export const FPB = FPS * P; // 17.05 frames per beat

const segment = (b: number) => {
  let i = 1;
  while (i < SONG_ANCHORS.length - 1 && SONG_ANCHORS[i][0] < b) i++;
  return i;
};
/** The song file's seconds at song beat b (fractional beats allowed). */
export const songTime = (b: number) => {
  const i = segment(b);
  const [a, ta] = SONG_ANCHORS[i - 1];
  const [z, tz] = SONG_ANCHORS[i];
  return ta + ((b - a) / (z - a)) * (tz - ta);
};
/** Film seconds of film beat f (= song beat f; fractional beats allowed). */
export const tOf = (f: number) => songTime(f) - SONG_T0;
/** Film frame (fractional) of film beat f. */
export const fOf = (f: number) => tOf(f) * FPS;
/** The frame a picture change for beat f lands on (the frame nearest to the beat). */
export const at = (f: number) => Math.round(fOf(f));
/** The frame nearest to a film time in seconds. */
export const frameAt = (seconds: number) => Math.round(seconds * FPS);
/** The film beat at a film time in seconds (the inverse of tOf). */
export const beatAt = (seconds: number) => {
  const t = seconds + SONG_T0;
  let i = 1;
  while (i < SONG_ANCHORS.length - 1 && SONG_ANCHORS[i][1] < t) i++;
  const [a, ta] = SONG_ANCHORS[i - 1];
  const [z, tz] = SONG_ANCHORS[i];
  return a + ((t - ta) / (tz - ta)) * (z - a);
};
/** The film beat at a (fractional) frame: the inverse of fOf. */
export const beatOf = (frame: number) => beatAt(frame / FPS);
/** The beat count as frame `frame` shows it (a beat turns on the frame nearest to it). */
export const beatNow = (frame: number) => beatOf(frame + 0.5);
export const isBar = (f: number) => Number.isInteger(f) && f % 4 === 0;
export const sampleAt = (seconds: number) => Math.round(seconds * SAMPLE_RATE);
for (let i = 1; i < SONG_ANCHORS.length; i++) if (!(SONG_ANCHORS[i][0] > SONG_ANCHORS[i - 1][0] && SONG_ANCHORS[i][1] > SONG_ANCHORS[i - 1][1])) throw new Error(`song anchors out of order at ${i}`);
