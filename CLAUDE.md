# JIN-motion

JIN（AI 视频创作者）的代码动画仓库：用 Remotion 写画面，用脚本合成配乐，直接渲染成 mp4，不经过视频生成模型。

## 开工前先读

- [docs/remotion/README.md](docs/remotion/README.md)：通用经验（开工前要问的、字体、渲染与查看、文案）
- [docs/remotion/动效.md](docs/remotion/动效.md)：镜头、转场、节拍、声画同步、自检
- [docs/remotion/动画.md](docs/remotion/动画.md)：单个元素怎么动、扁平插画场景、地图
- `docs/cases/`：每条片子的案例记录（见文末“案例”）
- 本机共用的经验目录 `../Remotion经验/目录.md`（和 GPT、Codex 共用，不在仓库里）：分镜看 `通用/分镜.md`（共用的分镜知识），Merdeka 的经验和 JIN 提过的要求看 `通用/历史人物短片.md`

## 片子

| Composition | 代码 | 成片 | 配乐 | 说明 |
| --- | --- | --- | --- | --- |
| `Intro` | `src/intro/` | `out/intro.mp4` | `scripts/gen-audio.ts` | 15 秒 |
| `IntroV2` | `src/intro-v2/` | `out/intro-v2.mp4` | `scripts/gen-audio-v2.ts` | 30 秒 |
| `IntroFree` | `src/intro-free/`、`src/content.ts` | `out/intro-free.mp4` | `scripts/gen-audio-free.ts` | 34 秒自我介绍，有自检脚本 |
| `Butterworth` | `src/butterworth/` | `out/butterworth.mp4` | `scripts/gen-audio-bw.ts` | 60 秒槟城北海宣传片 |
| `PenangBridge` | `src/penang/`（默认 props 在 `src/Root.tsx`） | `out/penang-bridge.mp4`（第四版起 JIN 要求提交） | 外部 BGM `public/penang/audio/bgm.mp3`（不提交），拍点 `public/data/penang-bgm.json` | 68 秒槟城大桥历史科普，照片入片，卡现成 BGM；第二版：钩子开头，首尾接成 loop；第三版：宽银幕电影感，照片满屏运镜，地图、片名落日、夜景换成代码画面；第四版：除结尾一张施工照片外全部是代码画面；说明见 docs/NOTES.md |
| `SelfBlame` | `src/self-blame/` | `out/self-blame.mp4`（提交） | `scripts/gen-audio-self-blame.ts`，另混 7 条 Freesound CC0 音效（`public/self-blame/sfx/`，来源见其中 SOURCES.md） | 92.8 秒心理科普“为什么被责怪时先怀疑自己”，中英双语，有自检脚本；在 JIN 的 Windows 电脑上本地做的 |
| `PostcodeEleven`、`PostcodeClassic` | `src/postcode/` | `out/postcode-eleven.mp4`、`out/postcode-classic-bgm.mp4`（**不提交**：有 JIN 的克隆音色） | `scripts/gen-audio-postcode.ts`：eleven 用 JIN 音频库 `common-audio-bank` 的 BGM trap_01（拷进 `public/postcode/bank/`，不提交），classic 用 PenangBridge 的 BGM（取自已提交的 `out/penang-bridge.mp4` 音轨）；音效和片尾语音来自音频库，旁白放 `public/postcode/vo/`（不提交） | 9:16 竖版（1080×1920）马来西亚邮编科普，中文旁白＋英文字幕，有自检脚本。第三版（2026-12-02 晚）按 BGM 拍点重排（Music-First）：两个版本共用画面，各有一套拍点时钟（`clock.ts`），旁白按块放进拍点插槽；eleven 91.9 秒，classic 84.9 秒。第二版（73.3 秒，旁白驱动）的 `out/postcode.mp4` 还在本机 |
| `Merdeka` | `src/merdeka/` | `out/merdeka.mp4`（**不提交**：有 FINAS 档案影像和一首商业歌曲） | `scripts/gen-audio-merdeka.ts`：JIN 给的歌和档案片放 `public/merdeka/`（不提交），音效来自音频库；第五版另用 SelfBlame 的两条 Freesound CC0 音效（开窗和鸟叫、写字）和代码合成的音效 | 9:16 竖版“七声 Merdeka”，无旁白，有自检脚本。第一版 51 秒（`out/merdeka-v1.mp4`）：画出来的手（照档案镜头的构图）对位剪辑进 1957 年真实影像，七声每声挪到拍上。第二版（2026-12-05 晚）60.8 秒：问句钩子（他的真声“Mer-de-KA!”落在 Drop 上）→ 558 天倒数 → 画出来的他踩着拍子走上台 → 对位剪辑进真实影像 → 七声原样不挪 → 蓄力 → 第七声的回应上最后的大 Drop，结尾是 1957 年国旗的金色新月和 11 角星（JIN 选的）；字幕英文为主，加华文、马来文。第三版（2026-12-05 夜）134.3 秒（第二版留作 `out/merdeka-v2.mp4`）：歌从头放、一刀不剪，前置 73.6 秒（钩子只有字 → 558 天的许诺线 → 长路倒数 → 0 天的空讲台 → 他走上台，双手搭上讲台），到歌的鼓点骤停才切真片；他的真声切进真片后才第一次出现；名牌改成圈住他的头。第四版（2026-12-10）118.9 秒（第三版留作 `out/merdeka-v3.mp4`）：前置改讲国父的经历和局限（画出来的他是剪影，从 1903 年一路走到 1956 年，上方年份、下面一块三语字幕，战争和和谈失败时停步低头；`scenes/Life.tsx`，身体在 `figure.tsx`，和舞台段共用），0 天和走上讲台同第三版；真片照第二版，切进来他就开口，歌在他宣读、被压闷的地方跳过 8 小节（`beat.ts` 的 `JUMP`）。第五版（2026-12-11）316.3 秒（第四版留作 `out/merdeka-v4.mp4`）：开头改成童年（吉打，小时候的他望着窗外，不剧透）；1903–1956 年一场一个事件，他本人在画面中心（`src/merdeka/life/`，人物是 `person.tsx` 的参数化剪影，只有他有金色轮廓光）；字幕语言是 Composition 的 `lang` 参数（`captions.tsx`；这次中文大字加英文小字，马来文以后做，缺字时渲染报错）；歌用它自己的小节拼长（`beat.ts` 的 `SONG_BARS`，20 个接缝，取代 `JUMP`）；0 天之后同第四版。第六版（2026-12-18）134.3 秒（第五版留作 `out/merdeka-v5.mp4`）：歌从第一帧完整放一遍、不剪不拼（`SONG_BARS` 是 0、1、2……）；字卡一张一个意思（限制、转折、一步），落在切点上、在下一个切点退场（`timeline.ts` 的 `CAPTIONS`）；画面里的接触点（书、首饰、笔、手）踩拍，配一声；他有了脸（`face.tsx`，只有他有脸和金色轮廓光；样张是 6 帧的 composition `MerdekaFace`，改脸先看它）；舞台段：双手搭上讲台的特写 → 侧脸加名牌 → 他的主观视角 → 画出来的大全景（和档案 47.2 秒逐笔对齐，线条一拍比一拍抖）→ 切真片（`scenes/Stage.tsx`）。JIN 看完第六版说可以发布，又要了开头的标题：开头那一镜上方加金色大字“这个孩子，后来带领马来亚独立”，第一帧就完整出现（`Life.tsx` 的 `Hook`）；没加标题的第六版留作 `out/merdeka-v6-no-title.mp4`。第七版（2026-12-20）141.9 秒（第六版留作 `out/merdeka-v6.mp4`）：JIN 换了歌（“SLOW MOTION”，`public/merdeka/slow-motion.mp3`，不提交），画面照第六版，只按新歌重排拍点。`beat.ts` 改成锚点时钟（分段量的，前奏比后面慢）；歌的大副歌冲出来是考场，第一个 Drop 是 0 天；带人声的副歌该进来的那一拍压成静音，切真片；歌自己停的那一小节只剩第七声；宣读改回完整，差的 0.25 秒剪在最后一句前的停顿里。第八版（2026-12-20）141.9 秒（第七版没有发布，留作 `out/merdeka-v7.mp4`）：歌、拍点、字卡照第七版。数到第七个儿子之后的重底鼓（第 20 拍）硬切，他身后出现 1957 年以前的黑白肖像（JIN 选的维基共享资源 `File:Tunku_abd_rahman.jpg`，放 `public/merdeka/portrait/`，不提交；`scripts/prep-portrait-merdeka.py` 补边、淡边、放大）。生平段以全景为主的场改成全景和近景、特写交叉，切点踩拍（新镜头在 `life/close.tsx`；场内的小切点列在 `timeline.ts` 的 `SUBCUTS`，自检 [7] 也查）。第九版（2026-12-20）141.9 秒（第八版留作 `out/merdeka-v8.mp4`）：肖像改成和“7”一起出：数到第七个儿子那一拍（第 16 拍），孩子亮起金光，光往外扩，肖像在光里显影成黑白照片，大厅压暗；“7”挪到孩子身边、国父下巴以下；第 20 拍不再切，那一下低音也拿掉了。JIN 说第九版“做得非常好”，发布的是这一版 |

