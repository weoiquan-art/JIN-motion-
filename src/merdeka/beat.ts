// Merdeka 的画幅、节拍常量（2026-12-05）。没有 import：Node 直接运行的混音、自检脚本也读它。
//
// 歌：public/merdeka/song.mp3（JIN 给的“remotion歌”，不提交）。量出来是 124 BPM，
// 第 n 拍在文件的 0.0265 + n × 60/124 s：这是底鼓“咔”的一声（700 Hz–4 kHz 高通后的起音，
// 600 多拍里 90 % 落在 ±2 ms 内）；底鼓的低频要再过 40 ms 左右才最响，按低频拟合会晚 43.5 ms。小节从
// 第 0 拍起每 4 拍一个。两处近乎静音的整小节：第 152–155 拍（73.6 s）和第 252–255 拍
// （122.0 s；252–253 静，254–255 是两拍蓄力），之后第 156 拍（75.55 s）、第 256 拍（123.94 s）
// 重拍砸回来。中间每小节的能量几乎一样（压得很扁的翻录），蓄力要靠混音做。
//
// 第三版（2026-12-05 夜）：歌从头放、一刀不剪。片内第 f 拍 = 歌的第 f 拍，片内的拍子始终是
// f × 60/124 秒（歌文件里第 0 拍前的 26.5 ms 不放）：第 0–151 拍是画出来的前置（第 40–43、
// 72–75 拍底鼓抽空，第 44 拍第一次 Drop），第 152–155 拍是鼓点骤停的静音小节（切进真实影像），
// 第 156 拍第二次 Drop，第 252–255 拍是第二个静音小节，第 256 拍是最后的大 Drop。
//
// 第四版（2026-12-10）：真片照第二版，切进来他就开口，所以歌在第 156 拍跳一次（JUMP）：片内
// 第 0–155 拍 = 歌的第 0–155 拍（前置和鼓点骤停的静音小节）；片内第 156 拍起 = 歌的第 188 拍起，
// 跳过歌的 8 小节（第 156–187 拍，第二次 Drop 的前一半）。跳在小节线上、整句对齐，接缝落在他宣读、
// 歌被低通压闷的地方。片内第 220–223 拍 = 歌的第二个静音小节，第 224 拍 = 歌的第 256 拍，最后的大 Drop。

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

export const BPM = 124;
export const P = 60 / BPM; // seconds per beat
export const FPB = FPS * P; // 14.516 frames per beat

export const SONG_T0 = 0.0265; // file time of song beat 0 (the kick's click)
export const SONG_START = 0; // song beat at film beat 0
/** From film beat `at` on, the song plays `by` beats further on (8 bars skipped on a bar line). */
export const JUMP = { at: 156, by: 32 };

export const songTime = (songBeat: number) => SONG_T0 + songBeat * P;
export const songBeatOf = (f: number) => SONG_START + f + (f >= JUMP.at ? JUMP.by : 0);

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
