// Merdeka 的画幅、节拍常量（2026-12-05）。没有 import：Node 直接运行的混音、自检脚本也读它。
//
// 歌：public/merdeka/song.mp3（JIN 给的“remotion歌”，不提交）。量出来是 124 BPM，
// 第 n 拍在文件的 0.0265 + n × 60/124 s：这是底鼓“咔”的一声（700 Hz–4 kHz 高通后的起音，
// 600 多拍里 90 % 落在 ±2 ms 内）；底鼓的低频要再过 40 ms 左右才最响，按低频拟合会晚 43.5 ms。小节从
// 第 0 拍起每 4 拍一个。两处近乎静音的整小节：第 152–155 拍（73.6 s）和第 252–255 拍
// （122.0 s；252–253 静，254–255 是两拍蓄力），之后第 156 拍（75.55 s）、第 256 拍（123.94 s）
// 重拍砸回来。中间每小节的能量几乎一样（压得很扁的翻录），蓄力要靠混音做。
//
// 歌的段落（小节 = 4 拍，按小节之间的频谱相似度量出来，见案例记录“素材实测”）：
//   0–9 前奏 I · 10 底鼓抽空 · 11–17 A（第一次 Drop）· 18 底鼓抽空 · 19–26 B · 27–37 I′（像前奏，
//   27 是引子）· 38 静音 · 39–45 A′（第二次 Drop）· 46 过门 · 47–54 B′ · 55–62 C · 63 静音和蓄力 ·
//   64–71 D（最后的大 Drop）· 72–79 B″。B、B′、B″ 同位置的小节几乎一样（0.96–0.97），B 本身又是
//   两个几乎一样的 4 小节。
//
// 第五版（2026-12-11）：开头和人生段落变长，歌用它自己的小节拼长：SONG_BARS 是片内每一小节放歌的
// 哪一小节。拼接只在小节线上，两边是歌里同一位置的重复（B、B′ 的 4 小节循环），所以 4 拍一句的
// 句法不断；Drop 不加。片内第 0–1 小节没有歌（只有屋里的声音）；歌的第 0 拍在片内第 8 拍，所以
// 第一次 Drop（歌的第 44 拍）在片内第 52 拍。两处低谷（1941 年 12 月、华玲）照歌自己的走法从 B 的
// 末小节进 I′，压闷，再从 I′ 的第 33 小节接进底鼓抽空的第 18 小节，底鼓回来时下一场开始。0 天
// （片内第 516 拍）起和第四版完全一样：歌的第 27 小节起，第 38 小节静音切真片，再接歌的第 47 小节，
// 片内第 632 拍 = 歌的第 256 拍，最后的大 Drop。

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

export const BPM = 124;
export const P = 60 / BPM; // seconds per beat
export const FPB = FPS * P; // 14.516 frames per beat

export const SONG_T0 = 0.0265; // file time of song beat 0 (the kick's click)

const range = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
const repeat = (n: number, xs: number[]) => Array.from({ length: n }, () => xs).flat();
// the three stretches of B: B's first six bars, B′'s bars 49–52 (the middle of B′, its two
// halves' seam inside) round and round, back into B for its last bars, which lead into I′ as the
// song does (26 → 27). Joins (measured, the lower of the two sides): 24→49 0.958, 52→49 0.964,
// 51→20 0.956.
const RUN = (loops: number) => [...range(19, 24), ...repeat(loops, range(49, 52)), 49, 50, 51, ...range(20, 26)];
// a low point: I′ from its lead-in, muffled, then the kick-out bar before B (33→18: bar 33 is like
// bar 17, 0.872; bar 18 itself has no kick, so it is unlike any I′ bar, 0.46)
const QUIET = [...range(27, 33), 18];
/** The song bar each film bar plays (null: no song). */
export const SONG_BARS: (number | null)[] = [
  null,
  null, // the room before the music
  ...range(0, 18), // the intro, the first drop (film beat 52), the kick-out
  ...RUN(3), // 1920 to the night of 8 December 1941 (28 bars)
  ...QUIET, // that night
  ...RUN(7), // the occupation to Baling (44 bars)
  ...QUIET, // Baling
  ...RUN(1), // London and Melaka, 1956 (20 bars)
  ...range(27, 38), // day 0 to the cut into the real film (as the fourth version)
  ...range(47, 79), // the real film, the build, the last drop (as the fourth version)
];
/** Song beat at film beat f (NaN where there is no song). */
export const songBeatOf = (f: number) => {
  const k = Math.floor(f / 4);
  const bar = SONG_BARS[k];
  return bar === null || bar === undefined ? NaN : bar * 4 + (f - 4 * k);
};
/** Film beats where the song is spliced (the bar before is not the song's own bar before). */
export const SPLICES = SONG_BARS.flatMap((bar, k) => (k > 0 && bar !== null && SONG_BARS[k - 1] !== null && bar !== (SONG_BARS[k - 1] as number) + 1 ? [4 * k] : []));
export const songTime = (songBeat: number) => SONG_T0 + songBeat * P;

/** Film seconds of film beat f (fractional beats allowed). */
export const tOf = (f: number) => f * P;
/** Film frame (fractional) of film beat f. */
export const fOf = (f: number) => f * FPB;
/** The frame a picture change for beat f lands on (the frame nearest to the beat). */
export const at = (f: number) => Math.round(fOf(f));
/** The frame nearest to a film time in seconds. */
export const frameAt = (seconds: number) => Math.round(seconds * FPS);
/** The beat count as frame `frame` shows it (a beat turns on the frame nearest to it). */
export const beatNow = (frame: number) => (frame + 0.5) / FPB;
export const isBar = (f: number) => Number.isInteger(f) && f % 4 === 0;
export const sampleAt = (seconds: number) => Math.round(seconds * SAMPLE_RATE);
