// Every word on screen in Merdeka (中文为主、英文／马来文为辅). No imports: the font
// script reads it. Sources for each fact are in docs/cases/2026-12-05-merdeka-moment/case.md.
// After editing: npm run fonts:merdeka

export const TEXT = {
  date: { zh: "1957 年 8 月 31 日", en: "31 AUGUST 1957" },
  venue: { zh: "吉隆坡 · 默迪卡体育场", en: "Stadium Merdeka, Kuala Lumpur" },
  crowd: { zh: "两万多人", en: "More than 20,000 people" },
  waiting: { zh: "在等一个词", en: "waiting for one word" },
  name: { zh: "国父 东姑阿都拉曼", en: "Tunku Abdul Rahman" },
  // his voice, the proclamation's closing line
  subtitle: { zh: "……吉隆坡，1957 年 8 月 31 日。", ms: "… Kuala Lumpur, 31 haribulan Ogos 1957" },
  hudDate: "1957.08.31",
  hudPlace: "STADIUM MERDEKA · KUALA LUMPUR",
  hudArchive: "ARCHIVE · FILEM NEGARA MALAYSIA",
  word: "MERDEKA",
  meaning: { zh: "Merdeka ＝ 独立", en: "Merdeka = independence" },
  count: "/ 7",
  final: { zh: "这一天，马来亚独立", en: "That day, Malaya became independent" },
  title: { zh: "七声", en: "SEVEN TIMES" },
  credits: ["历史影像 Archive footage: Filem Negara Malaysia · FINAS", "国父东姑阿都拉曼宣读《独立宣言》· 1957.08.31"],
};

export const ALL_TEXT_MK = [
  ...Object.values(TEXT).flatMap((v) => (typeof v === "string" ? [v] : Array.isArray(v) ? v : Object.values(v))),
  "0123456789/×.,:;!?·—–…“”‘’()，。！？：、＝",
].join("");
