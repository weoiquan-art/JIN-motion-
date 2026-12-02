# Remotion 经验

从这个仓库的 IntroFree（`src/intro-free/`）、北海宣传片 Butterworth（`src/butterworth/`）、槟城大桥片 PenangBridge（`src/penang/`）、心理科普片 SelfBlame（`src/self-blame/`）和竖版邮编科普片 Postcode（`src/postcode/`）里总结出来的经验，分两份；后四条片子补的条目分别标了“（北海片）”“（槟城大桥片）”“（自责科普片）”“（邮编片）”：

- [动效.md](./动效.md)：镜头、转场、运动模糊、节拍同步、声画对齐、整体节奏——**一个镜头/一段画面怎么"动"起来**
- [动画.md](./动画.md)：曲线、弹簧、打字、挤压拉伸、像素字、图层拆分——**单个元素怎么动**

每条都写了：做法、为什么、踩过的坑。代码片段可以直接对照 `src/intro-free/`、`src/butterworth/` 里的实现。北海片的完整案例记录（JIN 原话、决策、事实来源、证据分级、缺口）在 [docs/cases/2026-10-22-butterworth-promo-60s/case.md](../cases/2026-10-22-butterworth-promo-60s/case.md)。

## 通用（两边都用得到）

**开工前**（北海片）
- JIN 的需求常常只有一句（北海片：“帮我做一个槟城北海的宣传片 所有元素你定”），JIN 也说过“说话可能抽象，请先问完整意思”。先用选择题问三项：做成什么（代码动画成片／AI 视频提示词包／两者结合）、画幅和时长、画面文字的语言。北海那次推荐的是 9:16 竖屏 30 秒，JIN 选了 16:9 横屏 60 秒，默认值不一定猜得对。
- 画面里写出来的数字、专名、史实都要查到来源并记进案例；查不到就不写数字，或者先问 JIN。北海片的“第二大桥 24 km”是凭记忆写的，就是反例。
- （槟城大桥片）JIN 的提示词可能没出现在对话里：那次开头那段很长的提示词没显示，只看到“先让我发完所有图”。在问“你要什么”之前，先用 `list_events` 翻一遍会话记录。
- （槟城大桥片）云端的网络策略会挡住维基百科、新闻网站（403）。事实改用搜索结果的摘要核对，在案例里写明“没有直接读原文”。
- （自责科普片）JIN 已经写明了形式、画幅时长、语言，又说“不用问我，直接做”，就不问。
- （自责科普片）心理、健康类题材：每条说法先查到论文或权威机构（NHS、大学研究中心）再写进文字常量；措辞用“有些人／研究发现／理论认为／可能”，不说“你一定是”，练习只说“试试”，不承诺效果；片尾加求助建议和“不能替代诊断”。出处直接写在字幕下面一行小字（作者, 年份），片尾列参考资料，案例里写清楚每条读的是摘要还是全文。
- （邮编片）JIN 先给“交接单”（素材盘点、带等级的事实表、不要说的话），要求先提两个方案、选定再动手。提案前抽查资料包的原句和网址：那次查出 F2 的来源不是身份证代码，F12 出自选前的政治活动，C 级的商业汇总可以用官方数据集代替。
- （邮编片）有官方数据集（data.gov.my 的 CSV 这类）时，画面上的数字（号段、首尾、例外）用脚本从表里算，表存进案例的 `data/`，记下载日期和 SHA-256；授权是 CC BY 的在片尾署名。
- （自责科普片）查论文：PubMed 的 E-utilities 接口（`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=<PMID>&rettype=abstract&retmode=text`）直接给摘要原文，比打开 PubMed 网页（要 cookie）可靠；`esearch.fcgi?term=…` 查 PMID。APA Dictionary 是前端渲染，WebFetch 和 curl 都读不到正文。PDF 要用 pypdf 之类转成文字再搜，WebFetch 读不了 PDF 的压缩流。