前四条、SelfBlame 和 Postcode 的配乐都写到 `public/audio/`（Postcode 的不提交）；PenangBridge 用外部 BGM。除了 Postcode 是 1080×1920 竖版，都是 1920×1080；全部 30 帧／秒。`Test`、`MyComp` 是脚手架，不用管。

## 命令（在 claude.ai 云端容器里跑过）

- 装依赖：`npm i --loglevel=error`
- 检查：`npm run lint`（eslint + tsc），提交前必跑。
- 渲染整片：`npm run render:intro`、`render:intro-v2`、`render:intro-free`、`render:butterworth`。新片照着加一条 `npm run render:cloud -- <Composition> out/<名字>.mp4`。浏览器用 `/opt/pw-browsers` 里现成的 headless shell，不要跑 `playwright install`。
- 渲染单帧：`npx remotion still src/index.ts <Composition> <输出.png> --frame=<帧> --browser-executable=/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell`。要连看很多帧时，照 docs/remotion/README.md 用 `renderStill`，快得多。
- 生成配乐：`npm run audio`、`audio:v2`、`audio:free`、`audio:bw`。改了时间轴就重跑。
- 下载字体：`npm run fonts`（Intro、IntroV2、Butterworth）、`npm run fonts:free`（IntroFree）。画面上加了新字就重跑。
- IntroFree 自检：`npm run check:intro-free`（节拍对齐、削波、静音段、每段响度）。
- SelfBlame：`npm run fonts:self-blame`（改了 `src/self-blame/content.ts` 就跑）、`npm run audio:self-blame`（要 ffmpeg 在 PATH 上，用来解码音效）、`npm run render:self-blame`、`npm run check:self-blame`（节拍、削波、静音、分段响度、画面变化）。
- Postcode（两个版本 eleven / classic）：
  - `python scripts/postcode/make-vo.py --bank <common-audio-bank> [--only L03,L11] [--dry-run]`：用 JIN 的克隆音色生成旁白，写进 `public/postcode/vo/`。要音频库里的 `lib_voiceover.py`，key 从环境变量或仓库的 `.env`（`ELEVENLABS_API_KEY=…`，在 `.gitignore` 里，JIN 自己写）读。会扣 ElevenLabs 点数：先 `--dry-run` 看字数；只改了几句就用 `--only`（缓存键带前后文，改一句会让其他句的键全变）。本机音频库在 `C:/Users/weoiq/Desktop/remotion/common-audio-bank-preview/common-audio-bank`。
  - `python -I scripts/postcode/prep-bgm.py`：量两首 BGM 的拍点、小节、Drop、响度曲线，写 `src/postcode/bgm-data.ts`。要 numpy、scipy，还要 `public/postcode/bank/bgm/bgm_doc_trap_01.mp3` 和 `out/penang-bridge.mp4`。
  - `npm run prep:postcode`：读 `public/postcode/vo/` 的旁白、逐字时间戳、句中停顿和真实起音，生成 `src/postcode/vo-timing.ts`；换了旁白就跑。
  - `npm run fonts:postcode`：改了 `src/postcode/content.ts` 就跑。
  - `npm run audio:postcode [-- eleven|classic]`：要 ffmpeg 和 `public/postcode/bank/`。
  - `npm run render:postcode-eleven`、`npm run render:postcode-classic`：本机各约 12 分钟。
  - `npm run check:postcode -- eleven|classic [文件]`：响度、Drop、BGM 网格、核心拍点对齐表、旁白位置、人声频段电平、音效听不听得见、画面跳变。
  - 官方邮编表和地图数据换了版本时，重跑 `scripts/postcode/prep-postcodes.py` 和 `prep-geo.py`，用法见文件开头。
