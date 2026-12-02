// Postcode 片中旁白、字幕和画面上的所有文字（中英双语）都在这里。
//
// 旁白（L01–L11）由 JIN 的克隆音色生成：tts 字段是送去生成的文字，
// `[邮编:39000]` 表示逐位读（三九零零零）；读音不对的词在 tts 里换成同音字，字幕不变
// （L03 的“冠丹”、L11 的“咔件”）。片尾用音频库里现成的
// outro_behind_code_style_010。每句话的出处见
// docs/cases/2026-12-02-postcode-explainer/case.md。
// 改完文字之后：
//   1. npm run fonts:postcode   下载新汉字需要的字体切片
//   2. 重新生成对应旁白（tts 改了的话），放进 public/postcode/vo/
//   3. npm run audio:postcode && npm run render:postcode && npm run check:postcode
// 这个文件不能有 import：配乐脚本和字体脚本也直接读取它。

export type VoLine = { id: string; zh: string; tts: string; en: string };

export const VO: VoLine[] = [
  // 钩子：一个邮编，三个州的猜测
  { id: "L01", zh: "邮编 39000，你猜是哪一州？", tts: "邮编[邮编:39000]，你猜是哪一州？", en: "Postcode 39000. Which state is it?" },
  { id: "L02", zh: "看号码像霹雳，其实是彭亨的金马仑。", tts: "看号码像霹雳，其实是彭亨的金马仑。", en: "It looks like Perak, but it's Cameron Highlands in Pahang." },
  // tts "冠丹": the voice read 关丹 as "管丹" (third tone); the caption keeps 关丹 (JIN, 2026-12-02)
  { id: "L03", zh: "同一个彭亨，关丹是 25 开头，云顶却是 69。", tts: "同一个彭亨，冠丹是二五开头，云顶却是六九。", en: "Same state: Kuantan starts with 25, Genting Highlands with 69." },
  // 这套号码怎么来的
  { id: "L04", zh: "1976 年，全马还只有吉隆坡有邮编。", tts: "一九七六年，全马还只有吉隆坡有邮编。", en: "In 1976, only Kuala Lumpur had postcodes." },
  { id: "L05", zh: "新上任的邮政总监找上法国邮政，对方派来一位官员，帮全国编号。", tts: "新上任的邮政总监找上法国邮政，对方派来一位官员，帮全国编号。", en: "The new postal chief turned to France, which sent an officer to help number the whole country." },
  { id: "L06", zh: "用数字，机器认得快，分拣更顺。", tts: "用数字，机器认得快，分拣更顺。", en: "Machines read numbers easily, so sorting runs smoother." },
  // 规则
  { id: "L07", zh: "五位数里，前两位是“派送区”，后三位是负责派信的主邮局。", tts: "五位数里，前两位是派送区，后三位是负责派信的主邮局。", en: "Of the five digits, the first two mark the delivery area; the last three, the main delivery office." },
  // 邮路（BGM 进拍）
  { id: "L08", zh: "号码从最北的玻璃市 01 起跳，在半岛上来回绕，排到柔佛的 86，再跨海到东马，停在砂拉越的 98。", tts: "号码从最北的玻璃市零一起跳，在半岛上来回绕，排到柔佛的八六，再跨海到东马，停在砂拉越的九八。", en: "Numbering starts at 01 in Perlis up north, weaves around the peninsula to 86 in Johor, then crosses the sea and ends at 98 in Sarawak." },
  // 例外
  { id: "L09", zh: "可派送区不等于州界：彭亨的福隆港是 49 开头，吉打有个小镇用 34950，混在霹雳 34 开头的号码里。", tts: "可派送区不等于州界：彭亨的福隆港是四九开头，吉打有个小镇用[邮编:34950]，混在霹雳三四开头的号码里。", en: "But delivery areas aren't state lines: Fraser's Hill in Pahang starts with 49, and a Kedah town uses 34950, right among Perak's 34s." },
  { id: "L10", zh: "所以只看前两位猜州，不一定准。", tts: "所以只看前两位猜州，不一定准。", en: "So the first two digits don't always tell you the state." },
  // 评论区引子
  // tts "咔件": the voice read 卡件 as "恰件"; the caption keeps 卡件 (JIN, 2026-12-02)
  { id: "L11", zh: "你家邮编前两位是多少？评论区报出来，看看会不会让分拣机卡件。", tts: "你家邮编前两位是多少？评论区报出来，看看会不会让分拣机咔件。", en: "What are your first two digits? Tell us in the comments. Would your letter jam the machine?" },
];

