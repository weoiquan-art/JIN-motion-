// Postcode 片中旁白、字幕和画面上的所有文字（中英双语）都在这里。
//
// 旁白（L01–L11）由 JIN 的克隆音色生成：tts 字段是送去生成的文字，
// `[邮编:39000]` 表示逐位读（三九零零零）。片尾用音频库里现成的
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
  { id: "L03", zh: "同一个彭亨，关丹是 25 开头，云顶却是 69。", tts: "同一个彭亨，关丹是二五开头，云顶却是六九。", en: "Same state: Kuantan starts with 25, Genting Highlands with 69." },
  // 这套号码怎么来的
  { id: "L04", zh: "1976 年，全马还只有吉隆坡有邮编。", tts: "一九七六年，全马还只有吉隆坡有邮编。", en: "In 1976, only Kuala Lumpur had postcodes." },
  { id: "L05", zh: "新上任的邮政总监找上法国邮政，对方派来一位官员，帮全国编号。", tts: "新上任的邮政总监找上法国邮政，对方派来一位官员，帮全国编号。", en: "The new postal chief turned to France, which sent an officer to help number the whole country." },
  { id: "L06", zh: "用数字，机器认得快，分拣更顺。", tts: "用数字，机器认得快，分拣更顺。", en: "Machines read numbers easily, so sorting runs smoother." },
  // 规则
  { id: "L07", zh: "五位数里，前两位是“派送区”，后三位是负责派信的主邮局。", tts: "五位数里，前两位是派送区，后三位是负责派信的主邮局。", en: "Of the five digits, the first two mark the delivery area; the last three, the main delivery office." },
  // 邮路（BGM 进拍）
  { id: "L08", zh: "号码从最北的玻璃市 01 起跳，在半岛上来回绕，排到柔佛的 86，再跨海到东马，停在砂拉越的 98。", tts: "号码从最北的玻璃市零一起跳，在半岛上来回绕，排到柔佛的八六，再跨海到东马，停在砂拉越的九八。", en: "Numbering starts at 01 in Perlis up north, weaves around the peninsula to 86 in Johor, then crosses the sea and ends at 98 in Sarawak." },
  // 例外
  { id: "L09", zh: "可派送区不等于州界：彭亨的福隆港是 49，吉打有个小镇用 34950，混在霹雳 34 开头的号码里。", tts: "可派送区不等于州界：彭亨的福隆港是四九开头，吉打有个小镇用[邮编:34950]，混在霹雳三四开头的号码里。", en: "But delivery areas aren't state lines: Fraser's Hill in Pahang is 49, and a Kedah town uses 34950, right among Perak's 34s." },
  { id: "L10", zh: "所以只看前两位猜州，不一定准。", tts: "所以只看前两位猜州，不一定准。", en: "So the first two digits don't always tell you the state." },
  // 评论区引子
  { id: "L11", zh: "你家邮编前两位是多少？评论区报出来，看看会不会让分拣机卡件。", tts: "你家邮编前两位是多少？评论区报出来，看看会不会让分拣机卡件。", en: "What are your first two digits? Tell us in the comments. Would your letter jam the machine?" },
];

// 片尾：音频库里现成的克隆音色片尾（outros/outro_behind_code_style_010）。
export const OUTRO = {
  id: "outro_behind_code_style_010",
  zh: "想看这条动画背后的代码是怎么跑出来的？关注我，幕后篇直接开源思路。",
  en: "Want to see the code behind this animation? Follow me for the behind-the-scenes episode.",
};
