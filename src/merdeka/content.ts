// Every word on screen in Merdeka. No imports: the font script reads it. Sources for each fact
// are in docs/cases/2026-12-05-merdeka-moment/case.md. After editing: npm run fonts:merdeka
//
// Fifth version (2026-12-11), JIN: no three languages crowded on one picture. The subtitle
// language is a parameter (the composition's `lang` prop): its line large, English small under
// it, two lines a card at most (a line that does not fit becomes two cards). This time Chinese;
// Malay later ("马来文版本以后再做，但参数要留好"): a card with no `ms` stops a Malay render
// with a list of what is missing (captions.tsx), so nothing renders half-translated.
// The cards of his life were checked against their sources with JIN (case notes, fifth version).
// Sixth version (2026-12-17): every card is a limit on him, the twist of fate, or a step towards
// the role (JIN: "机缘巧合", "限制", "国父的一步"); the rest were cut. Each card lands on a cut and
// is gone on the next one (timeline.ts CAPTIONS); the year sits in its own line at the top.

/** The subtitle language: its line large, English small under it. */
export type Lang = "zh" | "ms";
/** One card: the main language's line (large) and the English line (small). */
export type Cap = { zh: string; en: string; ms?: string };

export const TEXT = {
  // the title over the opening shot (Life.tsx Hook). JIN after the sixth version (2026-12-18): a
  // title that says what this child would do, "这个孩子独立了整个马来西亚", to catch the eye. In 1957
  // it was Malaya that became independent (Malaysia was formed in 1963, with Sabah and Sarawak),
  // as the film's last card says; JIN chose this wording
  hook: { zh: "这个孩子，后来带领马来亚独立", en: "This child went on to lead Malaya to independence" } as Cap,
  // the opening and his life (Life.tsx), in the order they appear; timeline.ts CAPTIONS times them
  caps: {
    child: { zh: "没人想到，这个孩子会改变一个国家。", en: "No one imagined this child would change a nation." },
    son: { zh: "东姑阿都拉曼，吉打苏丹的第七个儿子", en: "Tunku Abdul Rahman, seventh son of the Sultan of Kedah" },
    england: { zh: "1920 年，17 岁，他去英国读书", en: "1920: at 17, he goes to England to study" },
    tutor: { zh: "功课吃力，他靠私人老师补习", en: "He struggles, and needs a private tutor" },
    degree: { zh: "1925 年，他从剑桥毕业", en: "1925: he graduates from Cambridge" },
    bar: { zh: "再去伦敦考律师，又被战争打断", en: "Back in London for the Bar, he is stopped by the war" },
    invasion: { zh: "1941 年，日军入侵马来亚", en: "1941: Japan invades Malaya" },
    lawyer: { zh: "1949 年 1 月，45 岁，他终于考过律师考试", en: "In January 1949, aged 45, he finally passed his Bar finals" },
    razak: { zh: "1951 年，阿都拉萨上门请他领导巫统", en: "1951: Abdul Razak comes to ask him to lead UMNO" },
    agrees: { zh: "他推给拉萨；拉萨说自己太年轻，他才答应", en: "He points to Razak, who says he is too young. So he agrees" },
    alliance: { zh: "三族联盟大选，52 席赢 51 席", en: "The Alliance of three races wins 51 of 52 seats" },
    donation: { zh: "去伦敦的路费不够，百姓交出金手镯和戒指", en: "Short of the fare to London, people give gold bangles and rings" },
    signs: { zh: "1956 年 2 月，他在伦敦签下独立协议", en: "February 1956: in London, he signs the agreement" },
    announces: { zh: "他在马六甲宣布：1957 年 8 月 31 日独立", en: "In Melaka he announces: independence on 31 August 1957" },
  } satisfies Record<string, Cap>,
  // the counter in Melaka: the days to 31 August 1957 ("还有 558 天"), then day 0
  days: { before: { zh: "还有", ms: "" }, after: { zh: "天", ms: "hari lagi" }, en: "DAYS TO GO", one: "DAY TO GO" },
  dayTag: { zh: "第 0 天", en: "DAY 0", ms: "Hari ke-0" } as Cap,
  // day 0 at the stadium (Merdeka.tsx StadiumText)
  theDate: { zh: "1957 年 8 月 31 日，默迪卡体育场", en: "31 August 1957 · Stadium Merdeka, Kuala Lumpur" } as Cap,
  crowd: { zh: "两万多人，在等一个词", en: "More than 20,000 people, waiting for one word", ms: "Lebih 20,000 orang menanti satu perkataan" } as Cap,
  // the name tag on the stage and at the end
  name: { zh: "东姑阿都拉曼 · 国父", en: "Tunku Abdul Rahman · Father of Independence" } as Cap,
  // his reading: a clause of the proclamation (English text and the Jawi original read in Rumi),
  // shown as a quotation, not a word-by-word subtitle
  proclamation: { zh: "“……永远是一个独立自主的民主国家……”", en: "“…shall be for ever a sovereign, democratic and independent State…”", ms: "“…akan kekal menjadi sebuah negara demokrasi yang merdeka dan berdaulat…”" } as Cap,
  // his last line before the cheer (the printed proclamation ends with the place and date)
  lastLine: { zh: "“……吉隆坡，1957 年 8 月 31 日。”", en: "“…Kuala Lumpur, 31 August 1957.”", ms: "“…Kuala Lumpur, 31 haribulan Ogos 1957.”" } as Cap,
  hudDate: "31.08.1957",
  hudPlace: "STADIUM MERDEKA · KUALA LUMPUR",
  hudArchive: "ARCHIVE · FILEM NEGARA MALAYSIA",
  word: "MERDEKA",
  count: "/ 7",
  meaning: { zh: "Merdeka ＝ 独立", en: "= independence" } as Cap,
  // the ending
  dropDate: { zh: "1957 年 8 月 31 日", en: "31 August 1957", ms: "31 Ogos 1957" } as Cap,
  title: { zh: "558 天，一个词，七声。", en: "558 days. One word. Seven times.", ms: "558 hari. Satu perkataan. Tujuh laungan." } as Cap,
  // the ending's emblem: the crescent and star of the Federation of Malaya's flag (1950–1963),
  // whose star had 11 points, one for each state (14 from 1963)
  star: { zh: "1957 年的星有 11 个角，一个角代表一个州。", en: "In 1957 the star had 11 points, one for each state.", ms: "Pada tahun 1957, bintangnya berbucu 11: satu bagi setiap negeri." } as Cap,
  final: { zh: "这一天，马来亚独立。", en: "That day, Malaya became independent.", ms: "Hari itu, Tanah Melayu merdeka." } as Cap,
  credits: ["Archive footage: Filem Negara Malaysia · FINAS", "Tunku Abdul Rahman proclaims independence · Stadium Merdeka · 31.08.1957"],
};

const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : typeof v === "number" ? [String(v)] : []);

export const ALL_TEXT_MK = [...strings(TEXT), "0123456789/×.,:;!?·—–…“”‘’()，。！？：、＝=+-"].join("");
