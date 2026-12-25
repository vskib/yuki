import { expect, it } from "vitest";
import { sceneAt } from "./scene";

it.each([
  [0, 0, "night"],
  [4, 59, "night"],
  [5, 0, "morning"],
  [8, 59, "morning"],
  [9, 0, "day"],
  [15, 59, "day"],
  [16, 0, "sunset"],
  [18, 59, "sunset"],
  [19, 0, "night"],
])("%i:%i is %s", (hour, minute, scene) =>
  expect(sceneAt(new Date(2026, 0, 5, hour, minute))).toBe(scene),
);
