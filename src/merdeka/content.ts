// Every word on screen in Merdeka. No imports: the font script reads it. Sources for each fact
// are in docs/cases/2026-12-05-merdeka-moment/case.md. After editing: npm run fonts:merdeka
//
// Fifth version (2026-12-11), JIN: no three languages crowded on one picture. The subtitle
// language is a parameter (the composition's `lang` prop): its line large, English small under
// it, two lines a card at most (a line that does not fit becomes two cards). This time Chinese;
// Malay later ("马来文版本以后再做，但参数要留好"): a card with no `ms` stops a Malay render
// with a list of what is missing (captions.tsx), so nothing renders half-translated.
// The cards of his life were checked against their sources with JIN (case notes, fifth version).

/** The subtitle language: its line large, English small under it. */
export type Lang = "zh" | "ms";
/** One card: the main language's line (large) and the English line (small). */
export type Cap = { zh: string; en: string; ms?: string };

export const TEXT = {
  // the opening and his life (Life.tsx), in the order they appear; timeline.ts CAPTIONS times them
  caps: {
    child: { zh: "没人想到，这个孩子会改变一个国家。", en: "No one imagined this child would change a nation." },
    son: { zh: "东姑阿都拉曼，吉打苏丹的第七个儿子", en: "Tunku Abdul Rahman, seventh son of the Sultan of Kedah" },
    sail: { zh: "1920 年，17 岁，他坐船去英国读书", en: "1920: at 17, he sails for England to study" },
    tutor: { zh: "功课吃力，他到剑桥跟私人老师补习", en: "Struggling, he is sent to a private tutor in Cambridge" },
    degree: { zh: "1925 年，剑桥法律和历史毕业", en: "1925: a Cambridge degree in law and history" },
    service: { zh: "1931 年，他进吉打州公务员", en: "1931: he joins the Kedah civil service" },
    swamp: { zh: "当上县长，他排干滋生疟蚊的沼泽", en: "A district officer, he drains the malaria swamps" },
    bar: { zh: "1938 年，他再去伦敦考律师", en: "1938: back to London, to qualify for the Bar" },
    partOne: { zh: "1939 年考过第一部分，就被战争召回", en: "1939: he passes Part One, and war calls him home" },
    invasion: { zh: "1941 年 12 月 8 日夜，日军入侵", en: "Night of 8 December 1941: Japan invades" },
    regent: { zh: "摄政王要把卧病的老父王撤去槟城", en: "The Regent decides to send their sick father to Penang" },
    father: { zh: "他不同意，半路把父亲带走", en: "He disagrees, and takes his father away mid-journey" },
    occupation: { zh: "日据：1941 年 12 月到 1945 年 9 月", en: "Japanese occupation: December 1941 to September 1945" },
    stays: { zh: "他不情愿地留任县长", en: "Reluctantly, he stays on as district officer" },
    escapees: { zh: "他冒险收留、喂饱逃出泰缅铁路的人", en: "At great risk, he shelters and feeds railway escapees" },
    again: { zh: "1946 年底，43 岁，他又去伦敦读法律", en: "End of 1946: at 43, back to London to study law" },
    lawyer: { zh: "1949 年 1 月，45 岁，他终于考过律师考试", en: "In January 1949, aged 45, he finally passed his Bar finals" },
    razak: { zh: "1951 年，阿都拉萨上门请他领导巫统", en: "1951: Abdul Razak comes to ask him to lead UMNO" },
    agrees: { zh: "他推辞再三，最后才勉强答应", en: "After much persuasion, he reluctantly agrees" },
    alliance: { zh: "巫统、马华、印度国大党结成联盟", en: "UMNO, the MCA and the MIC unite as the Alliance" },
    radio: { zh: "1955 年大选夜，他一个人守着收音机", en: "Election night, 1955: alone, he listens to the radio" },
    seats: { zh: "52 席赢 51 席，他当上首席部长", en: "51 of 52 seats. He becomes chief minister" },
    baling: { zh: "1955 年 12 月，他在华玲和陈平谈判", en: "December 1955, Baling: talks with Chin Peng" },
    giveWay: { zh: "“要这个国家和平，总得有一方让步”", en: "“If you want to have peace … one side must give way.”" },
    fail: { zh: "谈判破裂，丛林战还在打", en: "The talks fail. The jungle war goes on." },
    delegation: { zh: "1956 年 1 月，他率团去伦敦谈独立", en: "January 1956: he leads the delegation to London" },
    signs: { zh: "2 月 8 日他 53 岁生日，签下独立协议", en: "8 February, his 53rd birthday: he signs the agreement" },
    melaka: { zh: "1956 年 2 月 20 日，他在马六甲", en: "On 20 February 1956, in Melaka," },
    announces: { zh: "宣布 1957 年 8 月 31 日独立", en: "he announces: independence on 31 August 1957" },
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
