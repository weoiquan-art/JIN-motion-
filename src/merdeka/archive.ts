// What is in public/merdeka/archive.mp4 (JIN 给的 merdeka_1957_archive.mp4，不提交):
// 1920×1080, 25 fps, 110 s, black and white, the film itself 1398 px wide in the middle
// (x 261–1658), the FINAS logo top left and the FNM logo bottom right inside the picture.
// Everything here was measured on 2026-12-05 (scripts and pictures in the case notes):
//  · shot cuts: frame differences + histogram changes;
//  · the seven "Merdeka!": his single voice shows as arched harmonics (pitch around
//    330–360 Hz) and the crowd's answer as broadband roar; the onsets below are where his
//    harmonics start (checked by eye on zoomed spectrograms);
//  · his voice before them: voiced runs 58.03–61.52 s and 62.36–64.66 s, the proclamation's
//    closing line ("… Kuala Lumpur, 31 haribulan Ogos 1957", as on the printed proclamation);
//    the first wave of cheering bursts at 64.8 s.
// No React here: the mix and the self-check (Node) import it.

export const ARCHIVE = {
  file: "merdeka/archive.mp4",
  fps: 25,
  /** The film inside the frame, source pixels. */
  picture: { x: 261, y: 0, w: 1398, h: 1080 },
  cuts: [4.08, 6.4, 8.6, 11.12, 15.44, 22.2, 28.16, 33.72, 36.92, 41.8, 45.0, 48.44, 54.28, 56.12, 58.44, 60.92, 61.52, 63.32, 66.4, 67.84, 69.88, 72.36, 75.2, 78.0, 88.56, 91.88, 95.92, 98.96, 102.48, 105.4],
  /** Side shot of him at the lectern, holding the paper (36.92–41.80); the drawn shot matches its frame at 37.7 s. */
  lectern: { from: 37.6, cutEnd: 41.8 },
  /** Where his voice is taken from (a word starts at 58.03). */
  voiceFrom: 57.98,
  kualaLumpur: 60.92,
  date: 62.36,
  dateEnd: 64.66,
  cheer: 64.8,
  /** The seven "Merdeka!" (his voice), seconds. */
  shouts: [67.22, 70.64, 73.76, 76.56, 79.53, 82.23, 84.79],
  /** The crowd's seventh answer starts about here and is 15 dB down by 87.6 s. */
  seventhAnswer: 86.15,
  roarEnd: 88.5,
} as const;
