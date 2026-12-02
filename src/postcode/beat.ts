// Postcode 的节拍常量。画面、配乐混音（scripts/gen-audio-postcode.ts）和自检
// （scripts/check-postcode.ts）都只从这里和 timeline.ts 取时间。
// 这个文件没有 import：Node 直接运行的脚本也会读取它。

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

// BGM: common-audio-bank/bgm/bgm_doc_trap_03.mp3, 90 BPM → one beat = 20 frames,
// an 8th = 10, a 16th = 5 (all whole frames). Measured on 2026-12-02 (onset comb +
// kick band): beat n of the file is at 0.3667 s + n × 0.6667 s, i.e. file frame
// 11 + 20n; the 808 and drums come in on beat 32 of the file (21.70 s, frame 651).
export const BPM = 90;
export const FRAMES_PER_BEAT = 20;
export const EIGHTH = 10;
export const STEP = 5; // 16th note
export const FRAMES_PER_BAR = 80;
export const BGM_FILE = "bgm_doc_trap_03.mp3";
export const BGM_FIRST_BEAT = 11; // file frame of beat 0
export const BGM_DROP = 651; // file frame of the drop (beat 32)
export const BGM_FRAMES = 2401; // 80.04 s

if (!Number.isInteger((FPS * 60) / BPM)) throw new Error("beat is not a whole number of frames");

// In the film the grid is fixed at frames 0, 20, 40 …: the BGM is placed so that
// its beats fall there (see timeline.ts, bgmStart ≡ 9 mod 20).
export const onBeat = (f: number) => Math.ceil(f / FRAMES_PER_BEAT - 1e-9) * FRAMES_PER_BEAT;
export const onEighth = (f: number) => Math.ceil(f / EIGHTH - 1e-9) * EIGHTH;
export const onStep = (f: number) => Math.round(f / STEP) * STEP;

export const seconds = (frame: number) => frame / FPS;
export const sampleAt = (frame: number) => Math.round((frame / FPS) * SAMPLE_RATE);
