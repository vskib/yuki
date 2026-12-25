import type { Scene } from "./scene";

/** Flat colors, from the back to the front. Day is the app's own orange. */
const COLORS: Record<
  Scene,
  Record<"sky" | "glow" | "light" | "cloud" | "far" | "near", string>
> = {
  morning: {
    sky: "#ffcf9f",
    glow: "#ffdfbd",
    light: "#fff6e6",
    cloud: "#fff0de",
    far: "#f9ab69",
    near: "#f47a14",
  },
  day: {
    sky: "#f47a14",
    glow: "#f88f33",
    light: "#ffe2b0",
    cloud: "#ffb673",
    far: "#dd6508",
    near: "#c25203",
  },
  sunset: {
    sky: "#824b8b",
    glow: "#d9696c",
    light: "#ffcf7a",
    cloud: "#a8619a",
    far: "#613a75",
    near: "#46295c",
  },
  night: {
    sky: "#2a3465",
    glow: "#35417a",
    light: "#f7edcb",
    cloud: "#414e8c",
    far: "#212a54",
    near: "#192042",
  },
};

/** Where the sun or moon is. */
const HEIGHT: Record<Scene, number> = {
  morning: 50,
  day: 30,
  sunset: 54,
  night: 32,
};

const STARS = [
  [176, 20, 1.6],
  [206, 44, 1.2],
  [232, 14, 1.3],
  [262, 34, 1.7],
  [352, 22, 1.4],
  [382, 46, 1.2],
  [138, 10, 1.2],
  [24, 22, 1.5],
  [52, 8, 1.1],
] as const;

const cloud = (x: number, y: number) =>
  `M${x} ${y}a7 7 0 0 1 3-13.6a11 11 0 0 1 21-3a9 9 0 0 1 14 7a5 5 0 0 1 1 9.6z`;

/** Hills behind Yuki at this time of day. Only decoration. */
export function Scenery({
  scene,
  className = "",
}: {
  scene: Scene;
  className?: string;
}) {
  const c = COLORS[scene];
  const y = HEIGHT[scene];
  return (
    <svg
      aria-hidden
      data-scene={scene}
      viewBox="0 0 400 180"
      preserveAspectRatio="xMidYMax slice"
      className={className}
    >
      <path fill={c.sky} d="M0 0h400v180H0z" />
      <circle cx="312" cy={y} r="62" fill={c.glow} />
      <circle cx="312" cy={y} r="19" fill={c.light} />
      {scene === "night" ? (
        <>
          <circle cx="320" cy={y - 5} r="16" fill={c.glow} />
          {STARS.map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} fill={c.light} />
          ))}
        </>
      ) : (
        <path
          fill={c.cloud}
          d={`${cloud(196, 40)}${cloud(348, 34)}${cloud(20, 32)}`}
        />
      )}
      <path
        fill={c.far}
        d="M0 98Q38 58 82 84Q128 112 172 80Q206 54 244 74Q296 100 336 72Q372 52 400 70V180H0z"
      />
      <path
        fill={c.near}
        d="M0 140Q70 112 150 128Q232 144 300 122Q356 106 400 120V180H0z"
      />
    </svg>
  );
}
