/** Yuki's clothes. Each part is drawn in the same units as the cat in catArt.ts, and moves with the part it is worn on. */
import type { Outfit } from "../core/badges";
import { at, COAT, f, fl, GOLD, INK, l, ORANGE, SHADE, SHOE } from "./draw";

export interface Wear {
  shoe: string;
  /** The flash of color on the shoes. */
  trim: string;
  /** Cloth over the body and arms. Without it they stay bare. */
  top?: string;
  cuff?: string;
  legs?: string;
  /** In place of the cap. */
  hat?: string;
  /** A cape, behind the whole cat. */
  behind?: string;
  behindHead?: string;
  overFace?: string;
  neck?: string;
}

/* The bare top of the head, under any hat that is not the cap. */
export const DOME =
  f(
    "M250 380C226 330 226 290 240 256C266 208 316 182 372 180C432 180 476 208 496 262L516 316L300 420Z",
    COAT,
  ) +
  l("M246 262C276 206 330 180 424 184") +
  l("M524 268C522 288 518 300 512 312");
const FRINGE = fl(
  "M258 316C276 238 340 196 418 194C474 204 504 240 508 296L480 270L464 318L432 280L402 342L372 300L332 370L312 326L272 380C260 360 254 338 258 316Z",
  SHADE,
  9,
);
const star = (x: number, y: number, r: number) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5,
      reach = i % 2 ? r * 0.45 : r;
    return `${(x + reach * Math.cos(angle)).toFixed(1)} ${(y + reach * Math.sin(angle)).toFixed(1)}`;
  });
  return fl(`M${points.join("L")}Z`, "#fff", 5);
};
const peso = (x: number, y: number, r: number) =>
  at(
    x,
    y,
    0,
    r / 46,
    `<circle r="46" fill="${GOLD}" stroke="${INK}" stroke-width="12"/><circle r="32" fill="none" stroke="#c07d08" stroke-width="4"/>` +
      l("M-9 20V-19H3A12 12 0 0 1 3 6H-9M-18-10H20M-18-2H20", 7),
  );
