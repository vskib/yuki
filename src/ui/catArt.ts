/**
 * Yuki, the mascot: a cool light grey cat with sleepy blue eyes, an orange cap and big sneakers, drawn with bold
 * black lines. Yuki lounges the same way in
 * every mood, so it always looks like one character; the face, the front arm and the props change. Parts that move are their own
 * groups, and the motion lives in index.css under "Yuki". The clothes are in outfits.ts.
 */
import type { Outfit } from "../core/badges";
import {
  at,
  COAT as C,
  f,
  fl,
  INK as K,
  l,
  ORANGE as O,
  SHADE as S,
} from "./draw";
import { DOME, WEAR, type Wear } from "./outfits";

export const CAT_NAME = "Yuki";

export type Mood =
  | "asleep"
  | "happy"
  | "alert"
  | "worried"
  | "wave"
  | "love"
  | "think"
  | "cool"
  | "listen";

const B = "#3aa6ff",
  TEAR = "#bfe6ff",
  HEART = "#f2545b";

const g = (name: string, content: string) =>
  `<g class="${name}">${content}</g>`;
/** A moving part that turns around x, y. */
const turn = (name: string, x: number, y: number, content: string) =>
  `<g class="${name}" style="transform-origin:${x}px ${y}px">${content}</g>`;

/* Sleeves are the arm drawn again in cloth, inside a clip that stops at the wrist, so the paw stays bare. */
const sleeve = (w: Wear, id: string, d: string, region: string, over = "") =>
  w.top
    ? `<clipPath id="${id}"><path d="${region}"/></clipPath><g clip-path="url(#${id})">${fl(d, w.top)}</g>${over}`
    : "";
const cuff = (w: Wear, d: string) => (w.top ? l(d, 30) + l(d, 13, w.cuff) : "");

/* The lounging body: one paw on the ground, the other over a raised knee, both sneakers out. */
const T = "M165 706C100 700 54 655 54 597C54 545 86 514 124 517";
const tail = g(
  "yk-tail",
  `<path d="${T}" fill="none" stroke="${K}" stroke-width="79" stroke-linecap="round"/><path d="${T}" fill="none" stroke="${C}" stroke-width="57" stroke-linecap="round"/>`,
);
const ARM_L =
  "M318 530C266 540 236 572 206 620C174 668 150 706 131 745C88 744 48 772 42 806C40 826 58 832 78 827C92 835 110 833 122 825C146 836 176 830 194 818L262 700L330 610Z";
const armL = (w: Wear, id: string) =>
  fl(ARM_L, C) +
  l("M70 824C60 804 72 784 94 779", 9) +
  l("M116 823C106 802 120 784 146 781", 9) +
  sleeve(w, id + "l", ARM_L, "M0 480H360V640L232 792L112 716Z") +
  cuff(w, "M136 734L212 782");
const neck = f("M312 505H396V575H312Z", C);
const torso = (w: Wear) =>
  neck +
  f(
    "M306 534L400 526L500 540L500 700L420 740L370 770L230 740L262 660Z",
    w.top ?? C,
  ) +
  f("M303 592C276 618 256 654 243 694C262 668 284 636 303 592Z", K);
const legR = (w: Wear) =>
  fl(
    "M498 604C540 566 598 570 608 620C614 660 613 690 611 716L560 800L464 812C462 770 470 730 486 700Z",
    w.legs ?? C,
  ) +
  f(
    "M378 752C396 722 418 706 440 698L488 702C470 748 444 780 412 808Z",
    w.legs ?? C,
  ) +
  l("M378 750C392 724 408 712 420 704", 9) +
  f("M412 808C444 778 468 742 488 698C478 742 470 780 468 836L456 856Z", K);
