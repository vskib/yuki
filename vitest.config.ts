import { defineConfig } from "vitest/config";

// Every test runs in a timezone ahead of UTC and one behind it, so a date shift cannot hide.
const zone = (name: string, TZ: string) => ({
  test: {
    name,
    include: ["src/**/*.test.ts"],
    env: { TZ, EXPECTED_TZ: TZ },
    pool: "forks" as const,
  },
});

export default defineConfig({
  test: {
    projects: [
      zone("manila", "Asia/Manila"),
      zone("los-angeles", "America/Los_Angeles"),
    ],
  },
});
