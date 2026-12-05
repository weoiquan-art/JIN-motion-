// Every word on screen in Merdeka. JIN wants subtitles in English, Chinese and Malay, with
// English the main one ("视频的内容是要英文，华语，马来语的字幕 但主流是英文"), so every line is
// { en, zh, ms }: English large, then Chinese, then Malay.
// Third version: the same facts as the second, spread over the song's first 73 seconds so each
// card can be read (JIN: "字还没看清读懂就切走了").
// No imports: the font script reads it. Sources for each fact are in
// docs/cases/2026-12-05-merdeka-moment/case.md. After editing: npm run fonts:merdeka

export type Line = { en: string; zh: string; ms: string };

export const TEXT = {
  // the hook (the 43.03 reference: a question, then the answer) — words only, no voice
  hook: {
    en: ["Which word did Malaya", "wait ", "558 days", " to hear?"],
    zh: "马来亚等了 558 天，只为听到哪个词？",
    ms: "Perkataan apakah yang dinanti Tanah Melayu selama 558 hari?",
  },
  word: "MERDEKA",
  syllables: ["MER", "DE", "KA!"],
  meaning: { en: "= independence", zh: "独立" },
  // the promise: 20 Feb 1956 → 31 Aug 1957 on a line
  promise: {
    date: "20 February 1956",
    place: "MELAKA",
    en: ["Tunku Abdul Rahman announces", "the date of independence"],
    zh: "东姑阿都拉曼在马六甲宣布独立日期",
    ms: "Tunku Abdul Rahman mengumumkan tarikh kemerdekaan di Melaka",
  },
  target: { date: "31 August 1957", en: "Independence Day", zh: "独立日", ms: "Hari Kemerdekaan" },
  span: { en: "558 days to go", zh: "还有 558 天", ms: "558 hari lagi" } as Line,
  years: ["1956", "1957"],
  ends: ["20.02.1956", "31.08.1957"],
  // the countdown on the road
  days: { en: "DAYS TO GO", one: "DAY TO GO", zh: "天", ms: "HARI LAGI" },
  milestones: [
    { date: "25.09.1956", en: "Work begins on Stadium Merdeka", zh: "默迪卡体育场动工", ms: "Pembinaan Stadium Merdeka bermula" },
    { date: "21.08.1957", en: "The stadium is finished", zh: "体育场完工", ms: "Stadium Merdeka siap dibina" },
  ],
  theDate: { en: "31 August 1957", zh: "1957 年 8 月 31 日", ms: "31 Ogos 1957" } as Line,
  venue: { en: "Stadium Merdeka, Kuala Lumpur", zh: "吉隆坡 · 默迪卡体育场", ms: "" } as Line,
  crowd: { en: "More than 20,000 people,", zh: "两万多人，在等一个词", ms: "Lebih 20,000 orang menanti satu perkataan" } as Line,
  crowd2: "waiting for one word",
  name: { en: "Tunku Abdul Rahman", zh: "东姑阿都拉曼", ms: "" } as Line,
  role: { en: "Father of Independence", zh: "国父", ms: "Bapa Kemerdekaan" } as Line,
  // his reading: the clause of the proclamation (English text and the Jawi original read in
  // Rumi), shown as a quotation, not a word-by-word subtitle
  proclamation: {
    label: { en: "PROCLAMATION OF INDEPENDENCE", zh: "独立宣言", ms: "Pemasyhuran Kemerdekaan" } as Line,
    en: ["“…shall be for ever a sovereign, democratic", "and ", "independent", " State…”"],
    zh: "“……永远是一个独立自主的民主国家……”",
    ms: ["“…akan kekal menjadi sebuah negara demokrasi yang ", "merdeka", " dan berdaulat…”"],
  },
  // his last line before the cheer (the printed proclamation ends with the place and date)
  lastLine: { en: "“…Kuala Lumpur, 31 August 1957.”", zh: "“……吉隆坡，1957 年 8 月 31 日。”", ms: "“…Kuala Lumpur, 31 haribulan Ogos 1957.”" } as Line,
  hudDate: "31.08.1957",
  hudPlace: "STADIUM MERDEKA · KUALA LUMPUR",
  hudArchive: "ARCHIVE · FILEM NEGARA MALAYSIA",
  count: "/ 7",
  dayTag: "DAY 0",
  title: { en: "558 days. One word. Seven times.", zh: "558 天，一个词，七声。", ms: "558 hari. Satu perkataan. Tujuh laungan." } as Line,
  final: { en: "That day, Malaya became independent.", zh: "这一天，马来亚独立。", ms: "Hari itu, Tanah Melayu merdeka." } as Line,
  // the ending's emblem: the crescent and star of the Federation of Malaya's flag (1950–1963),
  // whose star had 11 points, one for each state (14 from 1963)
  star: { en: ["In 1957 the star had 11 points,", "one for each state."], zh: "1957 年的星有 11 个角，一个角代表一个州。", ms: "Pada tahun 1957, bintangnya berbucu 11: satu bagi setiap negeri." },
  credits: ["Archive footage: Filem Negara Malaysia · FINAS", "Tunku Abdul Rahman proclaims independence · Stadium Merdeka · 31.08.1957"],
};

const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : typeof v === "number" ? [String(v)] : []);

export const ALL_TEXT_MK = [...strings(TEXT), "0123456789/×.,:;!?·—–…“”‘’()，。！？：、＝=+-"].join("");