- Merdeka：`npm run fonts:merdeka`（改了 `src/merdeka/content.ts` 就跑）、`python -I scripts/prep-portrait-merdeka.py public/merdeka/portrait/tunku.jpg public/merdeka/portrait/tunku-2x.png`（第八版的肖像：补边、淡边、放大；要 numpy、Pillow）、`npm run audio:merdeka`（要 ffmpeg、`public/merdeka/slow-motion.mp3`、`archive.mp4` 和 `public/postcode/bank/`）、`npm run render:merdeka`（4,258 帧；第七版本机约 6 分钟，第八版多了模糊和照片，约 14 分钟，第九版约 9 分钟）、`npm run check:merdeka`（响度、歌的拍点、歌的三个大点、切进真片之前没有档案的声音、他在切点后开口、档案的位置和七声没被挪过、人声清楚、蓄力和静音、画面切点、生平段每个音效比底下的音乐高或低多少；溶接量不到，时间表里标成“字”）。
- PenangBridge：`npm run fonts:penang`（改了文字就跑）、`npm run analyze:penang`（librosa 分析 BGM，要先 `pip install librosa soundfile --break-system-packages`）、`npm run render:penang-check`（540p 自检）、`npm run render:penang`（1080p）、`npm run render:penang-720`（从 1080p 缩）、`python3 scripts/penang/check-sync.py <成片> --click <输出>`（卡点量化检查和 click 预览）、`node scripts/penang/stills.mjs <目录> <缩放> <帧…>`（批量静帧）。官方 skill：`npx remotion skills add`（不提交）。

