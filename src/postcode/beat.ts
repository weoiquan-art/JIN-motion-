// Postcode 的画面常量：帧率、画幅、采样率。
// 节拍不在这里：两个版本各有一套拍点时钟（clock.ts），时间表（timeline.ts）按它排。
// 这个文件没有 import：Node 直接运行的脚本也会读取它。

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SAMPLE_RATE = 48000;

export const seconds = (frame: number) => frame / FPS;
// fractional frames are fine: sounds are placed on the exact beat, not the rounded frame
export const sampleAt = (frame: number) => Math.round((frame / FPS) * SAMPLE_RATE);