export const WEAR: Record<Outfit, Wear> = {
  cap: { shoe: SHOE, trim: ORANGE },
  cozy: {
    shoe: "#e9f6f4",
    trim: "#12a594",
    hat:
      fl(
        "M250 356C230 262 268 168 366 158C452 152 492 206 502 276L380 330Z",
        "#12a594",
      ) +
      l(
        "M322 170C290 206 284 264 292 318M392 158C394 196 398 236 402 270M438 170C456 196 464 222 468 250",
        7,
        "#0b7d70",
      ) +
      fl(
        "M242 340C300 282 404 240 498 236C514 244 522 288 512 304C424 306 336 338 268 394C250 390 238 360 242 340Z",
        "#fff4df",
      ) +
      l(
        "M286 314L302 358M330 288L346 332M378 266L390 312M426 252L436 298M470 244L478 294",
        7,
        "#d8c7a4",
      ) +
      fl(
        "M352 164C324 166 306 146 316 126C308 104 330 86 350 94C366 76 394 86 396 106C416 118 410 146 390 150C384 166 364 170 352 164Z",
        "#fff4df",
        10,
      ),
    neck:
      fl(
        "M372 556C396 592 402 640 392 690L336 694C340 648 336 604 318 566Z",
        "#ffc94d",
      ) +
      l("M344 650L396 646M342 670L394 666", 7, "#12a594") +
      fl(
        "M272 512C262 536 270 560 294 572C340 592 408 586 444 556C458 540 452 516 436 504Z",
        "#ffc94d",
      ) +
      l("M322 540L314 574M366 546L364 582M408 540L416 570", 9, "#12a594"),
  },
  street: {
    top: "#7a5cff",
    cuff: "#5b3fd6",
    shoe: "#f3f1ec",
    trim: "#7a5cff",
    hat:
      fl(
        "M254 350C250 280 262 214 292 190C334 156 416 150 452 174C480 198 494 244 500 286Z",
        "#b7dd2c",
      ) +
      l("M270 262C330 214 410 194 474 200", 7, "#8bab12") +
      fl(
        "M262 312C328 262 420 234 494 236C540 250 592 280 610 314C562 300 502 306 462 318C400 336 350 356 302 384C276 398 246 412 220 414C218 384 238 336 262 312Z",
        "#b7dd2c",
      ) +
      l("M254 372C330 312 440 272 556 282", 6, "#8bab12") +
      at(
        386,
        214,
        -14,
        0.8,
        [0, 72, 144, 216, 288]
          .map(
            (a) =>
              `<ellipse cx="0" cy="-20" rx="14" ry="19" transform="rotate(${a})" fill="#fff" stroke="${INK}" stroke-width="7"/>`,
          )
          .join("") +
          `<circle r="13" fill="${GOLD}" stroke="${INK}" stroke-width="6"/>`,
      ),
    neck:
      fl(
        "M262 500C246 528 262 566 300 580C346 596 416 590 452 560C470 540 462 516 440 500Z",
        "#7a5cff",
      ) +
      l("M288 538C330 566 394 566 432 540", 7, "#5b3fd6") +
      l("M338 580L332 640M388 580L390 634", 8, "#fff"),
  },
  dj: {
    top: "#e8345a",
    cuff: "#fff",
    shoe: "#2b2d3a",
    trim: "#e8345a",
    legs: "#3f5f9e",
    behindHead: `<ellipse cx="546" cy="336" rx="24" ry="46" transform="rotate(-14 546 336)" fill="#2b2d3a" stroke="${INK}" stroke-width="10"/>`,
    hat:
      FRINGE +
      l("M206 398C178 268 254 146 378 144C470 142 532 214 540 300", 40) +
      l(
        "M206 398C178 268 254 146 378 144C470 142 532 214 540 300",
        20,
        "#35e0d0",
      ) +
      `<g transform="rotate(-20 206 432)"><ellipse cx="206" cy="432" rx="46" ry="62" fill="#2b2d3a" stroke="${INK}" stroke-width="11"/><ellipse cx="198" cy="432" rx="26" ry="40" fill="#35e0d0" stroke="${INK}" stroke-width="7"/></g>`,
    neck:
      fl(
        "M278 512C262 536 272 566 302 576C346 590 410 584 442 558C456 540 452 520 436 506Z",
        "#fff",
      ) +
      l("M304 552C346 568 398 564 432 540", 8, "#e8345a") +
      l("M314 578C322 632 350 654 368 656C388 652 402 624 408 580", 13) +
      l("M314 578C322 632 350 654 368 656C388 652 402 624 408 580", 6, GOLD) +
      peso(366, 664, 27),
  },
  graduate: {
    top: "#28407f",
    cuff: GOLD,
    shoe: "#2b2d3a",
    trim: GOLD,
    legs: "#28407f",
    hat:
      fl(
        "M252 368C240 312 246 268 262 246L492 206C504 236 512 276 512 304C424 306 336 338 268 392Z",
        "#28407f",
      ) +
      l("M262 352C332 300 420 272 504 270", 7, "#4a66ad") +
      fl("M166 232L362 118L580 168L392 288Z", "#345099") +
      l("M200 232L364 138L540 176", 6, "#5f7cc4") +
      l("M374 202C320 212 262 226 226 250L222 322", 14) +
      l("M374 202C320 212 262 226 226 250L222 322", 6, GOLD) +
      fl("M208 318H238L246 384H198Z", GOLD, 8) +
      `<ellipse cx="374" cy="202" rx="14" ry="9" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>`,
    neck:
      fl(
        "M286 520L262 550C286 606 306 654 322 716L366 700C358 640 348 596 336 556Z",
        GOLD,
        9,
      ) +
      fl(
        "M430 520L452 546C430 590 414 640 408 690L370 694C372 640 380 592 392 552Z",
        GOLD,
        9,
      ) +
      fl("M296 520L366 640L432 516Z", "#fff", 8) +
      fl("M352 560H380L388 620L366 646L346 620Z", "#e8345a", 7) +
      star(312, 652, 15),
  },
  astronaut: {
    top: "#f4f6fb",
    cuff: ORANGE,
    shoe: "#dfe5f0",
    trim: "#3a7bff",
    legs: "#f4f6fb",
    hat:
      FRINGE +
      fl(
        "M328 186C322 156 340 136 354 128C354 144 364 152 374 154C378 138 394 128 410 128C402 142 406 156 398 184Z",
        COAT,
        9,
      ),
    overFace:
      `<ellipse cx="350" cy="322" rx="292" ry="262" fill="#9fdcff" fill-opacity=".12" stroke="${INK}" stroke-width="11"/><ellipse cx="350" cy="322" rx="280" ry="250" fill="none" stroke="#fff" stroke-width="9" opacity=".85"/>` +
      l("M112 250C128 190 168 146 214 122", 18, "#fff") +
      l("M104 306L105 290", 18, "#fff"),
    neck:
      fl(
        "M244 548C236 572 248 592 276 600C340 616 420 610 464 588C484 574 482 552 468 538Z",
        "#3a7bff",
      ) +
      l("M272 574C336 592 414 586 458 566", 7, "#a9c6ff") +
      at(
        330,
        652,
        -4,
        1,
        fl("M-34-24H34V28H-34Z", "#28407f", 8) +
          `<circle cx="-15" cy="-4" r="7" fill="#ff5a5a"/><circle cx="5" cy="-4" r="7" fill="${GOLD}"/>` +
          l("M-18 14H18", 6, "#7ff0c0"),
      ),
  },
  royal: {
    shoe: "#fff1c2",
    trim: "#c4203f",
    behind:
      fl(
        "M300 528C200 560 110 650 60 780C36 838 20 862 4 880C80 906 180 900 260 880L560 860C640 868 700 850 752 820C700 760 660 640 560 560C500 520 400 510 300 528Z",
        "#c4203f",
      ) +
      l(
        "M110 836C130 770 160 710 200 660M690 806C664 750 640 690 610 640",
        9,
        "#8f1230",
      ),
    hat:
      fl(
        "M252 372L214 210L304 262L352 128L412 232L500 142L512 306C420 308 334 340 268 394Z",
        GOLD,
      ) +
      fl(
        "M250 352C320 296 420 258 508 254L512 306C420 308 334 340 268 394Z",
        "#ffdf70",
      ) +
      at(386, 304, -22, 1, fl("M0-20L18 0L0 20L-18 0Z", "#e8345a", 7)) +
      `<circle cx="304" cy="346" r="11" fill="#3aa6ff" stroke="${INK}" stroke-width="6"/><circle cx="468" cy="280" r="11" fill="#3aa6ff" stroke="${INK}" stroke-width="6"/>` +
      [
        [214, 206],
        [352, 124],
        [500, 138],
      ]
        .map(
          ([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="17" fill="#e8345a" stroke="${INK}" stroke-width="8"/>`,
        )
        .join(""),
    neck:
      fl(
        "M262 502C234 526 226 566 244 596C262 604 276 596 284 612C304 624 322 610 336 624C356 632 372 616 388 624C408 624 420 606 438 606C458 598 460 582 474 572C480 546 468 520 446 504Z",
        "#fff8ea",
      ) +
      l(
        "M272 556L276 572M318 580L320 596M400 582L398 598M444 556L440 570",
        11,
      ) +
      peso(360, 622, 34),
  },
};