**字体**
- 云端渲染浏览器访问不了 fonts.gstatic.com，字体要放 `public/fonts/`，用 `@remotion/fonts` 的 `loadFont()`。它自带 `delayRender()`，字体没加载完不会出帧；文件缺失会直接报错，不会悄悄换成系统字体。
- Noto Sans SC 按 unicode-range 切成约 100 片，只下载文案用到的切片（`npm run fonts:free`）。改了文案要重新跑。
- 中文主、英文副：字体栈写成 `"Inter", "Noto Sans SC"`——拉丁字母走 Inter，汉字和全角标点落到 Noto。
- （北海片）标题用 Noto Serif SC，标签用 Noto Sans SC，英文用 Inter。两种中文字体都照 IntroV2 的做法去掉 ASCII 区段（`withoutAscii`），英文和数字一定走 Inter，“，”“——”这类全角标点仍由中文字体画。Intro、IntroV2、Butterworth 的切片用 `npm run fonts` 下载，IntroFree 用 `npm run fonts:free`。
- （北海片）坑：画面上的字没写进 `ALL_TEXT*`，对应的切片根本不会注册，这个字会悄悄落到系统字体或显示成方框，不会报错。改了文案（北海片中途改过渡轮标题）就要重跑下载。

**渲染与查看**
- 渲染：`npm run render:cloud -- <CompositionId> out/xxx.mp4 --codec=h264 --concurrency=4`
- 开发时别每次渲整片：用 `@remotion/bundler` 打包一次，再用 `@remotion/renderer` 的 `renderStill` 连出多帧，拼成一张对照图看。比 `remotion still` 一帧一帧快很多。
- 成片抽帧：`ffmpeg -i out.mp4 -vf "select=eq(n\,FRAME)" -vframes 1 kFRAME.png`（按帧号精确抽，不要用 `-ss` 秒数，会差一帧）。
- （北海片）用的是 `npx remotion still` 一帧一帧渲，每次都要重新打包，慢；下次照上面的 `renderStill` 做法。拼图用 Python（PIL），每格写上时间和帧号，回头对得上。
- （北海片）1920×1080、1,800 帧的扁平插画整片渲染约 3 分钟；运动模糊（6 次采样）只开在甩镜头那二十来帧。
- （槟城大桥片）`--scale=2/3` 出 720p 会报错：高度算出来是 720.000000036，不是整数。改成先用 `--scale=0.5` 渲一版自检（62 秒约 2 分钟），再渲 1080p，720p 用 ffmpeg lanczos 从 1080p 缩。
- （自责科普片）在 JIN 的 Windows 电脑上本地渲染：`npx remotion render src/index.ts <Composition> out/<名字>.mp4 --codec=h264`，第一次会自己下载 Chrome Headless Shell（约 113 MB）；1920×1080、2,784 帧约 1 分 50 秒（12 核）。批量静帧用 `scripts/stills.mjs`（不设 `REMOTION_BROWSER` 就用自带浏览器）。
- （邮编片）1080×1920、2,040 帧，地图大移动时 6–12 次运动模糊采样，本机整片约 10 分钟。用 ffmpeg 的 `select` 一次抽多帧时，输出按时间排序，拿来改名的帧号列表也要先排序（那次没排，拼图上的标签错位）。
- （槟城大桥片）给 Studio 调的片子：props 用 zod schema，`defaultProps` 直接写在 `<Composition>` 上（官方 skill 的要求，Studio 才能写回）。这样文字就不在单独的常量文件里了，所以字体脚本改成扫描 `src/Root.tsx` 和片子目录里的所有字；合成里再检查一遍 props 里的字，缺字就报错，提示先跑字体下载。

**文案**
- 所有会变的字放一个没有 import 的 `src/content.ts`，画面、配乐脚本、字体脚本都能直接读。
- 中文阅读速度按每秒 4–5 个字估；一句话在屏幕上停留的时间要够读完，"节奏太快"的感觉多半来自这里，而不是 BPM。
- （北海片）先定标题安全区，再摆道具。北海片的标题在左下，前后有 5 处道具压到标题（码头浮球、猫和桌凳、单车和盆栽、香炉、渡轮），都是看静帧才发现的。
- （北海片）100 px 的中文标题一行不超过 10 个字。“1894 年至今，渡轮往返两岸”一行约 1,250 px，改成“百年渡轮，往返两岸”，数字放进英文副标题。
- （邮编片）有配音时，字幕和画面的时间都从旁白算：配音给出逐字时间戳，时间表按“第几个字”找到某个词开口的帧。还没配音时按每秒 4.8 个字（量自 JIN 克隆音色的三条片尾）给占位，真旁白到了重跑一次就整片重排（`scripts/postcode/prep-vo.ts`）。
- （邮编片）字幕写阿拉伯数字、送去配音的文字写汉字（“49”对“四九”）时，两边每个短句的字数（每个汉字、每位数字各算一个）必须一样。那次字幕少写了“开头”两个字，后面三个画面点全早了约半秒。在时间表里加检查，字数对不上就报错。