const shoeR = (w: Wear) =>
  g(
    "yk-foot",
    fl(
      "M472 838C472 800 496 766 540 750L640 750C690 764 716 806 717 846C716 874 690 890 644 890C580 890 520 880 472 866Z",
      w.shoe,
    ) +
      fl(
        "M492 832C498 800 526 780 566 778L570 836C540 838 514 836 492 832Z",
        w.trim,
        8,
      ) +
      fl(
        "M550 758C518 736 548 692 612 690C640 696 640 724 624 730Z",
        w.shoe,
        9,
      ) +
      fl(
        "M562 780C534 758 566 726 630 726C658 732 656 756 642 762Z",
        w.shoe,
        9,
      ) +
      f(
        "M560 836C570 790 610 752 660 760C700 776 718 810 717 846L560 868Z",
        w.shoe,
      ) +
      l("M562 838C568 790 612 750 662 762C698 776 717 810 717 846", 9) +
      l("M474 838C510 842 540 840 562 838", 8) +
      f(
        "M476 866C540 868 560 862 590 850C630 834 680 830 717 838C722 872 700 891 644 891C580 891 520 880 476 866Z",
        K,
      ),
  );
const legL = (w: Wear) =>
  fl(
    "M190 880C178 790 206 690 272 688C340 690 384 752 412 812L400 860L260 900Z",
    w.legs ?? C,
  ) + l("M272 688C306 690 332 706 350 728");
const shoeL = (w: Wear) =>
  g(
    "yk-tap",
    fl(
      "M254 852C196 862 154 888 152 922L154 958C142 990 146 1022 166 1034C226 1062 326 1056 384 1034C446 1006 480 956 474 902C466 852 420 832 372 836Z",
      w.shoe,
    ) +
      fl(
        "M172 956C180 914 208 884 252 878L262 900L222 966C206 950 194 952 184 958Z",
        w.trim,
        8,
      ) +
      l("M154 958C176 960 190 956 200 950", 8) +
      fl(
        "M262 862C228 806 288 758 362 760C396 770 398 796 388 808Z",
        w.shoe,
        9,
      ) +
      fl(
        "M266 882C254 826 330 794 392 802C426 812 428 836 416 846Z",
        w.shoe,
        9,
      ) +
      f(
        "M248 906C262 860 330 832 396 836C452 846 480 890 474 930L230 1000Z",
        w.shoe,
      ) +
      l(
        "M202 1004C206 966 236 938 248 906C264 860 330 832 396 836C448 844 478 880 474 926",
        9,
      ) +
      f(
        "M212 1042C196 992 250 930 328 900C400 874 466 878 472 906C478 962 440 1012 382 1034C324 1056 252 1056 212 1042Z",
        K,
      ),
  );
const ARM_R =
  "M388 530C440 508 512 498 548 512C584 526 588 562 566 578C552 590 534 588 520 594C518 632 516 668 502 688C492 700 474 698 466 690C456 708 434 704 428 692C406 700 390 682 394 650C398 604 428 562 488 536";
const armR = (w: Wear, id: string) =>
  g(
    "yk-hand",
    f("M384 558L432 566C416 584 408 602 404 622Z", K) +
      f(
        "M388 530C440 508 512 498 548 512C584 526 588 562 566 578C552 590 534 588 520 594C518 632 516 668 502 688C492 700 474 698 466 690C456 708 434 704 428 692C406 700 390 682 394 650C398 612 414 582 440 560Z",
        C,
      ) +
      l(ARM_R) +
      l("M424 640C419 660 421 678 428 692", 9) +
      l("M464 638C468 658 469 676 466 690", 9) +
      (w.top
        ? sleeve(
            w,
            id + "r",
            ARM_R,
            "M380 480H620V600L520 612L396 606Z",
            f("M400 612C412 580 440 556 488 536L560 560L520 604Z", w.top) +
              l("M400 612C412 584 440 552 488 536"),
          ) + cuff(w, "M404 616L516 614")
        : ""),
  );