## 在 JIN 的 Windows 电脑上本地跑（2026-11-05 SelfBlame 时测过）

- 上面的命令是云端容器写的，本地不能照搬：渲染用 `npx remotion render src/index.ts <Composition> out/<名字>.mp4 --codec=h264`，浏览器用 Remotion 自带的（第一次会自动下载 Chrome Headless Shell，约 113 MB），不要用 `/opt/pw-browsers` 的路径和 `render:cloud`。
- 批量静帧：`node scripts/stills.mjs <Composition> <目录> <缩放> <帧…>`，不设 `REMOTION_BROWSER` 时就用 Remotion 自带的浏览器。
- npm 脚本里的 `NODE_USE_ENV_PROXY=1 node …` 在 Windows 的 cmd 下不认；本地直连 Google 字体，新脚本不加这个前缀。
- 本机只有 `python`，没有 `python3`；sound 技能的 `sfx.py` 要先设 `PYTHONUTF8=1`。
- `src/merdeka` 的文件是 CRLF 换行。Git Bash 的 `sed -i` 会把整个文件改成 LF（2026-12-20 做 Merdeka 第八版时碰到过）；改这些文件用编辑工具，或者用保留换行的脚本。

## 硬规矩

- **字体只用 `public/fonts` 里的本地文件。** 渲染用的浏览器走代理，连不上 Google 字体。画面上的每个字都要写进文字常量（各片 `timeline.ts` 里的 `ALL_TEXT*`；IntroFree 是 `src/content.ts` 的 `ALL_TEXT_FREE`），再跑下载。漏写的字不会报错，会显示成系统字体或方框；写了却没重跑下载，本地缺文件，渲染会失败。
- **每条片子一个时间表**（`timeline.ts`，IntroFree 另有 `beat.ts`），管时间、文字和关键帧；配乐脚本直接 import 它，声音按帧号对齐画面。配乐脚本是用 Node 直接跑的，所以这些文件只能 import 同样不依赖 React／Remotion 的文件，路径要写 `.ts` 后缀（IntroFree 的 `timeline.ts` import `beat.ts`、`content.ts` 就是这样）。
- **动画是帧的纯函数**：不用 `useState`、`Math.random()`、`Date`；随机用 `hash`、`noise1`。运动模糊会传入小数帧，所有曲线都要对小数帧成立。
- `out/` 在 `.gitignore` 里，成片要用 `git add -f out/<名字>.mp4`，和 wav、新下载的字体一起提交。单个文件要小于 100 MB（北海片 38 MB）。
- **备用 BGM 不进仓库**：2026-11-09 JIN 给了一首备用卡点曲（抖音音频，132 BPM，1:31.47 进拍，还没有片子用），说明、拍点 JSON 和分析脚本在 [docs/bgm/抖音2026119-498792/](docs/bgm/抖音2026119-498792/说明.md)；音频 `bgm.wav` 版权不明，不进本仓库，放在私有仓库 [weoiquan-art/motion-music](https://github.com/weoiquan-art/motion-music)（有版权顾虑的音乐都放那里）和 JIN 电脑上的 `C:/Users/weoiq/Desktop/remotion/BGM备用/`，用时拷进 `.gitignore` 里的目录。
- **JIN 的克隆音色不进本仓库（公开）**（2026-12-02 Postcode 起）：旁白文件、片尾语音、含旁白的混音和成片都不提交。旁白放私有仓库 weoiquan-art/motion-music 的 `voice/<片名>/`；JIN 的音频库 `common-audio-bank` 也只拷进 `.gitignore` 里的目录。
- **档案影像和别人的歌（Merdeka）也不提交**：`public/merdeka/`、`public/audio/merdeka*.wav` 在 `.gitignore` 里，成片不提交。
- **用了别人的照片或音乐的片子（PenangBridge）不提交素材**：`public/penang/images/`、`public/penang/audio/` 在 `.gitignore` 里。成片原本也不提交；第四版 JIN 知道仓库公开、成片里有别人的 BGM 和照片后，说“推吧”，所以 `out/penang-bridge.mp4` 提交了。

## 做新片的流程

1. **先问清楚再开工。** JIN 的需求常常只有一句，而且 JIN 说过“说话可能抽象，请先问完整意思”。用选择题问三项：做成什么（代码动画成片／AI 视频提示词包／两者结合）、画幅和时长、画面文字的语言。
2. **画面里的事实都要有来源。** 数字、专名、史实，每一条都查到出处并记进案例；查不到就不写数字，或者先问 JIN。心理、健康类说法要查到论文或权威机构，措辞不诊断（做法见 SelfBlame 的案例）。
3. **先定节拍网格和时间表，再做画面。** 选每拍是整数帧的 BPM（docs/remotion/动效.md 第 1 节）；重点动作从节拍开始（第 2 节）。
4. **先定标题安全区，再摆道具。** 100 px 的中文标题一行不超过 10 个字；一句话停留的时间要够读完。
5. **自检。** 静帧拼图看 → 改 → 渲整片 → 按帧号抽帧（每 2.5 秒一帧，加上转场中间的帧）再看；能写自检脚本就照 IntroFree 写。
6. **声音 Claude 听不到，只能量。** ebur128 量响度、频谱图找嘶声，交付时要说明配乐没有人听过。
7. **交付。** lint → 渲染 → 抽帧检查 → 提交推送 → 把成片发给 JIN，说清楚哪些没核验。
8. **记案例、补经验。** 在 `docs/cases/<日期>-<名字>/case.md` 记一份（JIN 的原话和选择、画面事实、决策、事实来源、自检改了什么、证据分级、缺口）；新学到的做法按条补进 docs/remotion，标出处。JIN 给了反馈就追加，不改旧记录。

## 案例

- [2026-10-22 槟城北海 60 秒宣传片](docs/cases/2026-10-22-butterworth-promo-60s/case.md)：已交付，JIN 还没评价成片。
- [2026-10-22 槟城大桥历史科普](docs/cases/2026-10-22-penang-bridge-60s/case.md)：第一版云端无人值守完成；JIN 看完要了钩子开头和首尾 loop，做了第二版（68 秒）；JIN 说第二版“像 PPT”，做了第三版（宽银幕、满屏运镜、代码地图和代码画面）；JIN 觉得代码画面好，第四版只留结尾一张施工照片，其余全部代码画，第四版 JIN 还没评价；复盘在 [docs/NOTES.md](docs/NOTES.md)。
- [2026-11-05 心理科普“为什么被责怪时先怀疑自己”](docs/cases/2026-11-05-self-blame-explainer/case.md)：JIN 定了题目和讲法，其余由 Claude 决定、不问；在 JIN 的 Windows 电脑上本地完成，分支 `claude/self-blame-explainer`（2026-11-15 JIN 说“存 github”后推送，没有并入默认分支）；已交付，JIN 还没评价。
- [2026-12-02 马来西亚邮编竖版科普](docs/cases/2026-12-02-postcode-explainer/case.md)：JIN 给了交接单（原文在案例目录），Claude 提了两个方案，JIN 选了 B「分拣机卡件」；在 JIN 的 Windows 电脑上本地做，分支 `claude/postcode-explainer`。先交付占位旁白的预览版；JIN 在云端按 [旁白请求.md](docs/cases/2026-12-02-postcode-explainer/旁白请求.md) 生成了克隆音色的正片旁白，打包传来（存在私有仓库 motion-music 的 `voice/postcode/`），同日交付第二版。JIN 还没评价。JIN 看完第二版说“节奏跟着旁白走，丢掉了 PenangBridge 那种踩拍的卡点爽感”，要了第三版：按 BGM 拍点重排，出两版（音频库 trap_01、PenangBridge 的 BGM），同日交付；L03、L11 的读音修正等 JIN 写好 `.env` 再重做。JIN 还没评价第三版。
- [2026-12-05 七声 Merdeka](docs/cases/2026-12-05-merdeka-moment/case.md)：JIN 给了参考片《43.03》的 Gemini 描述、一首歌和 1957 年独立宣言的档案片，要“画出来的手镜头切到真实画面，喊口号，beat 到点”，其余由 Claude 定；在 JIN 的 Windows 电脑上本地做，分支 `claude/merdeka-moment`。JIN 说第一版画面很好，要了第二版：前三秒钩子、喊 Merdeka 之前的“距离”（选了 558 天）、画的人走到台前再切真实影像、七声完整（“尊重历史”）、爆发前要蓄力、三语字幕（英文为主），同日交付。做的时候 JIN 指出结尾的圆圈是照搬参考片的田径跑道，问什么图案更切题；Claude 给了选项，JIN 选了 1957 年国旗的新月和 11 角星。JIN 看完第二版说前置太赶（15 秒就切真片，字来不及读）、开头提前放了他的原声、画的手悬在半空、名牌指到了副官，要了第三版：顺着歌铺满前 73 秒、到鼓点骤停才切真片，他的真声留到真片里才出现，手照 JIN 圈的位置搭上讲台，名牌改成圈住他的头，同日交付。JIN 看完第三版说前奏的节拍没问题，但前置的重点不该是体育馆，应该是国父的经历和局限；真实画面照第二版，画出来的人走到台前就变成真实、接着准备喊口号。JIN 选了“个人和时代都讲”“他一路走过来”“照第二版：切进来他就开口”，说开工后做了第四版（2026-12-10）。JIN 看完第四版要了第五版：0 天之后不变；开头改成童年，不剧透；每个事件里他本人是画面中心，字卡只作辅助；字幕语言做成参数，这次中文大字加英文小字；影片长度不限。Claude 先交分镜表，JIN 确认（1949 年那张字卡照当年路透社的报道写“考过律师考试”，独立日期写成他在马六甲宣布，童年房间加蚊帐）后做了第五版（2026-12-11，316.3 秒）。JIN 看完第五版说画面和字的节奏不同、开头太长、整体偏慢、歌放一遍就够；后来补充前置要讲他的限制、机缘巧合和一步步走向国父，人物的脸最重要，还举了《43.03》“主观视角 → 画出来的全景 → 线条抖 → 真片”的例子。Claude 交了计划和脸的样张，JIN 点头（加了百姓捐首饰）后做了第六版（2026-12-18，134.3 秒）；中途 JIN 要关电脑，每做完一步就提交推送一次（`NEXT.md`），交付时并进案例。JIN 说第六版可以发布（动作细致、脸下了功夫、卡点准），又提了新开头：加一个吸睛的标题，意思是“这个孩子让马来西亚独立”；1957 年独立的是马来亚，Claude 给了准确的说法，JIN 选了推荐项（“这个孩子，后来带领马来亚独立”，放在开头那一镜上方，先改再发布），同日加好、重新渲染交付。JIN 后来给了一首新歌，说“上一个的背景音乐其实不是很合”，要按新歌重排节奏；Claude 交了计划，JIN 同意（第一个 Drop 给 0 天），说成片已经很好，只换节奏和背景音乐，做了第七版（2026-12-20，141.9 秒）。JIN 说第七版完全没问题，特别夸了进考场那一下（全黑压闷之后，大副歌冲出来、闪白、俯拍考场）；又提了两个想法：生平段换成影视级的分镜（有的换近景、特写，聚焦他专心做事，镜头切换配合鼓点），数到第七个儿子时背景出现国父的肖像。JIN 问 Claude 愿不愿意重做，Claude 愿意，第七版先不发布；第八版等 JIN 回答两个问题后先交分镜表。分镜的做法等第八版用上以后再存，标成“共用的分镜知识”（以后和 GPT 共用一个文件）。JIN 回答：肖像用真实的黑白照片，像证件照、侧一点（JIN 选了维基共享资源的 `File:Tunku_abd_rahman.jpg`）；景别只改以全景为主的场，全景和近景、特写交叉。分镜表 JIN 没改，做了第八版（2026-12-20，141.9 秒）：第 20 拍他身后出现肖像，生平段另加了 9 个近景、特写和过肩镜头，切点都在拍上；第七版点头那一镜其实是往上抬下巴，顺手改成往下点。JIN 看完第八版说肖像晚了（“而不是再等多一秒”）：要和“7”一起出、做出场动画、不用硬切，字不要挡住国父的脸，“其他都没有什么问题”；又要把 Merdeka 的经验，特别是 JIN 提的要求，写进本机的经验目录。做了第九版（2026-12-20，只改第七个儿子那一镜），经验写成 `Remotion经验/通用/分镜.md`（共用的分镜知识）和 `通用/历史人物短片.md`。JIN 重看第九版后说“做得非常好”，发布了这一版（2026-12-20）。
- IntroFree 的经验写在 docs/remotion，没有单独的案例记录；Intro、IntroV2 没有记录。
