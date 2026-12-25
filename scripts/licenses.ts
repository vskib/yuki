import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";

/** Development tools that also leave some of their own code in the built app. */
const ALSO_INSIDE = [
  "tailwindcss",
  "rolldown",
  "vite-plugin-pwa",
  "workbox-core",
  "workbox-precaching",
  "workbox-routing",
  "workbox-strategies",
  "workbox-window",
];
/** Only descriptions for TypeScript, so nothing of them is in the app. */
const ONLY_TYPES = /^(@types\/|csstype$)/;

/** The license texts of everything the app is built from, with packages that share a text together. */
function collect(): { packages: string[]; text: string }[] {
  const { packages } = JSON.parse(
    readFileSync("package-lock.json", "utf8"),
  ) as {
    packages: Record<string, { dev?: boolean }>;
  };
  const folders = [
    ...Object.keys(packages).filter((path) => path && !packages[path]!.dev),
    ...ALSO_INSIDE.map((name) => `node_modules/${name}`),
  ];
  const byText = new Map<string, Set<string>>();
  for (const folder of folders) {
    const name = folder.replace(/^.*node_modules\//, "");
    if (ONLY_TYPES.test(name)) continue;
    const files = existsSync(folder)
      ? readdirSync(folder).filter((f) => /^(licen[sc]e|notice)/i.test(f))
      : [];
    if (!files.length) throw new Error(`No license text found for ${name}`);
    const text = files
      .map((f) => readFileSync(`${folder}/${f}`, "utf8"))
      .join("\n\n")
      .replaceAll("\r\n", "\n")
      .trim();
    byText.set(text, (byText.get(text) ?? new Set()).add(name));
  }
  return [...byText].map(([text, names]) => ({ packages: [...names], text }));
}

/** Lets the Credits page import the texts, which the licenses ask to be passed on with the app. */
export const licenses = (): Plugin => ({
  name: "licenses",
  resolveId: (id) => (id === "virtual:licenses" ? "\0licenses" : undefined),
  load: (id) =>
    id === "\0licenses"
      ? `export default ${JSON.stringify(collect())}`
      : undefined,
});