/* The head. */
const earL = g(
  "yk-ear-l",
  fl(
    "M182 420C130 372 90 296 98 260C108 232 156 236 190 258C228 284 252 326 264 372L240 440Z",
    C,
  ) +
    f(
      "M166 366C138 330 122 292 126 274C146 262 180 276 204 304C194 322 178 344 166 366Z",
      S,
    ),
);
const earR = g(
  "yk-ear-r",
  fl("M420 180C438 126 462 98 488 104C524 126 536 204 524 270L488 280Z", C) +
    f(
      "M456 190C462 156 474 134 486 134C502 152 508 200 506 246C492 224 474 204 456 190Z",
      S,
    ),
);
const FUR = "C508 474 450 500 388 530";
const faceFill = f(
  "M178 416L262 340L512 306C552 336 560 392 534 436" +
    FUR +
    "L318 532C290 524 268 528 248 543C253 528 262 512 275 500C254 512 230 522 208 541C213 522 222 506 235 491C212 501 188 507 163 508C168 490 180 473 197 457C182 464 166 467 148 464C152 446 162 430 178 416Z",
  C,
);
const faceLine =
  l("M512 312C552 340 558 394 534 436" + FUR) +
  l(
    "M318 532C290 524 268 528 248 543C253 528 262 512 275 500C254 512 230 522 208 541C213 522 222 506 235 491C212 501 188 507 163 508C168 490 180 473 197 457C182 464 166 467 148 464C152 446 162 432 180 418",
    10,
  );
const cap =
  fl(
    "M264 372C250 322 228 284 200 262C222 204 290 163 368 163C434 163 472 206 492 266L300 350Z",
    O,
  ) +
  l("M302 176C256 200 254 284 276 338", 9) +
  fl("M274 186C280 146 334 144 340 165C318 166 296 174 274 186Z", O, 9) +
  fl(
    "M466 312C520 286 588 288 588 322C574 336 556 334 546 331C538 318 526 310 512 312Z",
    K,
    8,
  ) +
  fl(
    "M258 371C300 316 400 268 492 263C562 258 608 284 602 314C598 330 590 332 584 328C592 298 520 288 462 312C410 334 382 362 344 368C312 373 284 372 258 371Z",
    O,
  ) +
  `<path d="M322 326C370 300 430 284 486 281" fill="none" stroke="#ff9d47" stroke-width="7" stroke-linecap="round"/>`;

const whisk = g(
  "yk-whisk",
  l("M536 408C560 394 584 386 610 384", 7) +
    l("M534 424C560 420 584 421 608 424", 7) +
    l("M528 444C552 447 574 453 594 460", 7),
);

/* Eyes. The pupil follows a finger inside yk-look and has its own performance inside yk-gaze. */
const pupil = (x: number, y: number, rx: number, ry: number) =>
  g(
    "yk-look",
    g(
      "yk-gaze",
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${K}"/><circle cx="${x - rx * 0.35}" cy="${y - ry * 0.3}" r="${(rx * 0.32).toFixed(1)}" fill="#fff"/>`,
    ),
  );
const eye = (
  id: string,
  shape: string,
  [x, y, angle]: readonly [number, number, number],
  inside: string,
) =>
  `<clipPath id="${id}"><path d="${shape}"/></clipPath><g transform="translate(${x} ${y}) rotate(${angle})"><g class="yk-blink"><g transform="rotate(${-angle}) translate(${-x} ${-y})">${f(shape, B)}<g clip-path="url(#${id})">${inside}</g>${l(shape, 8)}</g></g></g>`;
const HALF = [
  "M280 432C284 462 312 478 340 475C370 470 390 440 389 405Z",
  "M446 386C452 412 474 428 494 424C514 416 520 384 514 353Z",
] as const;
const WIDE = [
  "M334 376C366 372 388 396 386 428C384 462 362 486 334 486C304 484 284 462 284 434C284 402 306 378 334 376Z",
  "M486 344C508 342 520 362 520 388C518 416 504 436 484 438C462 438 450 418 452 392C454 366 468 346 486 344Z",
] as const;
const half = (id: string, lx = 366, rx = 497) =>
  eye(id + "a", HALF[0], [330, 418, -14], pupil(lx, 424, 22, 33)) +
  eye(id + "b", HALF[1], [478, 369, -26], pupil(rx, 380, 18, 28)) +
  l("M266 436C308 418 350 406 391 403") +
  l("M440 389C464 373 490 361 515 351");