// 画面上的标签（不读出来）。
export const LABELS = {
  series: { zh: "大马冷知识", en: "Malaysia, decoded" },
  machine: { zh: "邮件分拣机", en: "MAIL SORTER" },
  reading: { zh: "读取前两位", en: "READING FIRST TWO DIGITS" },
  quiz: [
    { zh: "霹雳", en: "Perak" },
    { zh: "彭亨", en: "Pahang" },
    { zh: "雪兰莪", en: "Selangor" },
  ],
  jam: { zh: "卡件", en: "JAM" },
  perakBin: { zh: "霹雳 30–36", en: "Perak 30–36" },
  stamp: { zh: "彭亨 · 金马仑", en: "PAHANG · CAMERON HIGHLANDS" },
  kuantan: { zh: "关丹", en: "Kuantan" },
  cameron: { zh: "金马仑", en: "Cameron Highlands" },
  genting: { zh: "云顶", en: "Genting Highlands" },
  fraser: { zh: "福隆港", en: "Fraser's Hill" },
  samePahang: { zh: "同在彭亨州", en: "All in Pahang" },
  onlyKL: { zh: "只有吉隆坡有邮编", en: "Only Kuala Lumpur had postcodes" },
  dg: { zh: "邮政总监 1976–86", en: "Postal director-general, 1976–86" },
  dgName: "M. Rajasingam",
  france: { zh: "法国邮政派员协助", en: "A French postal officer helped" },
  wholeCountry: { zh: "全国编号", en: "Numbering the whole country" },
  handwriting: "Tanah Rata",
  slow: { zh: "认地名：慢", en: "Place names: slow" },
  fast: { zh: "认数字：快", en: "Digits: fast" },
  upuCode: "43000",
  upuTown: "KAJANG",
  area: { zh: "派送区", en: "delivery area" },
  office: { zh: "主派送邮局", en: "main delivery office" },
  upuSource: "UPU · Malaysia addressing guide",
  north: { zh: "↑ 最北", en: "Northernmost" },
  sea: { zh: "跨海到东马", en: "Across the sea" },
  outside: { zh: "不在 25–28", en: "Not 25–28" },
  kedahTown: { zh: "吉打 · Bandar Baru", en: "Kedah · Bandar Baru" },
  perakRun: { zh: "霹雳 34 开头", en: "Perak's 34s" },
  neq: { zh: "前两位 ≠ 州界", en: "First two digits ≠ state line" },
  yours: { zh: "你家邮编前两位？", en: "Your first two digits?" },
  comments: { zh: "评论区报出来", en: "Tell us in the comments" },
  code: [
    "const area = postcode.slice(0, 2);",
    "const office = postcode.slice(2);",
    "// 派送区 ≠ 州界",
    "sorter.route(letter, area, office);",
  ],
  credits: [
    "邮编数据 Postcode data: data.gov.my (MCMC), CC BY 4.0",
    "编码说明 Coding method: UPU · 地图 Map: Natural Earth",
  ],
};

// 州名（中英），id 是 src/postcode/geo.ts 里的 ISO 代码。
export const STATE_NAMES: Record<string, { zh: string; en: string }> = {
  "MY-09": { zh: "玻璃市", en: "Perlis" },
  "MY-02": { zh: "吉打", en: "Kedah" },
  "MY-07": { zh: "槟城", en: "Penang" },
  "MY-03": { zh: "吉兰丹", en: "Kelantan" },
  "MY-11": { zh: "登嘉楼", en: "Terengganu" },
  "MY-06": { zh: "彭亨", en: "Pahang" },
  "MY-08": { zh: "霹雳", en: "Perak" },
  "MY-10": { zh: "雪兰莪", en: "Selangor" },
  "MY-14": { zh: "吉隆坡", en: "Kuala Lumpur" },
  "MY-16": { zh: "布城", en: "Putrajaya" },
  "MY-05": { zh: "森美兰", en: "Negeri Sembilan" },
  "MY-04": { zh: "马六甲", en: "Melaka" },
  "MY-01": { zh: "柔佛", en: "Johor" },
  "MY-15": { zh: "纳闽", en: "Labuan" },
  "MY-12": { zh: "沙巴", en: "Sabah" },
  "MY-13": { zh: "砂拉越", en: "Sarawak" },
};

// Map pins (approximate town positions, for placing dots only).
export const PLACES = {
  kangar: { lon: 100.199, lat: 6.441 },
  kualaLumpur: { lon: 101.695, lat: 3.148 },
  kuantan: { lon: 103.326, lat: 3.808 },
  cameron: { lon: 101.380, lat: 4.472 },
  fraser: { lon: 101.739, lat: 3.712 },
  genting: { lon: 101.793, lat: 3.424 },
  bandarBaru: { lon: 100.490, lat: 5.135 },
  taiping: { lon: 100.741, lat: 4.851 },
  johorBahru: { lon: 103.741, lat: 1.493 },
  labuan: { lon: 115.231, lat: 5.283 },
  kuching: { lon: 110.359, lat: 1.553 },
  miri: { lon: 113.991, lat: 4.400 },
};

// 片尾：音频库里现成的克隆音色片尾（outros/outro_behind_code_style_010）。
export const OUTRO = {
  id: "outro_behind_code_style_010",
  zh: "想看这条动画背后的代码是怎么跑出来的？关注我，幕后篇直接开源思路。",
  en: "Want to see the code behind this animation? Follow me for the behind-the-scenes episode.",
};
