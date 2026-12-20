// What is in public/merdeka/archive.mp4 (JIN 给的 merdeka_1957_archive.mp4，不提交):
// 1920×1080, 25 fps, 110 s, black and white, the film itself 1398 px wide in the middle
// (x 261–1658), the FINAS logo top left and the FNM logo bottom right inside the picture.
// Everything here was measured on 2026-12-05 (scripts and pictures in the case notes):
//  · shot cuts: frame differences + histogram changes;
//  · the seven "Merdeka!": his single voice shows as arched harmonics (pitch around
//    330–360 Hz) and the crowd's answer as broadband roar; the onsets below are where his
//    harmonics start (checked by eye on zoomed spectrograms);
//  · the voice before the shouts. Up to 46.35 s a studio narrator speaks (brighter: 2–6 kHz
//    only 12–13 dB under 200–1000 Hz, pitch around 200–220 Hz); 46.45–47.30 s is near silence
//    (−43 … −51 dB, no crowd); from 47.35 s it is his live voice through the stadium's
//    loudspeakers (18–20 dB, pitch around 240–250 Hz), the same voice as the closing line.
//    Phrases (150–1000 Hz above −38 dB): 47.35–52.65 | 53.20–56.86 | 57.59–61.53 |
//    62.34–64.88, then the first cheer.
//    Gemini's transcript (snippet (3).md) has him reading "…akan kekal menjadi sebuah negara
//    demokrasi yang merdeka dan berdaulat…" here; nobody has listened, so the film shows that
//    clause as a quotation of the proclamation, not as a word-by-word subtitle.
// Third version: nothing of the archive is heard before the cut into the real film (JIN: his
// voice is the climax and must not be heard early), and its sound is never the narrator's.
// Fourth version (2026-12-10), as the second: he speaks the moment the film cuts in. His reading
// in two pieces: A from the pause before his first word, cut in the pause after the first phrase;
// B from the pause before the third phrase, unbroken to the end of the seventh answer (the second
// phrase, 53.20–56.86, is left out, 3.85 s).
// Seventh version (2026-12-20, the new song): the reading is whole again. Piece A runs from the
// pause before his first word through his third phrase; piece B from the same pause before his
// last phrase, unbroken to the end of the seventh answer. Between them 0.25 s is left out (the
// exact amount comes from the song's clock, timeline.ts), inside the 0.8 s pause before his last
// phrase: the picture changes pieces on the archive's own cut there (61.52 s), the sound with a
// short crossfade a little later in the same pause.
// No React here: the mix and the self-check (Node) import it.

export const ARCHIVE = {
  file: "merdeka/archive.mp4",
  fps: 25,
  /** The film inside the frame, source pixels. */
  picture: { x: 261, y: 0, w: 1398, h: 1080 },
  cuts: [4.08, 6.4, 8.6, 11.12, 15.44, 22.2, 28.16, 33.72, 36.92, 41.8, 45.0, 48.44, 54.28, 56.12, 58.44, 60.92, 61.52, 63.32, 66.4, 67.84, 69.88, 72.36, 75.2, 78.0, 88.56, 91.88, 95.92, 98.96, 102.48, 105.4],
  /** The stadium from high up, a light tower in the middle (33.72–36.92). */
  stadium: { from: 33.72, to: 36.92 },
  /** Side shot of him at the lectern, holding the paper (36.92–41.80); the drawn shot matches its frame at 37.7 s. */
  lectern: { from: 37.6, cutEnd: 41.8 },
  /** People in the stands (41.80–45.00). */
  stands: { from: 41.8, to: 45.0 },
  /** The field and the stands, wide (45.00–48.44): from here the archive runs unbroken, picture and sound. */
  field: { from: 45.0, to: 48.44 },
  /** Front shot of the dais, him at the lectern in the middle (48.44–54.28). */
  front: { from: 48.44, to: 54.28 },
  /** The narrator is out by 46.35 s: nothing of the archive's sound may start before this. */
  narratorOut: 46.4,
  /** His reading: four phrases, the last one the proclamation's closing line. */
  voice: 47.35,
  /** His reading, piece A: from the pause before his first word, through his third phrase, its sound to the middle of the pause after it. */
  readA: { from: 47.2, voice: 47.35, voiceEnd: 61.53, to: 61.9 },
  /** Piece B: from that pause (where exactly comes from the clock) to the end of the seventh answer; his last phrase starts here. */
  readB: { voice: 62.34 },
  /** The archive's own cut inside that pause: the picture goes from piece A to piece B on it. */
  join: 61.52,
  phrases: [
    [47.35, 52.65],
    [53.2, 56.86],
    [57.59, 61.53],
    [62.34, 64.88],
  ],
  /** His last phrase before the cheer ("… Kuala Lumpur, 31 haribulan Ogos 1957", as the printed proclamation ends). */
  lastLine: { from: 62.34, to: 64.88 },
  cheer: 64.8,
  /** The seven "Merdeka!" (his voice), seconds. */
  shouts: [67.22, 70.64, 73.76, 76.56, 79.53, 82.23, 84.79],
  /** The crowd's seventh answer: a dip after his voice (85.80–85.95), then it rises from 86.0, full by 86.3, gone by 87.8. */
  seventhAnswer: 86.1,
  /** A new sound starts at 88.45 (the next shot): the archive must be out by then. */
  roarEnd: 88.3,
} as const;