const wide = (id: string, size: number) =>
  eye(
    id + "a",
    WIDE[0],
    [335, 431, -8],
    pupil(338, 432, 25 * size, 34 * size),
  ) +
  eye(id + "b", WIDE[1], [486, 391, -8], pupil(488, 392, 19 * size, 29 * size));
const SMILING =
  l("M284 446C298 398 362 390 386 430", 13) +
  l("M450 402C458 362 504 352 520 384", 13);
const CLOSED =
  l("M278 424C296 458 360 454 388 418", 13) +
  l("M446 392C462 414 502 404 517 372", 13);

/* Mouths, below a shared nose. */
const NOSE = f(
  "M416 436C428 428 446 427 454 433C452 444 443 452 435 453C427 449 420 443 416 436Z",
  K,
);
const COOL = l("M436 452C445 459 445 467 438 477", 7);
const SMILE = l(
  "M436 452C438 474 414 486 394 474M436 452C446 468 466 464 474 446",
  7,
);
const GRIN =
  fl(
    "M388 464C410 474 452 462 480 434C488 466 470 498 438 502C408 504 392 486 388 464Z",
    "#5a1620",
    8,
  ) +
  f("M410 492C420 474 444 468 460 484C450 500 424 504 410 492Z", "#f0686c") +
  f("M398 469L414 469L408 484Z", "#fff");
const OH = `<ellipse cx="440" cy="479" rx="12" ry="15" fill="${K}"/>`;
const WOBBLE = l("M404 494C412 476 424 478 430 486C438 496 448 478 462 470", 8);
/** Takes the place of any other mouth while Yuki talks. */
const SAY = turn(
  "yk-say",
  436,
  462,
  fl(
    "M404 466C420 458 454 456 470 462C476 488 462 512 438 513C414 512 400 490 404 466Z",
    "#5a1620",
    8,
  ) + f("M418 497C428 484 450 484 458 494C450 508 428 510 418 497Z", "#f0686c"),
);

const head = (w: Wear, eyes: string, mouth: string) =>
  g(
    "yk-head",
    (w.behindHead ?? "") +
      earL +
      earR +
      faceFill +
      (w.hat ? DOME : "") +
      faceLine +
      (w.hat ?? cap) +
      g("yk-eyes", eyes) +
      g("yk-pleased", SMILING) +
      g("yk-mouth", mouth) +
      SAY +
      NOSE +
      whisk +
      (w.overFace ?? ""),
  );

/* The front arm bent at the knee, with the paw free. The forearm turns at the elbow. */
const PAW =
  "M-36-26C-56 6-56 50-35 66C-23 74-9 72-2 64C6 75 23 74 32 63C50 50 54 8 36-26Z";
const paw = (x: number, y: number, angle: number) =>
  at(x, y, angle, 1, fl(PAW, C) + l("M-15 35L-13 61M12 35L14 61", 9));
const upperArm = (w: Wear) =>
  f(
    "M388 530C440 514 500 524 548 554C566 580 556 612 532 626C500 602 466 582 432 572Z",
    w.top ?? C,
  ) +
  l("M388 530C440 514 496 522 538 548") +
  l("M432 572C466 580 500 600 526 622") +
  f("M392 560L434 570C418 584 409 602 405 620Z", K);
const FOREARM =
  "M536 562C566 546 590 516 606 470L668 492C656 556 632 614 594 638C560 654 524 622 536 562Z";
const raised = (w: Wear, id: string) =>
  turn(
    "yk-forearm",
    568,
    600,
    paw(640, 474, 200) +
      f(FOREARM, C) +
      sleeve(w, id + "r", FOREARM, "M400 520H700V700H400Z") +
      l(
        "M540 552C566 542 590 514 606 474M666 496C654 556 632 614 594 638C572 650 546 642 534 620",
      ) +
      cuff(w, "M592 512L654 528"),
  ) + upperArm(w);
