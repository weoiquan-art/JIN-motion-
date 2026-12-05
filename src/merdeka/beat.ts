// Merdeka 的画幅、节拍常量（2026-12-05）。没有 import：Node 直接运行的混音、自检脚本也读它。
//
// 歌：public/merdeka/song.mp3（JIN 给的“remotion歌”，不提交）。量出来是 124 BPM，
// 第 n 拍在文件的 0.0265 + n × 60/124 s：这是底鼓“咔”的一声（700 Hz–4 kHz 高通后的起音，
// 600 多拍里 90 % 落在 ±2 ms 内）；底鼓的低频要再过 40 ms 左右才最响，按低频拟合会晚 43.5 ms。小节从
// 第 0 拍起每 4 拍一个。两处近乎静音的整小节：第 152–155 拍（73.6 s）和第 252–255 拍
// （122.0 s），之后第 156 拍（75.55 s）、第 256 拍（123.94 s）重拍砸回来。
// 副歌每 32 拍重复一次（第 168 拍和第 200 拍的色度相似度 0.999、低频节奏型 0.985）。
//
// 片子从歌的第 152 拍（第一个静音小节）开始，放 16 拍；然后接到第 200 拍（同一乐句位置，
// 听起来就是往下放），一直放到第 288 拍。所以片内第 f 拍 = 歌的第 152 + f 拍（f < 16）或
// 第 184 + f 拍（f ≥ 16），片内的拍子始终是 f × 60/124 秒：第 4 拍是第二次 Drop，
// 第 72 拍是最后的大 Drop。

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

export const BPM = 124;
export const P = 60 / BPM; // seconds per beat
export const FPB = FPS * P; // 14.516 frames per beat

export const SONG_T0 = 0.0265; // file time of song beat 0 (the kick's click)
export const SONG_START = 152; // song beat at film beat 0
export const JUMP_AT = 16; // film beat where the song jumps …
export const JUMP_TO = 200; // … to this song beat
export const SONG_END_BEAT = 288;

export const songTime = (songBeat: number) => SONG_T0 + songBeat * P;
export const songBeatOf = (f: number) => (f < JUMP_AT ? SONG_START + f : JUMP_TO + (f - JUMP_AT));

/** Film seconds of film beat f (fractional beats allowed). */
export const tOf = (f: number) => f * P;
/** Film frame (fractional) of film beat f. */
export const fOf = (f: number) => f * FPB;
/** The frame a picture change for beat f lands on (the frame nearest to the beat). */
export const at = (f: number) => Math.round(fOf(f));
/** The beat count as frame `frame` shows it (a beat turns on the frame nearest to it). */
export const beatNow = (frame: number) => (frame + 0.5) / FPB;
export const isBar = (f: number) => Number.isInteger(f) && f % 4 === 0;
export const sampleAt = (seconds: number) => Math.round(seconds * SAMPLE_RATE);
