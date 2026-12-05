import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, hash, inv, lerp, whip } from "../../postcode/anim.ts";
import { at } from "../beat.ts";
import { C, WIN } from "../style.ts";
import { B } from "../timeline.ts";

// The drawn shot before the match cut, in the coordinates of the archive's side shot at the
// lectern (its 1398×1080 picture, frame 37.7 s), so that at the cut the drawing and the film
// line up: his profile facing left, songkok, the paper in both hands, the slanted reading
// desk, two microphones on the left, an aide in a white uniform behind, the stands and a
// light tower. Flat cut-out shapes, a gold rim light, a spotlight from above (the 43.03 look).
//
// Camera (one continuous pull-back, a whip on each bar line, the frame before each bar still):
//   beats 0–8   on his hands and the paper (×7)
//   beats 8–12  the desk, the microphones, his hands and face (×2.3)
//   beats 12–16 the whole frame of the real shot (×1)

type Cam = { x: number; y: number; z: number };
const toFilm = (px: number, py: number): [number, number] => [px * WIN.k, WIN.y + py * WIN.k];
const CAMS: { beat: number; cam: Cam }[] = [
  { beat: 0, cam: { ...pt(712, 600), z: 6.4 } },
  { beat: B.whip1, cam: { ...pt(640, 560), z: 2.3 } },
  { beat: B.whip2, cam: { x: 540, y: 960, z: 1 } },
];
function pt(px: number, py: number) {
  const [x, y] = toFilm(px, py);
  return { x, y };
}
const camAt = (s: number): Cam => {
  let c = CAMS[0].cam;
  let lx = Math.log(c.z);
  let cx = c.x;
  let cy = c.y;
  for (let i = 1; i < CAMS.length; i++) {
    const p = whip(s - at(CAMS[i].beat), 0.12, 11);
    lx = lerp(lx, Math.log(CAMS[i].cam.z), p);
    cx = lerp(cx, CAMS[i].cam.x, p);
    cy = lerp(cy, CAMS[i].cam.y, p);
  }
  c = { x: cx, y: cy, z: Math.exp(lx) };
  // a slow drift inside each step (out by 6 %), settling back exactly on the real frame at beat 16
  const drift = s < at(B.whip1) ? 1 - 0.06 * easeInOut(inv(at(B.lightsOn), at(B.whip1), s)) : s < at(B.whip2) ? 1 - 0.05 * easeInOut(inv(at(B.whip1), at(B.whip2), s)) : 1;
  return { ...c, z: c.z * drift };
};

