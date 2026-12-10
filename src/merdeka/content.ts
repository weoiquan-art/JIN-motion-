// Every word on screen in Merdeka. JIN wants subtitles in English, Chinese and Malay, with
// English the main one ("视频的内容是要英文，华语，马来语的字幕 但主流是英文"), so every line is
// { en, zh, ms }: English large, then Chinese, then Malay.
// Third version: the same facts as the second, spread over the song's first 73 seconds so each
// card can be read (JIN: "字还没看清读懂就切走了").
// Fourth version: the lead-in tells his life instead of the stadium being built.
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
  // his life (fourth version, Life.tsx, beats 24–108): one card at a time under the year, in
  // the order of timeline.ts CARDS. JIN: the lead-in is about what he went through and what held
  // him back, the man and his times. The war card's second line (and the second part of its
  // Chinese and Malay) comes four beats later, with the occupation.
  life: [
    { en: ["Alor Setar, Kedah.", "A sultan's seventh son,", "one of 45 children."], zh: "吉打亚罗士打。苏丹的第七个儿子，45 个孩子之一。", ms: "Alor Setar, Kedah. Putera ketujuh sultan, seorang daripada 45 orang anak baginda." },
    { en: ["Cambridge: a degree —", "but not yet a lawyer."], zh: "剑桥毕业，但还不是律师。", ms: "Cambridge: berijazah, tetapi belum menjadi peguam." },
    { en: ["Home to Kedah:", "a district officer."], zh: "回到吉打，当县长。", ms: "Pulang ke Kedah sebagai Pegawai Daerah." },
    { en: ["London again,", "to qualify for the Bar —"], zh: "再去伦敦，要考律师资格——", ms: "Ke London sekali lagi untuk menjadi peguam —" },
    // the second line comes with the occupation (beat 72), the counter on 1941, rolling on to 1945
    { en: ["War calls him home.", "Japan occupies Malaya."], zh: ["战争把他召回家。", "日本占领马来亚。"], ms: ["Perang memanggilnya pulang.", "Jepun menduduki Tanah Melayu."] },
    { en: ["A lawyer at last —", "24 years after Cambridge."], zh: "终于当上律师，离剑桥毕业已经 24 年。", ms: "Akhirnya menjadi peguam — 24 tahun selepas Cambridge." },
    { en: ["Reluctantly,", "he agrees to lead UMNO."], zh: "他本不想当，被劝了很久，才答应领导巫统。", ms: "Dengan berat hati, beliau bersetuju memimpin UMNO." },
    { en: ["Malays, Chinese, Indians:", "one Alliance — 51 of 52 seats."], zh: "马来人、华人、印度人结成一个联盟，52 席赢下 51 席。", ms: "Melayu, Cina, India: satu Perikatan — 51 daripada 52 kerusi." },
    { en: ["Peace talks fail.", "The jungle war goes on."], zh: "和谈失败，丛林战还在打。", ms: "Rundingan damai gagal. Perang di hutan berterusan." },
    { en: ["A treaty in London.", "In Melaka, he names the day."], zh: "在伦敦签约；在马六甲，他宣布独立的日子。", ms: "Perjanjian di London. Di Melaka, beliau mengumumkan tarikhnya." },
  ] as { en: string[]; zh: string | string[]; ms: string | string[] }[],
  // the counter after the treaty: the days to 31 August 1957
  days: { en: "DAYS TO GO", one: "DAY TO GO", zh: "天", ms: "HARI LAGI" },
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