const CHIN_ARM =
  "M524 634C500 612 484 580 474 548L532 516C556 540 590 566 606 590C616 628 566 658 524 634Z";
const onChin = (w: Wear) =>
  turn(
    "yk-forearm",
    568,
    610,
    paw(504, 540, 146) +
      f(CHIN_ARM, w.top ?? C) +
      l(
        "M518 630C500 610 486 584 476 554M534 520C556 542 590 566 606 590C614 626 568 656 530 638",
      ) +
      cuff(w, "M488 570L542 530"),
  );

/* Props. */
const heart = (x: number, y: number, size: number, n: number) =>
  turn(
    `yk-heart yk-n${n}`,
    x,
    y,
    at(x, y, 0, size, f(HEART_SHAPE, HEART) + l(HEART_SHAPE, 9)),
  );
const HEART_SHAPE =
  "M0 48C-66 6-56-44-24-44C-8-44 0-30 0-22C0-30 8-44 24-44C56-44 66 6 0 48Z";
const HEARTS =
  heart(70, 210, 0.8, 1) + heart(664, 200, 1, 2) + heart(706, 400, 0.65, 3);

const wallet = turn(
  "yk-wallet",
  462,
  660,
  at(
    462,
    664,
    6,
    1,
    fl("M-84 0C-80-10 80-10 84 0L92 92C90 102-90 102-92 92Z", "#8a5a3c") +
      l("M-86 22H86", 7) +
      fl("M-24 70H24V100H-24Z", "#e9b949", 8),
  ),
);
const coin = turn(
  "yk-coin",
  676,
  356,
  at(
    676,
    356,
    0,
    1,
    g(
      "yk-flip",
      `<circle r="46" fill="#ffc91f" stroke="${K}" stroke-width="10"/><circle r="33" fill="none" stroke="#c07d08" stroke-width="4"/>` +
        l("M-9 20V-19H3A12 12 0 0 1 3 6H-9M-18-10H20M-18-2H20", 6),
    ),
  ),
);
const gift = turn(
  "yk-beat",
  684,
  350,
  at(
    684,
    336,
    8,
    1.35,
    f(HEART_SHAPE, HEART) +
      l(HEART_SHAPE, 8) +
      l("M-40-6C-42-20-34-30-26-31", 7, "#ffb3b6"),
  ),
);
const moth = turn(
  "yk-moth",
  574,
  700,
  fl(
    "M574 700C552 664 528 676 536 698C540 712 560 712 574 704C588 712 608 712 612 698C620 676 596 664 574 700Z",
    "#e9e2d4",
    7,
  ) + l("M574 698V722M570 692L562 680M578 692L586 680", 6),
);
/** A sound on its way to the ear. */
const sound = (x: number, y: number, size: number, n: number) =>
  g(
    `yk-sound yk-s${n}`,
    l(
      `M${x} ${y - 22 - size}Q${x - 20 - size / 2} ${y + 6} ${x + 14} ${y + 28 + size}`,
      15,
    ),
  );
const tear = (x: number, y: number, n: number) =>
  turn(
    `yk-tear yk-n${n}`,
    x,
    y,
    fl(
      `M${x} ${y - 26}C${x + 20} ${y} ${x + 16} ${y + 20} ${x} ${y + 20}C${x - 16} ${y + 20} ${x - 20} ${y} ${x} ${y - 26}Z`,
      TEAR,
      6,
    ),
  );

