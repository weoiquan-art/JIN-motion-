import { Composition } from "remotion";
import { Butterworth } from "./butterworth/Butterworth";
import * as BW from "./butterworth/timeline.ts";
import { MyComposition } from "./Composition";
import { calculatePenangMetadata, PenangBridge } from "./penang/PenangBridge";
import { penangSchema } from "./penang/schema";
import { Intro } from "./intro/Intro";
import { DURATION, FPS, HEIGHT, WIDTH } from "./intro/timeline";
import { IntroV2 } from "./intro-v2/IntroV2";
import * as Free from "./intro-free/beat.ts";
import { IntroFree } from "./intro-free/IntroFree";
import * as V2 from "./intro-v2/timeline.ts";
import * as PC from "./postcode/beat.ts";
import * as MK from "./merdeka/beat.ts";
import { Merdeka } from "./merdeka/Merdeka";
import { FaceSample } from "./merdeka/FaceSample";
import { DURATION as MK_DURATION } from "./merdeka/timeline.ts";
import { PostcodeFilm } from "./postcode/Postcode";
import { TIMELINES as PC_TL } from "./postcode/timeline.ts";
import * as SB from "./self-blame/beat.ts";
import { SelfBlame } from "./self-blame/SelfBlame";
import { TestComposition } from "./TestComposition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition
        id="Test"
        component={TestComposition}
        durationInFrames={30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Intro"
        component={Intro}
        durationInFrames={DURATION}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="IntroV2"
        component={IntroV2}
        durationInFrames={V2.DURATION}
        fps={V2.FPS}
        width={V2.WIDTH}
        height={V2.HEIGHT}
      />
      <Composition
        id="IntroFree"
        component={IntroFree}
        durationInFrames={Free.DURATION}
        fps={Free.FPS}
        width={Free.WIDTH}
        height={Free.HEIGHT}
      />
      <Composition
        id="Merdeka"
        component={Merdeka}
        defaultProps={{ lang: "zh" as const }}
        durationInFrames={MK_DURATION}
        fps={MK.FPS}
        width={MK.WIDTH}
        height={MK.HEIGHT}
      />
      <Composition id="MerdekaFace" component={FaceSample} durationInFrames={6} fps={30} width={1080} height={1920} />
      <Composition
        id="PostcodeEleven"
        component={PostcodeFilm}
        defaultProps={{ version: "eleven" as const }}
        durationInFrames={PC_TL.eleven.DURATION}
        fps={PC.FPS}
        width={PC.WIDTH}
        height={PC.HEIGHT}
      />
      <Composition
        id="PostcodeClassic"
        component={PostcodeFilm}
        defaultProps={{ version: "classic" as const }}
        durationInFrames={PC_TL.classic.DURATION}
        fps={PC.FPS}
        width={PC.WIDTH}
        height={PC.HEIGHT}
      />
      <Composition
        id="SelfBlame"
        component={SelfBlame}
        durationInFrames={SB.DURATION}
        fps={SB.FPS}
        width={SB.WIDTH}
        height={SB.HEIGHT}
      />
      <Composition
        id="Butterworth"
        component={Butterworth}
        durationInFrames={BW.DURATION}
        fps={BW.FPS}
        width={BW.WIDTH}
        height={BW.HEIGHT}
      />
      <Composition
        id="PenangBridge"
        component={PenangBridge}
        schema={penangSchema}
        calculateMetadata={calculatePenangMetadata}
        durationInFrames={2043}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          music: {
            src: "penang/audio/bgm.mp3",
            startBar: 0,
            bars: 32,
            preRoll: 0.41,
            tail: 0,
            loop: true,
            fadeIn: 0,
            fadeOut: 0.3,
            volume: 0.7,
          },
          layers: {
            photos: true,
            fx: true,
            text: true,
          },
          look: {
            warm: "#ffb36b",
            accent: "#ffcf7d",
            flare: 1,
            pulse: 1,
            leak: 1,
            grain: 0.08,
            vignette: 0.5,
            autoHits: true,
            dust: 0.6,
            grade: 0.5,
            letterbox: 132,
          },
          shots: [
            {
              name: "H 钩子：从高空俯冲到大桥（代码地图）",
              kind: "map",
              mapMode: "hook",
              src: "",
              tone: "none",
              at: -1,
              beats: 33,
              enter: "cut",
              from: { x: 830, y: 560, scale: 0.8, rotate: 0, tilt: 0 },
              to: { x: 1075, y: 560, scale: 2.6, rotate: 0, tilt: 78 },
              ease: "accel",
              dim: 0,
              light: { x: 50, y: 30, amount: 0.6 },
            },
            {
              name: "T 片名：落日双塔（代码）",
              kind: "sunset",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 32,
              beats: 8,
              enter: "dive",
              from: { x: 0, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: -40, y: 12, scale: 1.08, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 68.75, y: 47.6, amount: 1.4 },
            },
            {
              name: "S01 渡轮来回（代码地图）",
              kind: "map",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 40,
              beats: 8,
              enter: "cut",
              from: { x: 1080, y: 480, scale: 2.3, rotate: -16, tilt: 60 },
              to: { x: 1060, y: 400, scale: 3.1, rotate: 8, tilt: 50 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 22, amount: 0.5 },
            },
            {
              name: "S02 老渡轮驶过乔治市（代码）",
              kind: "ferry",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 48,
              beats: 4,
              enter: "leak",
              from: { x: 0, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: -70, y: 0, scale: 1.05, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 70, y: 20, amount: 0.6 },
            },
            {
              name: "S03 码头排队（代码）",
              kind: "jetty",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 52,
              beats: 4,
              enter: "whip",
              from: { x: 0, y: 60, scale: 1.1, rotate: 0, tilt: 0 },
              to: { x: 0, y: -380, scale: 0.96, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 30, y: 20, amount: 0.5 },
            },
            {
              name: "S04 自由港到工业区（代码地图）",
              kind: "map",
              mapMode: "why",
              src: "",
              tone: "none",
              at: 56,
              beats: 8,
              enter: "cut",
              from: { x: 830, y: 560, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: 850, y: 715, scale: 4.2, rotate: -12, tilt: 46 },
              ease: "swoop",
              dim: 0,
              light: { x: 50, y: 40, amount: 0.5 },
            },
            {
              name: "S05 建塔（代码）",
              kind: "build",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 64,
              beats: 8,
              enter: "flash",
              from: { x: 0, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: 0, y: 0, scale: 1.07, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 78, y: 76, amount: 0.9 },
            },
            {
              name: "S06 大桥画过海峡（代码地图）",
              kind: "map",
              mapMode: "bridge",
              src: "",
              tone: "none",
              at: 72,
              beats: 8,
              enter: "zoom",
              from: { x: 905, y: 600, scale: 3.4, rotate: -8, tilt: 62 },
              to: { x: 1235, y: 586, scale: 3.4, rotate: 6, tilt: 62 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 45, amount: 0.7 },
            },
            {
              name: "S07 1985 合龙（代码）",
              kind: "closure",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 80,
              beats: 8,
              enter: "dark",
              from: { x: 0, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: 0, y: 0, scale: 1.07, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 68.5, amount: 1.2 },
            },
            {
              name: "S08 通车前市民走桥（代码）",
              kind: "walk",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 88,
              beats: 8,
              enter: "flash",
              from: { x: 0, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: 0, y: -20, scale: 1.06, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 30, amount: 0.6 },
            },
            {
              name: "S09 黄昏开车（代码，双向 4 车道）",
              kind: "dusk",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 96,
              beats: 4,
              enter: "leak",
              from: { x: 0, y: 0, scale: 1.0, rotate: -0.4, tilt: 0 },
              to: { x: 0, y: 0, scale: 1.04, rotate: 0.4, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 52, y: 40, amount: 1.2 },
            },
            {
              name: "S10 夜里开车（代码，双向 6 车道）",
              kind: "night",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 100,
              beats: 4,
              enter: "whip",
              from: { x: 0, y: 0, scale: 1.0, rotate: -0.6, tilt: 0 },
              to: { x: 0, y: 0, scale: 1.04, rotate: 0.4, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 44, amount: 1.0 },
            },
            {
              name: "S11 工厂与港口（代码地图）",
              kind: "map",
              mapMode: "industry",
              src: "",
              tone: "none",
              at: 104,
              beats: 4,
              enter: "cut",
              from: { x: 960, y: 650, scale: 1.6, rotate: -18, tilt: 56 },
              to: { x: 990, y: 610, scale: 1.9, rotate: -8, tilt: 52 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 45, amount: 0.7 },
            },
            {
              name: "S12 桥上马拉松（代码）",
              kind: "marathon",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 108,
              beats: 4,
              enter: "zoom",
              from: { x: 0, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: 0, y: -16, scale: 1.05, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 50, y: 34, amount: 0.9 },
            },
            {
              name: "S13 双体客船开过（代码）",
              kind: "catamaran",
              mapMode: "ferries",
              src: "",
              tone: "none",
              at: 112,
              beats: 4,
              enter: "leak",
              from: { x: 30, y: 0, scale: 1.0, rotate: 0, tilt: 0 },
              to: { x: -50, y: 8, scale: 1.05, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 68.75, y: 54, amount: 1.2 },
            },
            {
              name: "S14 真实一刻：施工中的大桥（a5 照片）",
              kind: "photo",
              mapMode: "ferries",
              src: "penang/images/a5.png",
              tone: "aged",
              at: 116,
              beats: 6,
              enter: "dark",
              from: { x: 50, y: 40, scale: 1.08, rotate: 0, tilt: 0 },
              to: { x: 56, y: 30, scale: 1.22, rotate: 0, tilt: 0 },
              ease: "drift",
              dim: 0,
              light: { x: 60, y: 25, amount: 0.6 },
            },
            {
              name: "L 回到开头（loop）",
              kind: "map",
              mapMode: "hook",
              src: "",
              tone: "none",
              at: 122,
              beats: 6,
              enter: "fade",
              from: { x: 1075, y: 560, scale: 2.6, rotate: 0, tilt: 78 },
              to: { x: 830, y: 560, scale: 0.8, rotate: 0, tilt: 0 },
              ease: "inOut",
              dim: 0,
              light: { x: 50, y: 30, amount: 0.6 },
            },
          ],
          captions: [
            {
              at: 1,
              beats: 26,
              style: "title",
              title: "你可曾好奇，",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 64,
              slam: false,
              dy: -150,
              scrim: true,
              typeBeats: 0,
              exit: 7,
            },
            {
              at: 6,
              beats: 21,
              style: "title",
              title: "这座全长 13.5 公里的跨海大桥，",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 88,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 7,
            },
            {
              at: 14,
              beats: 13,
              style: "title",
              title: "当初是怎么来的吗？",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 88,
              slam: false,
              dy: 150,
              scrim: false,
              typeBeats: 0,
              exit: 7,
            },
            {
              at: 28,
              beats: 4,
              style: "title",
              title: "今天要科普的就是",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 84,
              slam: false,
              dy: -210,
              scrim: true,
              typeBeats: 4,
              exit: 0,
            },
            {
              at: 32,
              beats: 8,
              style: "title",
              title: "槟城大桥",
              sub: "第一座连接槟城岛与马来半岛的桥",
              en: "PENANG BRIDGE",
              subAt: 1.5,
              place: "left",
              size: 170,
              slam: true,
              dy: -50,
              scrim: true,
              typeBeats: 0,
              exit: 7,
            },
            {
              at: 41,
              beats: 6.5,
              style: "subtitle",
              title: "1985 年以前，过海靠渡轮",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 48,
              beats: 4,
              style: "number",
              title: "1894",
              sub: "渡轮开始往返两岸",
              en: "",
              subAt: 0.5,
              place: "upperLeft",
              size: 200,
              slam: false,
              dy: 0,
              scrim: true,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 52.5,
              beats: 3.5,
              style: "subtitle",
              title: "码头越来越挤",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 56.5,
              beats: 3.5,
              style: "subtitle",
              title: "1960 年代末，槟城失去自由港地位",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 60.5,
              beats: 3.5,
              style: "subtitle",
              title: "1972 年，峇六拜自由工业区设立",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 64,
              beats: 4,
              style: "number",
              title: "1982",
              sub: "大桥动工",
              en: "",
              subAt: 0.5,
              place: "upperLeft",
              size: 200,
              slam: false,
              dy: 0,
              scrim: true,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 65,
              beats: 3,
              style: "subtitle",
              title: "桥面从塔的两边往外伸",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 68,
              beats: 4,
              style: "number",
              title: "225 米",
              sub: "主跨",
              en: "",
              subAt: 0.5,
              place: "right",
              size: 200,
              slam: false,
              dy: 0,
              scrim: true,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 68.5,
              beats: 3.5,
              style: "subtitle",
              title: "中间三跨，用斜拉索吊起",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 72.5,
              beats: 7.5,
              style: "subtitle",
              title: "从岛上的 Gelugor 到对岸的 Perai",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 76,
              beats: 4,
              style: "number",
              title: "13.5 公里",
              sub: "全长",
              en: "",
              subAt: 0.5,
              place: "upperLeft",
              size: 180,
              slam: false,
              dy: 0,
              scrim: true,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 84,
              beats: 4,
              style: "number",
              title: "1985",
              sub: "桥面合龙",
              en: "",
              subAt: 0.5,
              place: "top",
              size: 200,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 84.5,
              beats: 3.5,
              style: "subtitle",
              title: "岛和半岛，第一次连在一起",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 89,
              beats: 7,
              style: "subtitle",
              title: "1985 年通车前几天，数千人先上桥走了一趟",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 96.5,
              beats: 3.5,
              style: "subtitle",
              title: "开车就能过海，大多数车辆改走大桥",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 100,
              beats: 4,
              style: "title",
              title: "每天数万辆车",
              sub: "",
              en: "",
              subAt: 1,
              place: "upperLeft",
              size: 100,
              slam: true,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 5,
            },
            {
              at: 104.5,
              beats: 3.5,
              style: "subtitle",
              title: "岛上的工厂、对岸的港口，一桥相连",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 108,
              beats: 4,
              style: "number",
              title: "1986",
              sub: "槟城大桥国际马拉松开跑",
              en: "",
              subAt: 0.5,
              place: "upperLeft",
              size: 200,
              slam: false,
              dy: 0,
              scrim: true,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 112.5,
              beats: 3.5,
              style: "subtitle",
              title: "渡轮，还在开",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 116.5,
              beats: 3,
              style: "subtitle",
              title: "1980 年代，施工中的槟城大桥",
              sub: "",
              en: "",
              subAt: 1,
              place: "center",
              size: 46,
              slam: false,
              dy: 0,
              scrim: false,
              typeBeats: 0,
              exit: 6,
            },
            {
              at: 118,
              beats: 4.5,
              style: "title",
              title: "JIN 制作",
              sub: "",
              en: "",
              subAt: 1,
              place: "left",
              size: 80,
              slam: false,
              dy: -90,
              scrim: false,
              typeBeats: 0,
              exit: 8,
            },
          ],
          flares: [
            {
              at: 32,
              strength: 1.6,
              x: 68.75,
              y: 47.6,
            },
            {
              at: 84,
              strength: 1.4,
              x: 50,
              y: 68.5,
            },
          ],
          credits: {
            lines: [
              "署名 CREDITS",
              "施工照片来自网络，版权归原作者",
              "海岸线 Natural Earth · 音乐版权归原作者",
              "个人作品集，非商用",
            ],
            at: 119.5,
            beats: 3,
            place: "bottom",
          },
        }}
      />
    </>
  );
};