const P = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");
const RIM = { stroke: C.gold, strokeWidth: 2.4, fill: "none", vectorEffect: "non-scaling-stroke" as const, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// crowd in the stands: rows of heads (deterministic)
const CROWD = (() => {
  const out: { x: number; y: number; r: number; c: string }[] = [];
  for (let row = 0; row < 40; row++) {
    const y = 542 + row * 10.8;
    for (let i = 0; i < 190; i++) {
      const h = hash(row * 131 + i * 7.1);
      const x = -420 + i * 12 + (row % 2) * 6 + h * 5;
      const tone = hash(row * 17 + i * 3.3);
      out.push({ x, y: y + h * 4, r: 3 + h * 1.8, c: tone > 0.95 ? "#3d3424" : tone > 0.55 ? "#1b2846" : "#14203b" });
    }
  }
  return out;
})();

export const Drawn: React.FC = () => {
  const s = useCurrentFrame();
  const cam = camAt(s);
  // lights: almost dark in the silent bar, then the spotlight on beat 4 (the drop)
  const on = whip(s - at(B.lightsOn), 0, 3);
  const dim = lerp(0.16, 1, on);
  const flicker = s < at(B.lightsOn) ? 0.85 + 0.15 * Math.sin(s * 0.9) : 1;
  const world = `translate(540 960) scale(${cam.z}) translate(${-cam.x} ${-cam.y}) translate(0 ${WIN.y}) scale(${WIN.k})`;
  // the paper moves a little in the wind
  const flutter = Math.sin(s * 0.21) * 2 + Math.sin(s * 0.53) * 1.2;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <radialGradient id="mk-sky" cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor={C.bgCenter} />
          <stop offset="100%" stopColor={C.bgEdge} />
        </radialGradient>
        <linearGradient id="mk-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff2cf" stopOpacity={0.55} />
          <stop offset="70%" stopColor="#ffd98c" stopOpacity={0.12} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </linearGradient>
        <filter id="mk-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <radialGradient id="mk-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3cf" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#mk-sky)" />
      <g transform={world} opacity={dim * flicker}>
        {/* light tower behind the songkok, its lamp head above the frame */}
        <rect x={818} y={-640} width={22} height={930} fill="#2a3756" />
        <rect x={818} y={-640} width={4} height={930} fill={C.gold} opacity={0.5 * on} />
        <rect x={776} y={-700} width={106} height={70} rx={6} fill="#1c2742" />
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={792 + (i % 4) * 25} cy={-684 + Math.floor(i / 4) * 20} r={6} fill="#ffe7a8" opacity={0.25 + 0.75 * on} />
        ))}
        <circle cx={829} cy={-665} r={170} fill="url(#mk-lamp)" opacity={0.6 * on} />
        {/* canopy, top right */}
        <path d="M 1230 -40 L 1460 -40 L 1460 170 L 1300 150 Z" fill={C.ink} />
        {/* the stands and the crowd */}
        <rect x={-430} y={530} width={2300} height={460} fill={C.stand} />
        {CROWD.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.c} />
        ))}
        <rect x={-430} y={528} width={2300} height={3} fill={C.gold} opacity={0.22 * on} />
        {/* umbrella */}
        <path d="M 905 540 Q 1035 445 1170 540 Z" fill="#2b3a5c" />
        <path d="M 905 540 Q 1035 445 1170 540" {...RIM} opacity={0.6 * on} />
        {/* the aide in a white uniform, behind (kept dim: the hands are the subject) */}
        <path d={`M ${P([[520, 780], [526, 560], [560, 498], [612, 470], [680, 470], [728, 500], [740, 560], [736, 780]])} Z`} fill="#222b45" />
        <path d="M 526 560 L 560 498 L 612 470" {...RIM} strokeWidth={1.4} opacity={0.3 * on} />
        <path d={`M ${P([[608, 395], [606, 440], [622, 466], [662, 468], [676, 438], [676, 396]])} Z`} fill="#1f1814" />
        <path d={`M ${P([[596, 352], [682, 349], [688, 392], [598, 396]])} Z`} fill={C.ink} />
        {/* microphones on their stand */}
        <path d="M 279 1080 L 398 505" stroke="#0e1424" strokeWidth={8} />
        <path d="M 384 500 L 470 462 M 396 514 L 520 482" stroke="#0e1424" strokeWidth={7} strokeLinecap="round" />
        {[
          [452, 438, -8],
          [502, 460, -6],
        ].map(([x, y, r], i) => (
          <g key={i} transform={`rotate(${r} ${x + 40} ${y + 13})`}>
            <rect x={x} y={y} width={80} height={26} rx={13} fill={C.ink} />
            <rect x={x + 50} y={y + 3} width={27} height={20} rx={9} fill="#232b40" />
            <path d={`M ${x + 52} ${y + 6} L ${x + 52} ${y + 20} M ${x + 59} ${y + 5} L ${x + 59} ${y + 21} M ${x + 66} ${y + 5} L ${x + 66} ${y + 21}`} stroke="#3b4560" strokeWidth={1.5} />
            <path d={`M ${x + 6} ${y + 1} L ${x + 74} ${y + 1}`} {...RIM} opacity={0.85 * on} />
          </g>
        ))}
        {/* the slanted reading desk */}
        <path d={`M ${P([[279, 495], [714, 750], [714, 770], [279, 515]])} Z`} fill="#b9b1a0" opacity={0.85} />
        <path d="M 279 495 L 714 750" {...RIM} />
        <path d={`M ${P([[474, 770], [729, 770], [729, 1080], [474, 1080]])} Z`} fill="#0a0f1c" />
        {/* his body (dark baju), arm and shoulders */}
        <path d={`M ${P([[742, 515], [800, 498], [860, 496], [906, 506], [928, 600], [934, 820], [938, 1080], [716, 1080], [722, 800], [734, 600]])} Z`} fill={C.navy} />
        <path d={`M ${P([[734, 600], [742, 515], [800, 498], [860, 496], [906, 506]])}`} {...RIM} />
        {/* forearm and sleeve cuff */}
        <path d={`M ${P([[770, 540], [820, 548], [826, 612], [784, 634], [768, 592]])} Z`} fill={C.navy2} />
        <path d={`M ${P([[768, 588], [806, 578], [816, 624], [778, 634]])} Z`} fill={C.navy} />
        <path d="M 768 588 L 806 578" {...RIM} />
        {/* the paper in his hands */}
        <g transform={`translate(0 ${flutter * 0.4}) rotate(${flutter * 0.25} 690 595)`}>
          <path d={`M ${P([[630, 568], [744, 577], [750, 616], [636, 609]])} Z`} fill={C.cream} />
          <path d="M 644 580 L 724 586 M 646 589 L 730 595 M 648 598 L 712 603" stroke="#a49c8a" strokeWidth={1.4} opacity={0.55} />
          <path d="M 630 568 L 744 577" {...RIM} />
          {/* far hand behind the paper: only its four fingertips over the top edge */}
          {[644, 653, 662, 671].map((x, i) => (
            <g key={i}>
              <path d={`M ${x - 4} ${571 + i * 0.7} C ${x - 4} ${563 + i * 0.7} ${x + 4} ${563 + i * 0.7} ${x + 4} ${571 + i * 0.7} L ${x + 4} ${580 + i * 0.7} C ${x + 4} ${584 + i * 0.7} ${x - 4} ${584 + i * 0.7} ${x - 4} ${580 + i * 0.7} Z`} fill="#33221c" />
              <path d={`M ${x - 4} ${571 + i * 0.7} C ${x - 4} ${563 + i * 0.7} ${x + 4} ${563 + i * 0.7} ${x + 4} ${571 + i * 0.7}`} {...RIM} strokeWidth={1.6} />
            </g>
          ))}
        </g>
        {/* near hand: knuckles along the paper's top edge, four fingers curling over it, the thumb under it */}
        <path
          d="M 776 596 C 768 588 758 583 748 581 C 744 576 738 575 735 579 C 731 574 725 573 722 578 C 718 573 712 573 709 578 C 705 574 699 575 697 581 C 694 588 695 597 700 602 C 704 606 709 604 710 599 L 712 590 C 714 600 719 606 724 604 C 727 602 727 596 726 591 C 729 600 734 606 739 603 C 742 601 741 595 740 590 C 744 598 750 602 754 598 C 757 604 760 612 756 620 C 750 628 738 630 732 624 C 728 620 731 614 737 614 C 750 616 768 618 780 612 Z"
          fill="#3b2721"
        />
        <path d="M 776 596 C 768 588 758 583 748 581 L 752 598 C 762 601 770 604 778 604 Z" fill="#5b3b2d" />
        <path d="M 712 590 L 711 600 M 726 591 L 725 601 M 740 590 L 739 600" stroke="#1f130e" strokeWidth={1.2} />
        <path d="M 776 596 C 768 588 758 583 748 581 C 744 576 738 575 735 579 C 731 574 725 573 722 578 C 718 573 712 573 709 578 C 705 574 699 575 697 581 C 694 588 695 597 700 602" {...RIM} />
        {/* neck and collar */}
        <path d={`M ${P([[778, 466], [790, 502], [866, 500], [858, 462]])} Z`} fill="#2a1f1b" />
        <path d={`M ${P([[770, 492], [800, 502], [870, 500], [880, 488], [866, 512], [790, 516]])} Z`} fill={C.navy2} />
        {/* head in profile, facing left */}
        <path
          d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470], [800, 478], [848, 470], [888, 432], [892, 376]])} Z`}
          fill="#3b2a22"
        />
        <path d={`M ${P([[772, 372], [760, 392], [753, 401], [738, 418], [748, 425], [747, 432], [752, 438], [748, 445], [757, 458], [776, 470]])}`} {...RIM} />
        {/* songkok */}
        <path d={`M ${P([[770, 282], [886, 278], [892, 372], [768, 376]])} Z`} fill={C.ink} />
        <path d={`M ${P([[768, 376], [770, 282], [886, 278]])}`} {...RIM} />
      </g>
      {/* spotlight cone from above onto him, with dust (in the world, so it moves with the camera) */}
      <g transform={world} opacity={on}>
        <ellipse cx={700} cy={598} rx={150} ry={95} fill="url(#mk-lamp)" opacity={0.42} style={{ mixBlendMode: "screen" }} />
        <path d="M 760 -760 L 900 -760 L 1120 1100 L 480 1100 Z" fill="url(#mk-cone)" filter="url(#mk-soft)" style={{ mixBlendMode: "screen" }} />
        {Array.from({ length: 80 }).map((_, i) => {
          const r = hash(i * 4.1 + 2);
          const x = 540 + hash(i * 9.7) * 520 + Math.sin(s * 0.025 + i) * 10;
          const y = 1080 - ((hash(i * 2.3 + 7) * 1500 + s * (0.8 + r * 1.4)) % 1500);
          const tw = 0.3 + 0.7 * Math.abs(Math.sin(s * 0.06 + i * 1.3));
          return <circle key={i} cx={x} cy={y} r={(1.2 + r * 2.2) / Math.max(1, cam.z * 0.35)} fill={r > 0.7 ? C.goldHi : C.cream} opacity={0.5 * tw} vectorEffect="non-scaling-stroke" />;
        })}
      </g>
      {/* before the lights: only a faint cold outline of the hands */}
      {s < at(B.lightsOn) + 3 ? <rect width={1080} height={1920} fill="#04060c" opacity={clamp(0.55 * (1 - on))} /> : null}
    </svg>
  );
};

// Where his head is on screen in the last drawn frame (and in the real shot): for the name tag.
export const HEAD_ON_SCREEN = toFilm(826, 300);