type Pose = {
  eyes: string;
  mouth: string;
  tilt?: number;
  arm?: string;
  held?: string;
  extras?: string;
};
const POSES: Record<Mood, (id: string, w: Wear) => Pose> = {
  cool: (id) => ({ eyes: half(id), mouth: COOL }),
  asleep: () => ({
    eyes: CLOSED,
    mouth: COOL,
    tilt: 9,
    extras: (
      [
        [600, 250, 0.8, 1],
        [650, 190, 1.15, 2],
        [712, 116, 1.5, 3],
      ] as const
    )
      .map(([x, y, size, n]) =>
        turn(
          `yk-z yk-n${n}`,
          x,
          y,
          at(x, y, 8, size, l("M-20-22H20L-20 22H20", 13)),
        ),
      )
      .join(""),
  }),
  happy: (id, w) => ({
    eyes: SMILING,
    mouth: GRIN,
    tilt: -4,
    arm: raised(w, id),
    held: coin,
  }),
  alert: (id) => ({
    eyes: wide(id, 0.78),
    mouth: OH,
    tilt: -3,
    extras: turn(
      "yk-bang",
      670,
      260,
      l("M646 150L652 226M702 146L694 224", 24) +
        `<circle cx="655" cy="268" r="14" fill="${K}"/><circle cx="692" cy="266" r="14" fill="${K}"/>`,
    ),
  }),
  worried: (id) => ({
    eyes: wide(id, 1.12) + l("M274 398L352 366M462 336L516 342", 10),
    mouth: WOBBLE + tear(306, 500, 1) + tear(504, 452, 2),
    tilt: 5,
    held: wallet,
    extras: `<g transform="translate(84 -330)">${moth}</g>`,
  }),
  wave: (id, w) => ({
    eyes: half(id, 350, 486),
    mouth: SMILE,
    tilt: -3,
    arm: raised(w, id),
    extras: g("yk-swish", l("M700 380C722 404 728 434 720 462", 11)),
  }),
  listen: (id) => ({
    eyes: wide(id, 1.08),
    mouth: SMILE,
    tilt: 7,
    extras:
      sound(590, 236, 12, 1) + sound(636, 218, 24, 2) + sound(682, 200, 36, 3),
  }),
  love: (id, w) => ({
    eyes: SMILING,
    mouth: SMILE,
    tilt: 3,
    arm: raised(w, id),
    held: gift,
  }),
  think: (id, w) => ({
    eyes: half(id, 352, 486),
    mouth: "",
    tilt: 3,
    arm: upperArm(w),
    held: onChin(w),
    extras: turn(
      "yk-ask",
      672,
      260,
      l("M628 170C632 112 720 116 712 174C706 208 670 208 672 240", 22) +
        `<circle cx="672" cy="280" r="14" fill="${K}"/>`,
    ),
  }),
};

/** `id` keeps this drawing's clip paths apart from every other one on the page. */
export const catArt = (mood: Mood, outfit: Outfit, id: string): string => {
  const w = WEAR[outfit];
  const {
    eyes,
    mouth,
    tilt = 0,
    arm = armR(w, id),
    held = "",
    extras = "",
  } = POSES[mood](id, w);
  const body =
    (w.behind ?? "") +
    tail +
    armL(w, id) +
    torso(w) +
    legR(w) +
    shoeR(w) +
    legL(w) +
    shoeL(w);
  const face =
    (w.neck ?? "") +
    `<g transform="rotate(${tilt} 350 520)">${head(w, eyes, mouth)}</g>`;
  // The empty wallet hangs behind the paw; everything else is in front of the face.
  const drawing =
    mood === "worried" ? body + held + arm + face : body + arm + face + held;
  return `<svg class="yk yk-${mood}" viewBox="-10 84 780 850" xmlns="http://www.w3.org/2000/svg">${g("yk-shadow", `<ellipse cx="370" cy="918" rx="290" ry="15" fill="${K}" opacity=".2"/>`)}${g("yk-body", at(66, 34, 0, 0.84, drawing))}${g("yk-extras", extras)}${g("yk-hearts", HEARTS)}</svg>`;
};

/** Only the head, for badges. It sits around 350, 330 and is about 520 wide. */
export const catHead = (outfit: Outfit, id: string): string => {
  const w = WEAR[outfit];
  const proud = outfit === "graduate" || outfit === "astronaut";
  return head(
    w,
    proud || outfit === "royal" ? SMILING : half(id),
    proud ? GRIN : SMILE,
  );
};
