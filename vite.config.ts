import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { licenses } from "./scripts/licenses";
import { openingArt } from "./src/ui/openingArt";

/** The built app may only load its own files and cannot contact any other site. */
const contentSecurityPolicy = (): Plugin => ({
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      injectTo: "head-prepend",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content:
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
    },
  ],
});

/** The opening animation is part of the page, so it plays while the app's code loads. src/ui/opening.ts ends it. */
const opening = (): Plugin => ({
  name: "opening-animation",
  transformIndexHtml: () => [
    {
      tag: "style",
      injectTo: "head",
      children: readFileSync("src/opening.css", "utf8"),
    },
    {
      tag: "div",
      injectTo: "body-prepend",
      attrs: { id: "opening", "aria-hidden": "true" },
      children: openingArt(readFileSync("scripts/logo.svg", "utf8")),
    },
  ],
});

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    contentSecurityPolicy(),
    opening(),
    licenses(),
    VitePWA({
      registerType: "prompt",
      injectRegister: null,
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: "Self Daily Budget Planner",
        short_name: "Daily Budget",
        description: "Know each day how much you can still spend.",
        lang: "en",
        start_url: ".",
        scope: ".",
        display: "standalone",
        orientation: "portrait",
        // The page's own color, because Android also paints the bar with its buttons in it, below the app.
        theme_color: "#f7f7f7",
        background_color: "#23252c", // the opening animation's, which comes next
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
});
