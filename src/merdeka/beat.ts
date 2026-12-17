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
// 第五版（2026-12-11）用歌自己的小节拼长到 316 秒（20 个接缝）。第六版（2026-12-17）JIN：“视频尽量
// 做到 bgm 1 次循环就好”：歌从片头第一帧起完整放一遍，不剪、不拼、不跳，片内第 n 拍就是歌的
// 第 n 拍。画面去配歌：第一次 Drop（第 44 拍）是剑桥毕业，第二次 Drop（第 156 拍）他走上讲台，
// 歌自己的静音小节（第 152–155 拍）落在“两万多人，在等一个词”上，第 184 拍过门的那一小节压成
// 静音切真片，最后的大 Drop（第 256 拍）是第七声的回应。SONG_BARS 留着给混音和自检用，现在
// 就是 0、1、2……，SPLICES 是空的。

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

export const BPM = 124;
export const P = 60 / BPM; // seconds per beat
export const FPB = FPS * P; // 14.516 frames per beat

export const SONG_T0 = 0.0265; // file time of song beat 0 (the kick's click)

const range = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
/** The song bar each film bar plays (null: no song): the whole song once, from the first frame. */
export const SONG_BARS: (number | null)[] = range(0, 79);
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
