export type Scene = "morning" | "day" | "sunset" | "night";

/** The scenery for a time on the phone's clock. */
export function sceneAt(now: Date): Scene {
  const hour = now.getHours();
  if (hour >= 5 && hour < 9) return "morning";
  if (hour >= 9 && hour < 16) return "day";
  if (hour >= 16 && hour < 19) return "sunset";
  return "night";
}
