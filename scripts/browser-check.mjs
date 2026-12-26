// Drives the production build (npm run build first) in Microsoft Edge at phone width.
// It is served from a subpath, like GitHub Pages. Run with: npm run check:browser
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { availableParallelism } from "node:os";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const OUT = ".browser-check";
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

/** How far to move the real clock so the checks start at noon in Manila. Otherwise midnight can pass during a scenario. */
const TO_NOON =
  Date.parse(
    `${new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10)}T12:00:00+08:00`,
  ) - Date.now();
/** The day it is in the app for scenarios without a date of their own. */
const appDay = (ago = 0) =>
  new Date(Date.now() + TO_NOON + 8 * 3600_000 - ago * 86_400_000)
    .toISOString()
    .slice(0, 10);
/** Only the time of day changes. Unlike with the pretend clock, animations and timers stay real. */
const moveClock = (by) => {
  const Real = Date;
  globalThis.Date = class extends Real {
    constructor(...args) {
      if (args.length) super(...args);
      else super(Real.now() + by);
    }
    static now() {
      return Real.now() + by;
    }
  };
};

async function serve() {
  const site = { newVersion: false, looks: 0 }; // looks: how often the app was asked for its latest version
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://x").pathname;
    if (!path.startsWith("/repo-name/")) return res.writeHead(404).end();
    try {
      const file = normalize(path.slice("/repo-name/".length) || "index.html");
      let body = await readFile(join("dist", file));
      if (file === "sw.js") site.looks++;
      if (site.newVersion && file === "sw.js")
        body = Buffer.concat([body, Buffer.from("\n// new version")]);
      res
        .writeHead(200, {
          "content-type": TYPES[extname(file)] ?? "application/octet-stream",
          "cache-control": "no-store",
        })
        .end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return {
    site,
    url: `http://localhost:${server.address().port}/repo-name/`,
    stop: () =>
      new Promise((r) => {
        server.close(r);
        server.closeAllConnections();
      }),
  };
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const problems = [];
const pages = {}; // the last page each scenario opened, to show what a failed one looked like

async function open(
  server,
  name,
  {
    date,
    width = 390,
    height = 844,
    init,
    firstOpen = false,
    watchOpening = false,
    nickname = "Kai",
    ...options
  } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height },
    timezoneId: "Asia/Manila",
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    ...options,
  });
  if (!firstOpen)
    await context.addInitScript(() =>
      localStorage.setItem("yuki-tour-seen", "1"),
    ); // the tour would cover the app
  if (!date) await context.addInitScript(moveClock, TO_NOON);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  pages[name] = page;
  page.setDefaultTimeout(8000);
  page.on(
    "console",
    (m) => m.type() === "error" && problems.push(`${name}: ${m.text()}`),
  );
  page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  page.on(
    "request",
    (r) =>
      !r.url().startsWith(server.url) &&
      !/^(blob|data):/.test(r.url()) &&
      problems.push(`${name}: outside request ${r.url()}`),
  );
  if (date) {
    await page.clock.install({ time: new Date(`${date}+08:00`) });
    // The pretend clock runs on when the page is reloaded, but the browser's animations start from zero again. Without this,
    // the app would start its own that many seconds late.
    await page.addInitScript(() => {
      const started = performance.now();
      const now = performance.now.bind(performance);
      const frame = window.requestAnimationFrame.bind(window);
      performance.now = () => now() - started;
      window.requestAnimationFrame = (draw) =>
        frame((time) => draw(time - started));
    });
  }
  await page.goto(server.url);
  if (watchOpening) return { page, context };
  await openingOver(page);
  if (firstOpen) return { page, context };
  await giveNickname(page, nickname);
  await page.getByRole("navigation").waitFor();
  return { page, context };
}

/** The opening animation covers the app until it is gone. */
const openingOver = (page) =>
  page.locator("#opening").waitFor({ state: "detached" });
async function reopen(page) {
  await page.reload();
  await openingOver(page);
}

async function giveNickname(page, nickname) {
  await page.getByLabel("What should I call you?").fill(nickname);
  await page.getByRole("button", { name: "That's me" }).click();
}
const settings = async (page) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("dialog", { name: "Settings" }).waitFor();
};
const closeSettings = async (page) => {
  await page
    .getByRole("dialog", { name: "Settings" })
    .getByRole("button", { name: "Close" })
    .click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
};
/** The tabs shrink to one button while reading down a page. The page reacts to a scroll a moment later, so this looks until
 *  they have stayed for a while. */
const showTabs = async (page) => {
  const small = page.getByRole("button", { name: "Show the tabs" });
  for (let calm = 0; calm < 3; calm++) {
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => setTimeout(done, 20)),
          ),
        ),
    );
    if (await small.count()) {
      await small.click();
      calm = -1;
    }
  }
};
/** Agrees to replace the records. The message is gone after a few seconds, so this looks for it from before the tap. */
const replaceRecords = (page) =>
  Promise.all([
    page.getByText("Backup imported").last().waitFor(),
    page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Replace" })
      .click(),
  ]);
const tab = async (page, name) => {
  await showTabs(page);
  await page.getByRole("navigation").getByRole("button", { name }).click();
};
const shot = async (page, name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};
/** Whether a text is on one line and not cut off. After a change of width the text is resized on the next drawing, so this
 *  waits a moment for it. */
const onOneLine = async (locator) => {
  const fits = () =>
    locator.evaluate((e) => {
      const text = document.createRange();
      text.selectNodeContents(e);
      const tops = [...text.getClientRects()].map((r) => Math.round(r.top));
      return new Set(tops).size === 1 && e.scrollWidth <= e.clientWidth;
    });
  for (let tries = 0; tries < 20; tries++) {
    if (await fits()) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
};
const bubbleShown = async (page) => {
  const opacity = () =>
    page.evaluate(
      () =>
        getComputedStyle(
          document.querySelector('[aria-label="Budget status"] [role=status]')
            .parentElement,
        ).opacity,
    );
  await page
    .waitForFunction(
      () =>
        getComputedStyle(
          document.querySelector('[aria-label="Budget status"] [role=status]')
            .parentElement,
        ).opacity === "1",
    )
    .catch(async () =>
      assert.fail(`Yuki's bubble stopped at opacity ${await opacity()}`),
    );
};
/** Not innerWidth: a phone browser widens that to match whatever sticks out. */
const fitsAcross = (page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth <=
      document.documentElement.clientWidth,
  );
const main = (page, text) =>
  page
    .getByTestId("main-number")
    .filter({ hasText: new RegExp(`^${text.replace(/[.$]/g, "\\$&")}$`) })
    .waitFor();
const type = async (page, digits) => {
  for (const d of digits)
    await page
      .getByRole("group", { name: "Keypad" })
      .getByRole("button", {
        name: d === "." ? "Decimal point" : d,
        exact: true,
      })
      .click();
};
async function add(page, digits, category, { note, date } = {}) {
  await page.getByRole("button", { name: "Add expense" }).click();
  const sheet = page.getByRole("dialog");
  await type(page, digits);
  await sheet.getByRole("radio", { name: category }).click();
  if (note) await sheet.getByLabel("Note (optional)").fill(note);
  if (date) await sheet.getByLabel("Date").fill(date);
  await sheet.getByRole("button", { name: "Add expense" }).click();
  await sheet.waitFor({ state: "hidden" });
}
/** ₱1,000 that arrived on Jan 5 and must last 10 days: ₱100 a day. */
const plan = { until: "2026-01-14", setAside: [], savings: 0, waiting: [] };
const money = (id, date, amount, note = "") => ({
  id,
  date,
  amount,
  note,
  createdAt: 1,
});
const oneGive = [money("i", "2026-01-05", 100000, "1st give")];
const expense = (id, date, amount, category = "Food", note = "") => ({
  id,
  date,
  amount,
  category,
  note,
  createdAt: 1,
});
async function load(page, p, expenses, incomes = oneGive) {
  await settings(page);
  await page.getByLabel("Backup file").setInputFiles({
    name: "b.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        app: "self-daily-budget-planner",
        version: 3,
        exportedAt: "",
        plan: p,
        incomes,
        expenses,
      }),
    ),
  });
  await replaceRecords(page);
  await closeSettings(page);
  await tab(page, "Today");
}
const picker = (page) => page.getByRole("group", { name: "How long" });
async function addMoney(page, digits, note) {
  await page
    .getByRole("main")
    .getByRole("button", { name: "Add money" })
    .click();
  await finishMoney(page, digits, note);
}
async function finishMoney(page, digits, note) {
  const sheet = page.getByRole("dialog");
  await type(page, digits);
  if (note) await sheet.getByLabel("Note (optional)").fill(note);
  await sheet.getByRole("button", { name: "Add money" }).click();
  await sheet.waitFor({ state: "hidden" });
}

// A phone keyboard covers the page without shrinking it, and the browser may also slide the view up to the message box.
// This browser has no keyboard, so the view it leaves is faked.
const fakeView = () => {
  const view = Object.assign(new EventTarget(), {
    width: innerWidth,
    height: innerHeight,
    offsetTop: 0,
    offsetLeft: 0,
    scale: 1,
  });
  Object.defineProperty(window, "visualViewport", { value: view });
  window.keyboard = (height, slid = 0) => {
    Object.assign(view, { height: innerHeight - height, offsetTop: slid });
    view.dispatchEvent(new Event("resize"));
    view.dispatchEvent(new Event("scroll"));
  };
};

const scenarios = {
  async firstOpen() {
    const server = await serve();
    const { page, context } = await open(server, "firstOpen", {
      date: "2026-01-05T09:00:00",
      firstOpen: true,
    });
    const ask = page.getByLabel("What should I call you?");
    await ask.waitFor();
    assert.equal(
      await page.getByRole("navigation").count(),
      0,
      "nothing else is there until a nickname is chosen",
    );
    await shot(page, "24-nickname");
    await page.getByRole("button", { name: "That's me" }).click();
    await page.getByText("Enter a nickname.").waitFor();
    await ask.fill("x".repeat(21));
    await ask.press("Enter");
    await page.getByText("Keep it to 20 characters or fewer.").waitFor();
    await ask.fill("  Kai ");
    await ask.press("Enter");
    const tour = page.getByRole("dialog", { name: "Let me show you around" });
    await tour.waitFor();
    await shot(page, "25-tour");
    await tour.getByRole("button", { name: "Skip" }).click();
    await page.getByText("Good morning, Kai!", { exact: true }).waitFor();
    await reopen(page);
    await page.getByText("Good morning, Kai!", { exact: true }).waitFor();
    assert.equal(
      (await ask.count()) + (await page.getByRole("dialog").count()),
      0,
      "neither the question nor the tour comes back",
    );
    await page.clock.fastForward("04:00:00");
    await page.getByText("Good afternoon, Kai!", { exact: true }).waitFor();
    await context.close();
    await server.stop();
  },

  async nickname() {
    const server = await serve();
    const { page, context } = await open(server, "nickname", {
      date: "2026-01-05T19:00:00",
      firstOpen: true,
    });
    await giveNickname(page, "Kai");
    await page.getByRole("button", { name: "Skip" }).click();
    await load(page, plan, [expense("e", "2026-01-05", 4500, "Food", "Lunch")]); // this backup has no nickname
    await page.getByText("Good evening, Kai!", { exact: true }).waitFor();

    // Someone who used the app before nicknames existed.
    await page.evaluate(
      () =>
        new Promise((done, fail) => {
          localStorage.removeItem("yuki-tour-seen");
          const request = indexedDB.open("self-daily-budget-planner");
          request.onerror = fail;
          request.onsuccess = () => {
            const change = request.result.transaction("settings", "readwrite");
            change.objectStore("settings").delete("nickname");
            change.oncomplete = () => {
              request.result.close();
              done();
            };
          };
        }),
    );
    await reopen(page);
    await giveNickname(page, "Yan");
    await page.getByText("Good evening, Yan!", { exact: true }).waitFor();
    assert.equal(
      await page.getByRole("dialog").count(),
      0,
      "the tour does not open for someone with records",
    );
    await page.getByText("Lunch").first().waitFor();
    await main(page, "₱55.00");

    await settings(page);
    const box = page.getByLabel("Your nickname");
    assert.equal(await box.inputValue(), "Yan");
    await box.fill("");
    await page.getByRole("button", { name: "Change", exact: true }).click();
    await page.getByText("Enter a nickname.").waitFor();
    await box.fill("Miguel 🐱");
    await page.getByRole("button", { name: "Change", exact: true }).click();
    await page.getByText("Yuki will call you Miguel 🐱").waitFor();
    await shot(page, "26-settings");
    await closeSettings(page);
    await page.getByText("Good evening, Miguel 🐱!", { exact: true }).waitFor();
    await bubbleShown(page);
    await shot(page, "27-greeting");
    await context.close();
    await server.stop();
  },

  async chatKeyboard() {
    const server = await serve();
    const wrong = [];
    await Promise.all(
      [
        [390, 844, 336],
        [375, 667, 304],
        [320, 568, 253],
      ].map(async ([width, height, keys]) => {
        const { page, context } = await open(server, `chatKeyboard-${width}`, {
          date: "2026-01-05T09:00:00",
          width,
          height,
          init: fakeView,
        });
        await load(page, plan, []);
        await page.getByRole("button", { name: /Tell Yuki/ }).click();
        const box = page.getByLabel("Message to Yuki");
        for (const [i, text] of [
          "jeep 26",
          "lunch 20",
          "how much is left?",
        ].entries()) {
          await box.fill(text);
          await box.press("Enter");
          await page.waitForFunction(
            (count) =>
              document.querySelector("[role=log]").children.length === count,
            3 + 2 * i,
          ); // the greeting, then a message and a reply each time
        }
        await page.getByText("how much is left?", { exact: true }).waitFor();
        await page.waitForTimeout(500); // the sheet finishes sliding in
        const closed = await page.getByRole("dialog").boundingBox();
        for (const slid of [0, keys, Math.round(keys / 2)]) {
          await page.evaluate(([k, s]) => window.keyboard(k, s), [keys, slid]);
          await page.waitForTimeout(500);
          const seen = await page.evaluate(() => {
            const { offsetTop: top, height } = visualViewport,
              sheet = document.querySelector("[role=dialog]"),
              log = sheet.querySelector("[role=log]");
            const parts = {
              close: sheet.querySelector("[aria-label=Close]"),
              amount: sheet.querySelector("[data-testid=chat-number]"),
              log,
              last: log.lastElementChild,
              yuki: sheet.querySelector(".yk-head"),
              box: document.getElementById("tell-yuki"),
            };
            const hidden = Object.entries(parts)
              .filter(([, e]) => {
                const r = e.getBoundingClientRect();
                return r.top < top - 1 || r.bottom > top + height + 1;
              })
              .map(([name]) => name);
            return {
              hidden,
              log: Math.round(log.clientHeight),
              gap: Math.round(
                top + height - parts.box.getBoundingClientRect().bottom,
              ),
            };
          });
          if (seen.hidden.length || seen.log < 90 || seen.gap > 24)
            wrong.push(
              `${width}x${height}, slid ${slid}: ${JSON.stringify(seen)}`,
            );
          await page.screenshot({
            path: `${OUT}/39-keyboard-${width}-${slid}.png`,
            clip: { x: 0, y: slid, width, height: height - keys },
          });
        }
        await box.fill("coffee 5");
        await page.getByRole("button", { name: "Send" }).tap();
        await page.getByText("coffee 5", { exact: true }).waitFor();
        if (
          (await page.evaluate(() => document.activeElement?.id)) !==
          "tell-yuki"
        )
          wrong.push(`${width}x${height}: sending closes the keyboard`);
        await page.evaluate(() => window.keyboard(0));
        await page.waitForTimeout(200);
        const after = await page.getByRole("dialog").boundingBox();
        if (
          Math.abs(after.y - closed.y) > 1 ||
          Math.abs(after.height - closed.height) > 1
        )
          wrong.push(
            `${width}x${height}: the chat does not go back to its size`,
          );
        await context.close();
      }),
    );
    assert.deepEqual(wrong, []);
    await server.stop();
  },

  // Settings from every tab, the PIN, and the tour.
  async settings() {
    const server = await serve();
    const { page, context } = await open(server, "settings", {
      width: 320,
      height: 640,
      colorScheme: "dark",
    });
    for (const name of ["Dashboard", "History", "Money", "Today"]) {
      await tab(page, name);
      await settings(page);
      assert.ok(await fitsAcross(page), "Settings scrolls sideways at 320px");
      await closeSettings(page);
    }
    await settings(page);
    await page.getByRole("button", { name: "Credits" }).click();
    const credits = page.getByRole("dialog", { name: "Credits" });
    await credits.getByText("not made by, approved by").waitFor();
    // Every company whose logo is in the app is named beside it.
    for (const company of [
      "G-Xchange, Inc.",
      "Maya Philippines, Inc.",
      "GoTyme Bank Corporation",
    ]) {
      const row = credits.locator("li").filter({ hasText: company });
      assert.ok(
        await row.locator("img").evaluate((e) => e.naturalWidth > 0),
        `the logo beside ${company} shows`,
      );
    }
    for (const [name, words] of [
      ["@fontsource-variable", "SIL OPEN FONT LICENSE"],
      ["lucide-react", "ISC License"],
      ["react, react-dom, scheduler", "Meta Platforms"],
      ["dexie", "Apache License"],
      ["@radix-ui", "WorkOS"],
      ["tailwindcss", "Tailwind Labs"],
    ]) {
      const license = credits
        .locator("details")
        .filter({ has: page.locator("summary", { hasText: name }) })
        .first();
      await license.locator("summary").click();
      await license.getByText(words).first().waitFor();
    }
    assert.ok(await fitsAcross(page), "Credits scrolls sideways at 320px");
    assert.ok(
      await credits.evaluate((e) => e.scrollWidth <= e.clientWidth),
      "no license is wider than the page",
    );
    await credits.evaluate((e) => e.scrollTo(0, 0));
    await shot(page, "80-credits");
    await credits
      .getByRole("heading", { name: "Wallet logos" })
      .evaluate((e) => e.scrollIntoView());
    await shot(page, "81-credits-logos");
    await credits.getByRole("button", { name: "Close" }).click();
    await credits.waitFor({ state: "detached" });
    await closeSettings(page);
    const pin = async (title, digits) => {
      const pad = page.getByRole("dialog", { name: title, exact: true });
      await pad.waitFor();
      for (const d of digits)
        await pad.getByRole("button", { name: d, exact: true }).click();
    };
    const lock = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("yuki-lock")));
    await settings(page);
    await page.getByRole("button", { name: "Turn on" }).click();
    await pin("Choose a 6-digit PIN", "111111");
    await pin("Enter it again", "111111");
    await page.getByText("App lock is on").waitFor();
    if (await page.getByRole("button", { name: "Just use my PIN" }).count())
      await page.getByRole("button", { name: "Just use my PIN" }).click();
    // Stands in for a passkey, which this browser cannot make.
    await page.evaluate(() =>
      localStorage.setItem(
        "yuki-lock",
        JSON.stringify({
          ...JSON.parse(localStorage.getItem("yuki-lock")),
          credentialId: "AAAA",
        }),
      ),
    );
    const before = await lock();

    await page.getByRole("button", { name: "Change PIN" }).click();
    await pin("Enter your current PIN", "999999");
    await page.getByText("Wrong PIN. Try again.").waitFor();
    await pin("Enter your current PIN", "111111");
    await pin("Choose a new 6-digit PIN", "222222");
    await pin("Enter it again", "333333");
    await page.getByText("Those didn't match. Start again.").waitFor();
    assert.deepEqual(
      await lock(),
      before,
      "nothing changes until the new PIN is repeated",
    );
    await pin("Choose a new 6-digit PIN", "222222");
    await pin("Enter it again", "222222");
    await page.getByText("PIN changed").waitFor();
    const after = await lock();
    assert.notEqual(after.hash, before.hash);
    assert.equal(after.credentialId, "AAAA", "the phone unlock stays set up");
    await page.evaluate(() => {
      const { salt, hash } = JSON.parse(localStorage.getItem("yuki-lock"));
      localStorage.setItem("yuki-lock", JSON.stringify({ salt, hash }));
    });
    await page
      .getByRole("button", { name: "Change PIN" })
      .scrollIntoViewIfNeeded();
    await shot(page, "37-lock-on");

    await reopen(page);
    const unlock = async (digits) => {
      for (const d of digits)
        await page.getByRole("button", { name: d, exact: true }).click();
    };
    await unlock("111111");
    await page.getByText("Wrong PIN. Try again.").waitFor();
    await unlock("222222");
    await page.getByRole("navigation").waitFor();

    await settings(page);
    await page.getByRole("button", { name: "Watch Yuki's tour again" }).click();
    await page
      .getByRole("dialog", { name: "Let me show you around" })
      .getByRole("button", { name: "Skip" })
      .click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await tab(page, "Money"); // the app still takes taps afterwards
    await page.getByRole("heading", { name: "Money", exact: true }).waitFor();
    await context.close();
    await server.stop();
  },

  /** Yuki pops up from the wallet while the app opens, and never keeps anyone waiting behind it. */
  async opening() {
    const server = await serve();
    const { page, context } = await open(server, "opening", {
      firstOpen: true,
      watchOpening: true,
      serviceWorkers: "block",
    });
    const splash = page.locator("#opening");
    // Holds back the app's code. A file the page stopped asking for meanwhile no longer matters.
    const late = (until) => async (route) => {
      await until();
      await route.continue().catch(() => {});
    };
    const bars = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('meta[name="theme-color"]')].map(
          (meta) => meta.content,
        ),
      );
    // Noted by the page itself, so a slow machine cannot change the answer.
    await context.addInitScript(() => {
      let drawn;
      new MutationObserver((_, watcher) => {
        if (document.querySelector("#root main")) drawn ??= performance.now();
        const el = document.querySelector("#opening.out");
        if (!el) return;
        watcher.disconnect();
        const land = el
          .getAnimations({ subtree: true })
          .find((a) => a.animationName === "opening-land");
        window.playedFor = document.timeline.currentTime - land.startTime;
        window.keptWaiting = performance.now() - drawn;
      }).observe(document, {
        subtree: true,
        childList: true,
        attributeFilter: ["class"],
      });
      // Only for the tap: the animation stands still, so it cannot end by itself.
      if (!sessionStorage.getItem("hold-opening")) return;
      const later = window.setTimeout;
      window.setTimeout = (run, ms, ...rest) =>
        ms === 3500 ? 0 : later(run, ms, ...rest);
      const still = new CSSStyleSheet();
      still.replaceSync(
        "#opening * { animation-play-state: paused !important }",
      );
      document.adoptedStyleSheets = [still];
    });

    await reopen(page);
    const time = await page.evaluate(() => window.playedFor);
    assert.ok(time >= 2480, `it is seen to the end, but left at ${time}ms`);
    assert.deepEqual(await bars(), ["#f7f7f7", "#f7f7f7"]);
    await page.getByLabel("What should I call you?").waitFor();

    // A slow start: Yuki waits as long as the app needs.
    let release;
    const held = new Promise((r) => (release = r));
    await page.route(
      "**/assets/*.js",
      late(() => held),
    );
    await page.reload({ waitUntil: "commit" });
    await splash.waitFor();
    await page.waitForTimeout(3200);
    assert.equal(await page.locator("#opening:not(.out)").count(), 1);
    assert.deepEqual(
      await bars(),
      ["#23252c", "#23252c"],
      "the phone's status bar matches the animation",
    );
    await page.screenshot({ path: `${OUT}/50-opening.png` });
    release();
    await openingOver(page);
    const kept = await page.evaluate(() => window.keptWaiting);
    assert.ok(kept < 400, `it leaves once the app is there, not ${kept}ms on`);
    await page.unroute("**/assets/*.js");

    // A tap skips it, and does not reach the tour that has opened underneath.
    await giveNickname(page, "Kai");
    const tour = page.getByRole("dialog", { name: "Let me show you around" });
    await tour.waitFor();
    await page.evaluate(() => sessionStorage.setItem("hold-opening", "1"));
    await page.reload();
    await tour.waitFor();
    assert.equal(
      await page.locator("#opening:not(.out)").count(),
      1,
      "still playing when it is tapped",
    );
    await page.touchscreen.tap(195, 20);
    assert.equal(
      await page.locator("#opening:not(.out)").count(),
      0,
      "a tap skips it",
    );
    await openingOver(page);
    assert.ok(await tour.isVisible(), "the tap did not close the tour");
    await tour.getByRole("button", { name: "Skip" }).click();
    await page.evaluate(() => sessionStorage.removeItem("hold-opening"));

    // With the app lock, the phone's own prompt waits for the animation. The passkey is a stand-in.
    await context.addInitScript(() => {
      window.asked = [];
      CredentialsContainer.prototype.get = async () => {
        window.asked.push(!!document.querySelector("#opening:not(.out)"));
        return null;
      };
    });
    await page.evaluate(() =>
      localStorage.setItem(
        "yuki-lock",
        JSON.stringify({ salt: "AAAA", hash: "AAAA", credentialId: "AAAA" }),
      ),
    );
    await page.reload();
    await openingOver(page);
    await page.getByText("Yuki is keeping this locked").waitFor();
    await page.waitForFunction(() => window.asked.length > 0);
    assert.deepEqual(
      await page.evaluate(() => window.asked),
      [false],
      "asked once, after the animation",
    );
    await context.close();

    // Reduced motion: the still logo, briefly.
    const calm = await open(server, "opening", {
      watchOpening: true,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    let start;
    const calmHeld = new Promise((r) => (start = r));
    await calm.page.route(
      "**/assets/*.js",
      late(() => calmHeld),
    );
    await calm.page.reload({ waitUntil: "commit" });
    await calm.page.locator("#opening svg").waitFor();
    assert.equal(
      await calm.page.evaluate(
        () =>
          document.getElementById("opening").getAnimations({ subtree: true })
            .length,
      ),
      0,
      "nothing moves",
    );
    start();
    await openingOver(calm.page);
    await calm.context.close();

    // When the records cannot be read, the message must not stay hidden behind it.
    const broken = await open(server, "opening-broken", {
      watchOpening: true,
      serviceWorkers: "block",
      init: () => {
        IDBFactory.prototype.open = () => {
          throw new DOMException("blocked", "UnknownError");
        };
      },
    });
    await openingOver(broken.page);
    await broken.page
      .getByText("The app could not open your records")
      .waitFor();
    await broken.context.close();
    problems.splice(
      0,
      problems.length,
      ...problems.filter((p) => !p.startsWith("opening-broken:")),
    );
    await server.stop();
  },

  /** Light, dark or whatever the phone uses, kept after reopening and there before anything is drawn. */
  async theme() {
    const server = await serve();
    const { page, context } = await open(server, "theme", {
      width: 320,
      height: 640,
      colorScheme: "dark",
      serviceWorkers: "block",
    });
    const LIGHT = "rgb(247, 247, 247)",
      DARK = "rgb(13, 13, 13)";
    const looks = async (color, scheme, when) => {
      const seen = await page.evaluate(() => {
        const style = getComputedStyle(document.documentElement);
        return [
          style.backgroundColor,
          style.colorScheme,
          ...[...document.querySelectorAll('meta[name="theme-color"]')].map(
            (meta) => meta.content,
          ),
        ];
      });
      const bar = color === DARK ? "#0d0d0d" : "#f7f7f7";
      assert.deepEqual(seen, [color, scheme, bar, bar], when);
    };
    const choice = (name) =>
      page
        .getByRole("group", { name: "Appearance" })
        .getByRole("button", { name, exact: true });
    await looks(DARK, "dark", "follows a dark phone at first");
    await settings(page);
    assert.equal(await choice("System").getAttribute("aria-pressed"), "true");
    await choice("Light").click();
    await looks(LIGHT, "light", "light on a dark phone");
    assert.ok(await fitsAcross(page), "Settings scrolls sideways at 320px");
    await shot(page, "40-theme-light");

    // With the app's own code held back, only what runs before the first paint can set the theme.
    await page.route("**/assets/*.js", (route) => route.abort());
    await page.reload();
    assert.equal(
      await page.locator("#root > *").count(),
      0,
      "the app itself has not started",
    );
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).backgroundColor,
      ),
      LIGHT,
      "no dark flash while opening",
    );
    await page.unroute("**/assets/*.js");
    problems.splice(
      0,
      problems.length,
      ...problems.filter(
        (p) => !(p.startsWith("theme:") && p.includes("ERR_FAILED")),
      ),
    );
    await reopen(page);
    await page.getByRole("navigation").waitFor();
    await looks(LIGHT, "light", "light is kept");

    await settings(page);
    assert.equal(await choice("Light").getAttribute("aria-pressed"), "true");
    await page.emulateMedia({ colorScheme: "light" });
    await choice("Dark").click();
    await looks(DARK, "dark", "dark on a light phone");
    await shot(page, "41-theme-dark");
    await choice("System").click();
    await looks(LIGHT, "light", "back to the phone");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.locator("html[data-theme=dark]").waitFor();
    await looks(DARK, "dark", "changes along with the phone");
    await context.close();
    await server.stop();
  },

  /** Badges from streaks, and Yuki's outfits. */
  async badges() {
    const server = await serve();
    const { page, context } = await open(server, "badges", {
      date: "2026-01-11T09:00:00",
      width: 320,
      height: 640,
      colorScheme: "dark",
    });
    const days = (last, length) =>
      Array.from({ length }, (_, i) =>
        new Date(Date.parse(`${last}T00:00:00Z`) - i * 86_400_000)
          .toISOString()
          .slice(0, 10),
      ).map((date) => expense(`s${date}`, date, 1000));
    const card = page.getByRole("region", { name: "Streak badges" });
    const news = page.getByRole("region", { name: "New badge" });
    const outfit = (name) =>
      card.getByRole("button", { name: new RegExp(`wear the ${name} outfit`) });
    const worn = async (name) =>
      assert.equal(
        await outfit(name).getAttribute("aria-pressed"),
        "true",
        `Yuki wears ${name}`,
      );
    const yukiHas = (color) =>
      page.waitForFunction(
        (c) =>
          document
            .querySelector('[aria-label="Budget status"] .yk')
            ?.innerHTML.includes(c),
        color,
      );

    // Nothing earned, and an expense dated tomorrow does not help.
    await load(page, plan, days("2026-01-12", 3));
    assert.equal(await news.count(), 0);
    await tab(page, "Dashboard");
    assert.equal(
      await card.count(),
      0,
      "the badges are in Settings, not on the Dashboard",
    );
    await settings(page);
    await card.getByText("0 of 6").waitFor();
    await card.getByText("1 more day in a row for the next badge.").waitFor();
    assert.equal(
      await card.getByRole("button").count(),
      0,
      "there is nothing to choose yet",
    );
    await closeSettings(page);

    // Seven days in a row, reached today.
    await load(page, plan, days("2026-01-11", 7));
    await news
      .getByText("You earned the Street outfit. I'm wearing it now.")
      .waitFor();
    await yukiHas("#7a5cff");
    assert.ok(await fitsAcross(page), "Today scrolls sideways at 320px");
    await page.getByText("Backup imported").waitFor({ state: "detached" });
    await news
      .getByRole("button")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shot(page, "42-new-badge");
    await news.getByRole("button", { name: "See badges" }).click();
    await card.getByText("2 of 6").waitFor();
    await page.waitForTimeout(300);
    const top = (await card.boundingBox()).y;
    assert.ok(top >= 0 && top < 200, `the badges come into view, at ${top}`);
    assert.ok(await fitsAcross(page), "the badges scroll sideways at 320px");
    await worn("Street");
    await shot(page, "43-badges-dark");
    await closeSettings(page);

    // The streak on Today opens them too, while the settings button still opens Settings from the top.
    await page.getByRole("button", { name: /days in a row logged/ }).click();
    await page.waitForTimeout(300);
    assert.ok(
      (await card.boundingBox()).y < 200,
      "the streak opens Settings at the badges",
    );
    await closeSettings(page);
    await settings(page);
    await page.waitForTimeout(300);
    assert.ok(
      (await page.getByRole("heading", { name: "Settings" }).boundingBox()).y >=
        0,
      "Settings opens from the top",
    );

    // A choice lasts, also after reopening and on the lock screen.
    await outfit("Cozy").click();
    await worn("Cozy");
    await reopen(page);
    await yukiHas("#12a594");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("yuki-wearing")),
      "cozy",
    );
    await page.evaluate(() =>
      localStorage.setItem(
        "yuki-lock",
        JSON.stringify({ salt: "AAAA", hash: "AAAA" }),
      ),
    );
    await reopen(page);
    await page.getByText("Yuki is keeping this locked").waitFor();
    assert.ok(
      (await page.locator(".yk-alert").innerHTML()).includes("#12a594"),
      "the lock screen shows the outfit",
    );
    await shot(page, "44-badge-lock");
    await page.evaluate(() => localStorage.removeItem("yuki-lock"));

    // Ten days later nothing was logged: the badges stay, the card on Today does not.
    await page.clock.fastForward(10 * 86_400_000);
    await page.emulateMedia({ colorScheme: "light" });
    await reopen(page);
    await yukiHas("#12a594");
    assert.equal(await news.count(), 0, "the card is gone after its day");
    await settings(page);
    await card.getByText("Best streak: 7 days.").waitFor();
    await card.getByText("14 days in a row for the next badge.").waitFor();
    await worn("Cozy");
    await context.close();
    await server.stop();
  },

  /** Every outfit stays on screen and clear of the speech bubble while Yuki moves. On the real clock, which the movement needs. */
  async outfits() {
    const server = await serve();
    const { page, context } = await open(server, "outfits");
    await load(
      page,
      { ...plan, until: appDay() },
      Array.from({ length: 100 }, (_, i) => expense(`s${i}`, appDay(i), 1000)),
      [money("i", appDay(120), 1_000_000)],
    );
    const card = page.getByRole("region", { name: "Streak badges" });
    await settings(page);
    await card.getByText("You earned every badge!").waitFor();
    assert.equal(
      await card
        .getByRole("button", { name: /wear the Royal outfit/ })
        .getAttribute("aria-pressed"),
      "true",
      "the newest outfit is worn",
    );
    await card.scrollIntoViewIfNeeded();
    await shot(page, "45-badges-all");
    await closeSettings(page);
    await page.setViewportSize({ width: 320, height: 640 });
    for (const name of [
      "Cozy",
      "Street",
      "DJ",
      "Graduate",
      "Astronaut",
      "Royal",
      "cap",
    ]) {
      await settings(page);
      const button = card.getByRole("button", {
        name:
          name === "cap" ? "Orange cap" : new RegExp(`wear the ${name} outfit`),
      });
      await button.click();
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      await closeSettings(page);
      await bubbleShown(page);
      await page.waitForTimeout(500); // Yuki springs into place
      const gaps = [];
      for (let i = 0; i < 6; i++) {
        gaps.push(
          await page.evaluate(() => {
            const yuki = document.querySelector(
              '[aria-label="Budget status"] .yk',
            );
            const parts = [
              ".yk-forearm",
              ".yk-tail",
              ".yk-head",
              ".yk-hand",
              ".yk-body",
            ]
              .flatMap((s) => [...yuki.querySelectorAll(s)])
              .map((e) => e.getBoundingClientRect());
            const bubble = document
              .querySelector('[aria-label="Budget status"] [role=status]')
              .parentElement.getBoundingClientRect();
            return Math.min(
              Math.min(...parts.map((p) => p.left)),
              bubble.left - Math.max(...parts.map((p) => p.right)),
            );
          }),
        );
        await page.waitForTimeout(200);
      }
      assert.ok(
        Math.min(...gaps) >= 0,
        `${name} runs into something: ${Math.min(...gaps).toFixed(1)}px`,
      );
      await page
        .locator('[aria-label="Budget status"]')
        .screenshot({ path: `${OUT}/46-outfit-${name}.png` });
    }
    await context.close();
    await server.stop();
  },

  /** The longest date, the streak and the settings button share one row. */
  async longDate() {
    const server = await serve();
    const { page, context } = await open(server, "longDate", {
      date: "2026-09-30T09:00:00",
      width: 320,
      height: 640,
    });
    await load(
      page,
      { ...plan, until: "2026-10-09" },
      ["28", "29", "30"].map((d) => expense(d, `2026-09-${d}`, 1000)),
      [money("i", "2026-09-28", 100000)],
    );
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 640 });
      const date = page.getByRole("heading", {
        name: "Wednesday, September 30",
      });
      if (width >= 360)
        assert.ok(await onOneLine(date), `the longest date fits at ${width}px`);
      const heading = await date.boundingBox();
      const streak = await page
        .getByText("days in a row logged")
        .locator("..")
        .boundingBox();
      const button = await page
        .getByRole("button", { name: "Settings" })
        .boundingBox();
      assert.ok(
        streak.x + streak.width <= button.x &&
          heading.y >= streak.y + streak.height &&
          heading.y >= button.y + button.height,
        `Today's header overlaps at ${width}px`,
      );
      assert.ok(await fitsAcross(page), `Today scrolls sideways at ${width}px`);
      await shot(page, `38-long-date-${width}`);
    }
    await context.close();
    await server.stop();
  },

  /** Text that is only a little too wide gets smaller instead of breaking onto a second line. */
  async narrowPhone() {
    const server = await serve();
    const { page, context } = await open(server, "narrowPhone", {
      date: "2026-12-26T14:00:00",
      width: 360,
      height: 760,
      nickname: "James",
    });
    const date = page.getByRole("heading", { name: "Saturday, December 26" });
    const hello = page.getByText("Good afternoon, James!");
    for (const width of [360, 390, 360]) {
      await page.setViewportSize({ width, height: 760 });
      await bubbleShown(page);
      assert.ok(await onOneLine(date), `the date fits at ${width}px`);
      assert.ok(await onOneLine(hello), `the greeting fits at ${width}px`);
      const gap = await page.evaluate(
        () =>
          document
            .querySelector('[aria-label="Budget status"] [role=status]')
            .parentElement.getBoundingClientRect().top -
          document
            .querySelector("[aria-label=Settings]")
            .getBoundingClientRect().bottom,
      );
      assert.ok(gap >= 12, `the bubble is ${gap}px from the buttons`);
      assert.ok(await fitsAcross(page), `Today scrolls sideways at ${width}px`);
    }
    await shot(page, "41-narrow-phone");
    // Android colors the bar with its own buttons from the manifest, so it has to match the page.
    const manifest = JSON.parse(
      await readFile(join("dist", "manifest.webmanifest"), "utf8"),
    );
    assert.equal(manifest.theme_color, "#f7f7f7");
    await context.close();
    await server.stop();
  },

  async longNickname() {
    const server = await serve();
    const { page, context } = await open(server, "longNickname", {
      date: "2026-01-05T14:00:00",
      width: 320,
      height: 480,
      colorScheme: "dark",
      firstOpen: true,
    });
    await page
      .getByRole("button", { name: "That's me" })
      .scrollIntoViewIfNeeded();
    assert.ok(await fitsAcross(page), "the question scrolls sideways at 320px");
    await shot(page, "28-small-nickname");
    await giveNickname(page, "W".repeat(20));
    await page.getByRole("button", { name: "Skip" }).click();
    await page.getByText("Good afternoon, WWW").waitFor();
    await shot(page, "29-long-nickname");
    assert.ok(
      await fitsAcross(page),
      "a long nickname scrolls Today sideways at 320px",
    );
    const inside = await page.evaluate(() => {
      const bubble = document.querySelector(
        '[aria-label="Budget status"] [role=status]',
      ).parentElement;
      return (
        bubble.scrollWidth <= bubble.clientWidth &&
        bubble.getBoundingClientRect().right <=
          document.documentElement.clientWidth
      );
    });
    assert.ok(inside, "a long nickname wraps inside the bubble");
    await context.close();
    await server.stop();
  },

  async records() {
    const server = await serve();
    const { page, context } = await open(server, "records", {
      date: "2026-01-05T09:00:00",
    });
    await page.getByText("Add the money you have").waitFor();
    await page.getByText("Yuki", { exact: true }).waitFor();
    await shot(page, "1-first-open");
    await page.getByRole("button", { name: "Add money" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add money" })
      .click();
    await page.getByText("Enter an amount.").waitFor();
    await type(page, "1400");
    assert.equal(
      await picker(page.getByRole("dialog")).count(),
      0,
      "adding money never asks how long it should last",
    );
    await shot(page, "2-add-money");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add money" })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page
      .getByText("You have ₱1,400.00. Tell me how long it should last.")
      .waitFor();
    await shot(page, "2-choose-day");
    await picker(page).getByRole("button", { name: "7 days" }).click();
    await main(page, "₱200.00");

    await page.getByRole("button", { name: "Add expense" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add expense" })
      .click();
    await page.getByText("Choose a category.").waitFor();
    await type(page, "45.5");
    await page.getByRole("radio", { name: "Food" }).click();
    assert.equal(
      await page.getByText(/Enter an amount|Choose a category/).count(),
      0,
      "errors clear once fixed",
    );
    await page.getByLabel("Note (optional)").fill("<b>Lunch</b>");
    await shot(page, "3-add-expense");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add expense" })
      .dblclick();
    await main(page, "₱154.50");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(
      await page.getByRole("listitem").count(),
      1,
      "a double tap saves once",
    );
    await page.getByText("<b>Lunch</b>").waitFor();
    await add(page, "20", "Transport");
    await main(page, "₱134.50");
    await shot(page, "4-today");

    await page.getByRole("button", { name: /^Transport/ }).click();
    const amount = page.getByRole("dialog").getByLabel("Amount in pesos");
    assert.equal(await amount.inputValue(), "20");
    await amount.fill("30.25");
    await page.getByRole("button", { name: "Save changes" }).click();
    await main(page, "₱124.25");

    await page.getByRole("button", { name: /^Transport/ }).click();
    await page.getByRole("button", { name: "Delete expense" }).click();
    await shot(page, "5-confirm-delete");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await page.getByRole("button", { name: "Close" }).click();
    await main(page, "₱124.25");
    await page.getByRole("button", { name: /^Transport/ }).click();
    await page.getByRole("button", { name: "Delete expense" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await main(page, "₱154.50");
    await reopen(page);
    await main(page, "₱154.50");

    await settings(page);
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export" }).click(),
    ]);
    assert.equal(file.suggestedFilename(), "budget-backup-2026-01-05.json");
    const text = await readFile(await file.path(), "utf8");
    const exported = JSON.parse(text);
    assert.equal(exported.expenses.length, 1);
    assert.equal(exported.nickname, "Kai");
    assert.equal(exported.expenses[0].amount, 4550);
    assert.equal(exported.incomes[0].amount, 140000);
    assert.equal(exported.plan.until, "2026-01-11");

    for (const bad of [
      "not json",
      JSON.stringify({
        ...exported,
        expenses: [
          exported.expenses[0],
          { ...exported.expenses[0], id: "x", amount: 1.5 },
        ],
      }),
    ]) {
      await page.getByLabel("Backup file").setInputFiles({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from(bad),
      });
      await page.getByText("Nothing was imported").waitFor();
      assert.equal(await page.getByRole("alertdialog").count(), 0);
    }
    await closeSettings(page);
    await main(page, "₱154.50");
    await add(page, "99", "School");
    await main(page, "₱55.50");
    await settings(page);
    const good = {
      name: "good.json",
      mimeType: "application/json",
      buffer: Buffer.from(text),
    };
    await page.getByLabel("Backup file").setInputFiles(good);
    await shot(page, "6-confirm-import");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await closeSettings(page);
    await main(page, "₱55.50");
    await settings(page);
    await page.getByLabel("Backup file").setInputFiles(good);
    await replaceRecords(page);
    await closeSettings(page);
    await main(page, "₱154.50");
    await reopen(page);
    await main(page, "₱154.50");
    await context.close();
    await server.stop();
  },

  // Logging and asking by typing to Yuki.
  async chat() {
    const server = await serve();
    const { page, context } = await open(server, "chat", {
      date: "2026-01-05T09:00:00",
    });
    assert.equal(
      await page.getByRole("button", { name: /Tell Yuki/ }).count(),
      0,
      "money comes first",
    );
    await load(
      page,
      {
        ...plan,
        setAside: [{ id: "b", name: "Boarding house", amount: 20000 }],
      },
      [],
    );
    await main(page, "₱80.00");
    await page.getByRole("button", { name: /Tell Yuki/ }).click();
    assert.equal(
      await page.getByText("Can I afford this?").count(),
      0,
      "the chat answers this now",
    );
    const chat = page.getByRole("dialog"),
      log = chat.getByRole("log"),
      box = chat.getByLabel("Message to Yuki");
    const number = (text) =>
      chat.getByTestId("chat-number").filter({ hasText: text }).waitFor();
    const say = async (text) => {
      await box.fill(text);
      await page.keyboard.press("Enter");
    };
    const yuki = (look) => chat.locator(look).first().waitFor();
    await yuki(".yk-talking .yk-wave");
    await page.waitForFunction(
      () => document.activeElement?.id === "tell-yuki",
    );
    await box.fill("jeep");
    await yuki(".yk-typing .yk-listen");
    await say("jeep 26, <b>lunch</b> 20 gcash");
    await yuki(".yk-talking .yk-happy");
    await log.getByText("Logged both. ₱34.00 left today.").waitFor();
    await log.getByRole("button", { name: /<b>lunch<\/b>/i }).waitFor();
    await number("₱34.00");
    await say("can I buy shoes 450?");
    await log.getByText("You can, but it's over today's limit").waitFor();
    await yuki(".yk-alert");
    await number("₱34.00");
    await shot(page, "30-chat");
    await log
      .getByRole("button", { name: "I bought it, log ₱450.00" })
      .dblclick();
    await log
      .getByText(/Logged\. You're ₱416\.00 over today's limit/)
      .waitFor();
    assert.equal(
      await log.getByRole("button", { name: /^Shoes/ }).count(),
      1,
      "a double tap logs once",
    );
    await yuki(".yk-worried");
    assert.equal(
      await log.getByRole("button", { name: /I bought it/ }).count(),
      0,
    );
    await number("₱416.00");
    await shot(page, "31-chat-over");

    // Editing and deleting from the chat comes back to it.
    await log.getByRole("button", { name: /^Shoes/ }).click();
    await chat.getByRole("button", { name: "Delete expense" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    assert.equal(
      await chat.locator(".yk-wave").count(),
      0,
      "Yuki only waves when the chat is opened",
    );
    await log.getByText("Deleted", { exact: true }).waitFor();
    await number("₱34.00");

    // Never logged as spending: money coming in, moves, unclear prices.
    for (const [text, reply] of [
      ["got 500 from papa", "money you got"],
      ["transfer 50 cash to gcash", "Moving money"],
      ["2 coffee 90", "more than one number"],
      ["how much is left?", "You have ₱34.00 left today"],
      ["2 weeks", "go to the Money tab"],
    ]) {
      await say(text);
      await log.getByText(reply).waitFor();
      if (reply === "more than one number") await yuki(".yk-think");
    }
    await number("₱34.00");
    await say("can I buy gum 5?");
    await yuki(".yk-love");
    await chat.locator(".yk-love").waitFor({ state: "detached" }); // and then rests again

    // A bill already set aside is paid from there, so the daily amount does not move.
    await say("boarding 200 gcash");
    await log.getByRole("button", { name: "Pay Boarding house" }).click();
    assert.equal(await chat.getByLabel("Amount in pesos").inputValue(), "200");
    assert.ok(await chat.getByRole("radio", { name: "Boarding" }).isChecked());
    assert.ok(await chat.getByRole("radio", { name: "GCash" }).isChecked());
    await chat.getByRole("button", { name: "Mark as paid" }).click();
    await log.waitFor();
    await log
      .getByRole("button", { name: "Pay Boarding house" })
      .waitFor({ state: "detached" });
    await shot(page, "32-chat-bill");
    await page.getByRole("button", { name: "Close" }).click();
    await chat.waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("listitem").count(), 3);
    await page.getByRole("button", { name: /Tell Yuki/ }).click();
    await log.getByText("Logged both. ₱34.00 left today.").waitFor(); // the conversation is still there
    await say("yesterday snacks 5");
    await log.getByRole("button", { name: /Snacks.*Jan 4, 2026/ }).waitFor();
    await say("how much did I spend today");
    await log.getByText("You spent ₱246.00 today.").waitFor();
    await page.getByRole("button", { name: "Close" }).click();
    for (const name of ["Dashboard", "History", "Money"]) {
      await tab(page, name);
      await page.getByRole("button", { name: /Tell Yuki/ }).waitFor();
    }
    await shot(page, "34-chat-bar");
    // The end of the longest tab is not hidden behind the bar.
    const clear = await page.evaluate(() => {
      scrollTo(0, document.body.scrollHeight);
      const bar = document
        .querySelector('[aria-label^="Tell Yuki"]')
        .getBoundingClientRect();
      const last = [...document.querySelectorAll("main button")]
        .filter((b) => b.offsetParent)
        .at(-1)
        .getBoundingClientRect();
      return bar.top - last.bottom;
    });
    assert.ok(
      clear >= 0,
      `the chat button covers the last button by ${-clear}px`,
    );
    await context.close();

    // Voice typing, with a stand-in for the phone's speech service.
    const voice = await open(server, "chat-voice", {
      date: "2026-01-05T09:00:00",
      init: () => {
        window.said = [];
        window.SpeechRecognition = window.webkitSpeechRecognition = class {
          start() {
            window.said.push(this.lang);
            window.speech = this;
            setTimeout(() => this.onstart?.());
          }
          stop() {
            setTimeout(() => this.onend?.());
          }
          abort() {
            window.aborted = true;
            this.stop();
          }
          hear(...texts) {
            this.onresult({
              results: texts.map((transcript) => [{ transcript }]),
            });
          }
          fail(error) {
            this.onerror({ error });
            this.onend();
          }
        };
      },
    });
    await load(voice.page, plan, []);
    await voice.page.getByRole("button", { name: /Tell Yuki/ }).click();
    const heard = voice.page.getByRole("dialog"),
      speak = heard.getByRole("button", { name: "Speak" }),
      typed = heard.getByLabel("Message to Yuki");
    await speak.click();
    await heard.locator(".yk-listen").waitFor();
    assert.equal(await heard.locator(".yk-typing").count(), 0);
    await voice.page.evaluate(() =>
      window.speech.fail("language-not-supported"),
    );
    assert.deepEqual(await voice.page.evaluate(() => window.said), [
      "en-PH",
      "en-US",
    ]);
    await voice.page.evaluate(() => window.speech.hear("jeep twenty"));
    await voice.page.evaluate(() =>
      window.speech.hear("jeep twenty six", "lunch 30"),
    );
    await shot(voice.page, "35-chat-listening");
    await heard.getByRole("button", { name: "Stop listening" }).click();
    assert.equal(await typed.inputValue(), "jeep twenty six lunch 30");
    assert.equal(
      await heard.getByText(/Logged/).count(),
      0,
      "nothing is logged until it is sent",
    );
    await heard.getByRole("button", { name: "Send" }).click();
    await heard.getByText("Logged both. ₱44.00 left today.").waitFor();
    for (const [error, reply] of [
      ["no-speech", "didn't hear"],
      ["not-allowed", "Allow it in"],
      ["service-not-allowed", "isn't available here"],
    ]) {
      await speak.click();
      await voice.page.evaluate((e) => window.speech.fail(e), error);
      await heard.getByText(reply).waitFor();
    }
    await speak.click();
    await voice.page.evaluate(() => {
      window.aborted = false;
    });
    await heard.getByRole("button", { name: "Close" }).click();
    await voice.page.waitForFunction(() => window.aborted); // closing turns the microphone off
    await voice.context.close();

    // Small phone, dark, largest text users pick: nothing wider than the screen, the box stays in view.
    const small = await open(server, "chat-small", {
      date: "2026-01-05T09:00:00",
      width: 320,
      height: 480,
      colorScheme: "dark",
    });
    await load(
      small.page,
      plan,
      [
        expense("a", "2026-01-04", 2600, "Transport", "Jeep"),
        expense("c", "2026-01-03", 2600, "Transport", "Jeep"),
      ],
      [money("i", "2026-01-01", 123456789)],
    );
    await small.page.getByRole("button", { name: /Tell Yuki/ }).click();
    await small.page
      .getByRole("dialog")
      .getByRole("button", { name: /^Jeep ₱26/ })
      .click();
    await small.page.getByText(/^Logged\./).waitFor();
    await small.page
      .getByLabel("Message to Yuki")
      .fill(
        "can I buy a very long thing with a name that keeps going on 1,234,567?",
      );
    await small.page.getByRole("button", { name: "Send" }).click();
    await small.page.getByText(/short, without touching/).waitFor();
    await shot(small.page, "33-chat-small");
    const fit = await small.page.evaluate(() => {
      const d = document.querySelector("[role=dialog]"),
        b = document.getElementById("tell-yuki").getBoundingClientRect();
      return {
        wide: d.scrollWidth - d.clientWidth,
        bottom: innerHeight - b.bottom,
        tall: d.scrollHeight - d.clientHeight,
      };
    });
    assert.ok(
      fit.wide <= 0 && fit.bottom >= 0 && fit.tall <= 0,
      JSON.stringify(fit),
    );
    await small.context.close();
    await server.stop();
  },

  // Yuki's tip on Dashboard, History and Money, only when there is something to say.
  async tips() {
    const server = await serve();
    const sizes = [
      [390, 844],
      [320, 568],
    ];
    await Promise.all(
      sizes.map(async ([width, height]) => {
        const { page, context } = await open(server, `tips-${width}`, {
          date: "2026-01-05T09:00:00",
          width,
          height,
        });
        const tip = page.getByLabel("Yuki's tip");
        await tab(page, "Dashboard");
        await page.locator(".yk-asleep").waitFor();
        assert.equal(await tip.count(), 0, "no tip without records");

        await load(page, plan, []);
        await tab(page, "Dashboard");
        await tip.getByText("Log what you buy").waitFor();
        assert.equal(await page.locator("main .yk").count(), 1, "one Yuki");
        await load(
          page,
          {
            ...plan,
            setAside: [
              {
                id: "b",
                name: "A bill with quite a long name",
                amount: 20000,
                due: "2026-01-06",
              },
            ],
          },
          [
            expense("a", "2026-01-05", 2600, "Transport", "Jeep"),
            expense("s", "2026-01-04", 60000, "Personal", "Shoes"),
          ],
        );
        for (const [name, text] of [
          ["Dashboard", "Let's slow down"],
          ["Money", "due tomorrow"],
        ]) {
          await tab(page, name);
          await tip.getByText(text).waitFor();
          await shot(page, `60-tip-${name.toLowerCase()}-${width}`);
          const fit = await page.evaluate(() => {
            const bubble = document
              .querySelector('[aria-label="Yuki\'s tip"] p')
              .parentElement.getBoundingClientRect();
            const button = document
              .querySelector('[aria-label="Settings"]')
              .getBoundingClientRect();
            return {
              clear: bubble.top - button.bottom,
              wide:
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            };
          });
          assert.ok(
            fit.clear >= 0 && fit.wide <= 0,
            `${name} at ${width}px: ${JSON.stringify(fit)}`,
          );
        }
        await tab(page, "History");
        const search = page.getByLabel("Search expenses");
        const top = async () => (await search.boundingBox()).y;
        const before = await top();
        assert.equal(await tip.count(), 0, "nothing to say about a full list");
        await search.fill("pizza");
        await tip.getByText("I can't find that").waitFor();
        assert.equal(await top(), before, "the search box stays in place");
        await shot(page, `60-tip-history-${width}`);
        await search.fill("jeep");
        await tip.waitFor({ state: "detached" });

        await load(page, plan, [expense("a", "2026-01-05", 2600)]);
        for (const name of ["Dashboard", "Money", "History"]) {
          await tab(page, name);
          await page.getByRole("heading", { name, exact: true }).waitFor();
          assert.equal(
            await page.locator("main .yk").count(),
            0,
            `${name} is quiet when all is well`,
          );
        }
        await context.close();
      }),
    );
    await server.stop();
  },

  // Money that comes in two gives, on days nobody knows in advance.
  async gives() {
    const server = await serve();
    const { page, context } = await open(server, "gives", {
      date: "2026-01-05T09:00:00",
    });
    await addMoney(page, "500", "1st give");
    await tab(page, "Money");
    const box = (name) =>
      page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name }) });
    await page.getByLabel("Still waiting for: name").fill("2nd give");
    await tab(page, "Today");
    await tab(page, "Money");
    assert.equal(
      await page.getByLabel("Still waiting for: name").inputValue(),
      "2nd give",
      "half-typed entries survive a tab switch",
    );
    await page.getByLabel("Still waiting for: amount").fill("500");
    await page
      .getByRole("button", { name: "Add to still waiting for" })
      .click();
    await box("Still waiting for").getByText("₱500.00").waitFor();
    await page
      .getByRole("group", { name: "How long" })
      .getByRole("button", { name: "14 days" })
      .click();
    await page.getByText("Set to last until").waitFor();
    await tab(page, "Today");
    await main(page, "₱35.71"); // 500 over 14 days, without the 2nd give
    await page
      .getByText("Still waiting for ₱500.00. Not counted yet.")
      .waitFor();

    await page.clock.setSystemTime(new Date("2026-01-08T09:00:00+08:00"));
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await page.getByRole("heading", { name: "Thursday, January 8" }).waitFor();
    await tab(page, "Money");
    await page.getByRole("button", { name: "Arrived: 2nd give" }).click();
    assert.equal(
      await page.getByRole("dialog").getByLabel("Amount in pesos").inputValue(),
      "500",
    );
    assert.equal(
      await picker(page.getByRole("dialog")).count(),
      0,
      "money that arrived does not ask either",
    );
    await page.getByText("About ₱90.90 a day until Jan 18, 2026").waitFor(); // 1000 over 11 days
    await shot(page, "2-arrived");
    await finishMoney(page, "");
    await page
      .getByRole("button", { name: "Arrived: 2nd give" })
      .waitFor({ state: "detached" });
    await page.getByLabel("Bills to set aside: name").fill("Boarding");
    await page.getByLabel("Bills to set aside: amount").fill("340");
    await page
      .getByRole("button", { name: "Add to bills to set aside" })
      .click();
    await box("Bills to set aside").getByText("₱340.00").waitFor();
    await page.getByLabel("Savings in pesos").fill("110");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByText("Savings updated").last().waitFor();
    await page.waitForFunction(
      () => !document.querySelector(".z-\\[60\\] > div"),
    );
    await page.screenshot({ path: `${OUT}/17-money.png`, fullPage: true });
    await tab(page, "Today");
    await main(page, "₱50.00"); // (1000 - 340 - 110) over the 11 days to Jan 18

    await tab(page, "Money");
    await page.getByRole("button", { name: "Paid: Boarding" }).click();
    await page
      .getByRole("dialog")
      .getByRole("radio", { name: "Boarding" })
      .click();
    await page.getByRole("button", { name: "Mark as paid" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(
      await page.getByRole("button", { name: "Paid: Boarding" }).count(),
      0,
    );
    await tab(page, "Today");
    await page.getByText("₱550.00").waitFor(); // money left is the same as before paying

    await tab(page, "Money");
    await box("Money you got")
      .getByRole("button", { name: /1st give/ })
      .click();
    await page.getByRole("dialog").getByLabel("Amount in pesos").fill("600");
    await page.getByRole("button", { name: "Save changes" }).click();
    await box("Money you got").getByText("+₱600.00").waitFor();
    await box("Money you got")
      .getByRole("button", { name: /1st give/ })
      .click();
    await page.getByRole("button", { name: "Delete money" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await box("Money you got")
      .getByText("+₱600.00")
      .waitFor({ state: "detached" });
    await context.close();
    await server.stop();
  },

  /** Bills with a due day: added and changed on the Money tab, and listed on Today. */
  async due() {
    const server = await serve();
    const { page, context } = await open(server, "due", {
      date: "2026-01-05T09:00:00",
    });
    await load(page, { ...plan, savings: 10000 }, []);
    await main(page, "₱90.00"); // (1000 - 100) over 10 days
    const card = page.getByRole("region", { name: "Coming up" });
    assert.equal(await card.count(), 0, "no card without dated bills");

    const bills = page.locator("#bills");
    const addBill = async (name, amount, due) => {
      await page.getByLabel("Bills to set aside: name").fill(name);
      await page.getByLabel("Bills to set aside: amount").fill(amount);
      if (due) await page.getByLabel("Due (optional)").fill(due);
      await page
        .getByRole("button", { name: "Add to bills to set aside" })
        .click();
      await bills.getByRole("button", { name: `Paid: ${name}` }).waitFor();
    };
    await tab(page, "Money");
    await addBill("Boarding", "300");
    assert.equal(await page.getByLabel("Due (optional)").inputValue(), "");
    await tab(page, "Today");
    await main(page, "₱60.00"); // 100 saved and 300 held
    assert.equal(await card.count(), 0, "a bill without a day is not listed");

    // Setting a day later never changes what can be spent.
    await tab(page, "Money");
    const sheet = page.getByRole("dialog");
    const closed = () => sheet.waitFor({ state: "hidden" });
    await bills
      .getByRole("button", { name: "Add due date to Boarding" })
      .click();
    await sheet.getByRole("button", { name: "Save" }).click();
    await sheet.getByText("Choose a valid date.").waitFor();
    await sheet.getByLabel("When is Boarding due?").fill("2026-01-07");
    await shot(page, "60-due-sheet");
    await sheet.getByRole("button", { name: "Save" }).click();
    await closed();
    await bills.getByText("Jan 7, 2 days left").waitFor();
    await tab(page, "Today");
    await main(page, "₱60.00");
    await card.getByText("₱300.00 set aside").waitFor();

    await tab(page, "Money");
    await addBill("Load", "50", "2026-01-04");
    await bills.getByText("Jan 4, 1 day overdue").waitFor();
    await tab(page, "Today");
    await main(page, "₱55.00");
    const names = () =>
      card
        .getByRole("listitem")
        .evaluateAll((list) =>
          list.map((li) => li.querySelector(".truncate").textContent),
        );
    assert.deepEqual(await names(), ["Load", "Boarding"], "earliest first");
    await card.getByText("₱350.00 set aside").waitFor();
    await card.scrollIntoViewIfNeeded();
    await shot(page, "61-due-today");

    // The words follow the day while the app stays open.
    await page.clock.setSystemTime(new Date("2026-01-06T09:00:00+08:00"));
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await card.getByText("Due tomorrow").waitFor();
    await card.getByText("2 days overdue").waitFor();

    await card.getByRole("button", { name: /Load/ }).click();
    await sheet.getByRole("radio", { name: "Load/Data" }).click();
    await sheet.getByRole("button", { name: "Mark as paid" }).click();
    await closed();
    await card.getByText("₱300.00 set aside").waitFor();
    assert.deepEqual(await names(), ["Boarding"], "a paid bill leaves");

    await reopen(page);
    await tab(page, "Money");
    await bills
      .getByRole("button", { name: /Change when Boarding is due/ })
      .click();
    assert.equal(
      await sheet.getByLabel("When is Boarding due?").inputValue(),
      "2026-01-07",
      "the day is kept",
    );
    await sheet.getByRole("button", { name: "Remove due date" }).click();
    await closed();
    await bills
      .getByRole("button", { name: "Add due date to Boarding" })
      .waitFor();
    await tab(page, "Today");
    assert.equal(await card.count(), 0, "the card goes with the last day");

    // Many bills, long names and huge amounts on the smallest phone.
    await page.setViewportSize({ width: 320, height: 640 });
    await load(
      page,
      {
        ...plan,
        setAside: [
          ["a", "Boarding house rent and utilities", 123456789, "2026-01-08"],
          ["b", "Load", 5000, "2026-01-02"],
          ["c", "School fees", 250000, "2026-01-20"],
          ["d", "Contribution", 10000, "2026-02-01"],
        ].map(([id, name, amount, due]) => ({ id, name, amount, due })),
      },
      [],
      [money("i", "2026-01-05", 200_000_000)],
    );
    assert.equal(await card.getByRole("listitem").count(), 3);
    assert.ok(await fitsAcross(page), "Today scrolls sideways at 320px");
    await card.scrollIntoViewIfNeeded();
    await shot(page, "62-due-small");
    await page.emulateMedia({ colorScheme: "dark" });
    await shot(page, "63-due-dark");
    await card.getByRole("button", { name: "See all 4 bills" }).click();
    await bills.waitFor();
    await page.waitForTimeout(500);
    const top = await bills.evaluate((e) => e.getBoundingClientRect().top);
    assert.ok(top >= 0 && top < 200, `the bills are at ${top}px`);
    assert.ok(await fitsAcross(page), "Money scrolls sideways at 320px");
    await shot(page, "64-due-money-small");
    await context.close();
    await server.stop();
  },

  /** Each wallet is a white or black card with its logo, and any balance stays readable inside it. */
  async walletCards() {
    const server = await serve();
    const { page, context } = await open(server, "walletCards", {
      date: "2026-01-05T09:00:00",
    });
    // The backup these checks load counts everything as cash, so the other wallets are filled by hand.
    // Spending more than there was takes Cash below zero.
    await load(
      page,
      plan,
      [expense("e", "2026-01-05", 987_654_321)],
      [money("i", "2026-01-05", 124_550)],
    );
    await tab(page, "Money");
    const cards = page.locator("[data-wallet]");
    const sheet = page.getByRole("dialog");
    const fill = async (wallet, digits) => {
      await page.locator(`[data-wallet=${wallet}]`).click();
      await sheet.getByText(`How much is in ${wallet}?`).waitFor();
      await type(page, digits);
      await sheet.getByRole("button", { name: "Update balance" }).click();
      await sheet.waitFor({ state: "hidden" });
    };
    await fill("GCash", "850");
    await fill("Maya", "9999999.99");
    await page.locator("[data-wallet=Cash]").getByText("Below zero").waitFor();
    assert.equal(
      await cards.getByText("Below zero", { exact: true }).count(),
      1,
    );

    for (const wallet of ["Cash", "GCash", "Maya", "GoTyme"])
      await page
        .locator(`[data-wallet=${wallet}]`)
        .and(page.getByRole("button", { name: new RegExp(`^${wallet}\\b.*₱`) }))
        .waitFor();
    const colors = () =>
      cards.evaluateAll((list) => [
        ...new Set(
          list.map((card) => {
            const { backgroundColor, color } = getComputedStyle(card);
            return `${color} on ${backgroundColor}`;
          }),
        ),
      ]);
    assert.deepEqual(await colors(), ["rgb(26, 26, 26) on rgb(255, 255, 255)"]);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, "65-wallet-cards");
    for (const [width, scheme] of [
      [320, "light"],
      [390, "dark"],
    ]) {
      await page.setViewportSize({ width, height: 700 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.waitForTimeout(200);
      await shot(page, `66-wallet-cards-${width}`);
      if (scheme === "dark")
        assert.deepEqual(await colors(), [
          "rgb(242, 242, 242) on rgb(0, 0, 0)",
        ]);
      const outside = await cards.evaluateAll((list) =>
        list.flatMap((card) => {
          const box = card.getBoundingClientRect();
          // Only what holds text. A picture has none to measure.
          return [...card.querySelectorAll("*")]
            .filter((e) => e.textContent.trim())
            .filter((e) => {
              const text = document.createRange();
              text.selectNodeContents(e);
              const { left, right, bottom } = text.getBoundingClientRect();
              return (
                left < box.left || right > box.right - 6 || bottom > box.bottom
              );
            })
            .map((e) => e.textContent);
        }),
      );
      assert.deepEqual(outside, [], `text leaves its card at ${width}px`);
      assert.ok(await fitsAcross(page), `Money scrolls sideways at ${width}px`);
    }
    await context.close();
    await server.stop();
  },

  /** The bar and the round buttons are glass. Their icons and names stay readable over the most colorful parts of the app. */
  async glass() {
    const server = await serve();
    const light = ([r, g, b]) => {
      const [x, y, z] = [r, g, b]
        .map((c) => c / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * x + 0.7152 * y + 0.0722 * z;
    };
    const look = async (scheme) => {
      // Short enough for the wallet cards to pass under the bar.
      const { page, context } = await open(server, `glass-${scheme}`, {
        date: "2026-01-05T09:00:00",
        height: 460,
        colorScheme: scheme,
      });
      await load(page, plan, [
        expense("a", "2026-01-05", 5000),
        expense("b", "2026-01-05", 4000, "Transport"),
        expense("c", "2026-01-05", 3000, "Boarding"),
      ]);
      await tab(page, "Money");
      await page.waitForTimeout(3500); // the message about the backup is gone
      assert.equal(
        await page.evaluate(
          () =>
            [...document.querySelectorAll("*")].filter(
              (e) =>
                getComputedStyle(e).backdropFilter.includes("blur") &&
                !e.parentElement.closest(".glass"),
            ).length,
        ),
        3,
        "the bar, the chat button and Settings are glass, and none is inside another",
      );
      const worst = { icon: { ratio: 99 }, name: { ratio: 99 } };
      /** Compares every icon and name on the glass with each point of what is behind it. */
      const measure = async (where) => {
        const parts = await page
          .locator(
            '[data-bar] nav:not([inert]) button, [data-bar] button[aria-label^="Tell Yuki"], [aria-label="Show the tabs"], [aria-label="Settings"]',
          )
          .evaluateAll((list) =>
            list.flatMap((button) => {
              const place = (what, of, wears = of) => {
                const color = getComputedStyle(wears)
                  .color.match(/\d+/g)
                  .map(Number);
                const { x, y, width, height } = of.getBoundingClientRect();
                return { what, color, x, y, width, height };
              };
              const found = [place("icon", button.querySelector("svg"))];
              const name = [...button.childNodes].find((n) => n.nodeType === 3);
              if (name) {
                const text = document.createRange();
                text.selectNodeContents(name);
                found.push(place("name", text, button));
              }
              return found;
            }),
          );
        // What is behind them, without the icons and names themselves.
        const image = await page.screenshot({
          style:
            "[data-bar] button, [data-bar] button *, [aria-label=Settings] { color: transparent !important }",
        });
        for (const { what, color, ...box } of parts) {
          const { data, info } = await sharp(image)
            .extract({
              left: Math.round(box.x * 2),
              top: Math.round(box.y * 2),
              width: Math.round(box.width * 2),
              height: Math.round(box.height * 2),
            })
            .raw()
            .toBuffer({ resolveWithObject: true });
          for (let i = 0; i < data.length; i += info.channels) {
            const [a, b] = [light(color), light(data.subarray(i, i + 3))];
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            if (ratio < worst[what].ratio) worst[what] = { ratio, where };
          }
        }
        return parts.filter(({ what }) => what === "name").length;
      };
      for (const [name, scroll] of [
        ...[0, 40, 80, 120, 700].map((y) => ["Money", y]),
        ...[0, 200, 420].map((y) => ["Dashboard", y]),
        ...[0, 60, 260, 340, 420].map((y) => ["Today", y]),
      ]) {
        await tab(page, name);
        await page.evaluate((y) => window.scrollTo(0, y), scroll);
        await page.waitForTimeout(150);
        await showTabs(page);
        await page.waitForTimeout(450); // the page and the highlight have stopped
        assert.equal(await measure(`${name} at ${scroll}px`), 4, "four names");
        if (name === "Money" && scroll === 40)
          await shot(page, `71-glass-${scheme}`);
      }
      // The small bar, over the wallet cards and over the ring.
      for (const [name, from, to] of [
        ["Money", 40, 200],
        ["Today", 260, 460],
      ]) {
        await tab(page, name);
        await page.evaluate((y) => window.scrollTo(0, y), from);
        await page.waitForTimeout(600);
        for (let y = from + 40; y <= to; y += 40) {
          await page.evaluate((y) => window.scrollTo(0, y), y);
          await page.getByRole("button", { name: "Show the tabs" }).waitFor();
          await page.waitForTimeout(450);
          assert.equal(await measure(`${name} at ${y}px, small bar`), 0);
        }
      }
      await context.close();
      return worst;
    };
    const schemes = ["light", "dark"];
    const results = await Promise.all(schemes.map(look));
    results.forEach((worst, i) => {
      for (const what of ["icon", "name"])
        console.log(
          `      weakest ${what} on the glass, ${schemes[i]}: ${worst[what].ratio.toFixed(2)} on ${worst[what].where}`,
        );
    });
    results.forEach((worst, i) => {
      assert.ok(worst.icon.ratio >= 3, `icons are readable in ${schemes[i]}`);
      assert.ok(worst.name.ratio >= 4.5, `names are readable in ${schemes[i]}`);
    });
    await server.stop();
  },

  /** The app is black, white and grey, with orange. Other colors are only on what they say something about: wallets, money coming in,
   *  the parts of all the money, and what is wrong. */
  async monochrome() {
    const server = await serve();
    const { page, context } = await open(server, "monochrome", {
      date: "2026-01-05T09:00:00",
    });
    const categories = [
      ...["Food", "Transport", "School", "Load/Data"],
      ...["Boarding", "Personal", "Other"],
    ];
    await load(
      page,
      {
        ...plan,
        savings: 5000,
        setAside: [
          { id: "a", name: "Boarding", amount: 20000, due: "2026-01-08" },
          { id: "b", name: "Load", amount: 5000, due: "2026-01-02" },
        ],
      },
      categories.map((c, i) =>
        expense(`e${i}`, "2026-01-05", 100 * (i + 1), c),
      ),
    );
    const colorful = () =>
      page.evaluate(() => {
        const pen = Object.assign(document.createElement("canvas"), {
          width: 1,
          height: 1,
        }).getContext("2d", { willReadFrequently: true });
        const found = new Set();
        for (const e of document.querySelectorAll("body *")) {
          if (
            e.closest(".yk, [data-color], .text-good") ||
            !e.checkVisibility()
          )
            continue;
          const style = getComputedStyle(e);
          for (const part of ["color", "backgroundColor"]) {
            pen.clearRect(0, 0, 1, 1);
            pen.fillStyle = style[part];
            pen.fillRect(0, 0, 1, 1);
            const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
            const most = Math.max(r, g, b),
              range = most - Math.min(r, g, b);
            if (a < 20 || range <= 8) continue;
            // Orange and red both have red as the strongest part, and no more blue than a warning's pink.
            const warm = r === most && g + 25 >= b;
            if (!warm) found.add(`${part} ${r},${g},${b} on ${e.tagName}`);
          }
        }
        return [...found];
      });
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const name of ["Today", "Dashboard", "History", "Money"]) {
        await tab(page, name);
        await page.waitForTimeout(400);
        assert.deepEqual(await colorful(), [], `${name} in ${scheme}`);
        await page.screenshot({
          path: `${OUT}/72-mono-${scheme}-${name}.png`,
        });
      }
      await page.getByRole("button", { name: "Add expense" }).click();
      const sheet = page.getByRole("dialog");
      await sheet.getByRole("radio", { name: "School" }).click();
      await page.waitForTimeout(400);
      assert.deepEqual(await colorful(), [], `Add expense in ${scheme}`);
      await page.screenshot({ path: `${OUT}/72-mono-${scheme}-Add.png` });
      await sheet.getByRole("button", { name: "Close" }).click();
      await sheet.waitFor({ state: "hidden" });
    }
    await context.close();
    await server.stop();
  },

  /** Today's layout, and the bar that shrinks while reading down. */
  async home() {
    const server = await serve();
    const { page, context } = await open(server, "home", {
      date: "2026-01-20T19:00:00",
      width: 393,
      height: 852,
    });
    await load(
      page,
      { ...plan, until: "2026-01-29" },
      [
        expense("a", "2026-01-20", 4500, "Food", "Lunch"),
        expense("b", "2026-01-19", 3000, "Transport"),
        expense("c", "2026-01-18", 2500, "School"),
        expense("d", "2026-01-02", 10000, "Personal"),
      ],
      [money("i", "2026-01-01", 200000), money("j", "2026-01-18", 50000)],
    );
    await page.getByText("Good evening, Kai!", { exact: true }).waitFor();
    await page.getByText("Left for 10 days, until Jan 29").waitFor();
    await page.waitForTimeout(3500); // the message about the backup is gone

    const pill = page.locator("[data-pill]");
    const add = page.getByRole("button", { name: "Add expense" });
    /** Their places once they have stopped changing size. Asking for the animations also finds one that is about to start, which
     *  two equal measurements would miss on a busy computer. */
    const settled = async () => {
      await page.waitForFunction(
        () =>
          !document
            .querySelector("[data-bar]")
            .getAnimations({ subtree: true })
            .some((a) => a instanceof CSSTransition),
      );
      return [await pill.boundingBox(), await add.boundingBox()];
    };
    let [bar, plus] = await settled();
    assert.deepEqual(
      [bar.x, bar.height, 852 - bar.y - bar.height],
      [20, 56, 20],
      "the bar's place and size",
    );
    assert.deepEqual([plus.width, plus.height], [56, 56]);
    assert.ok(Math.abs(plus.x - bar.x - bar.width - 8) < 1, "a gap of 8");
    assert.ok(Math.abs(plus.x + plus.width - 373) < 1, "the same side margin");
    await shot(page, "73-home-light");

    // Reading down shrinks the bar; scrolling up a little or tapping it brings the tabs back.
    const small = page.getByRole("button", { name: "Show the tabs" });
    const scroll = (by) => page.mouse.wheel(0, by);
    await page.mouse.move(200, 400);
    await scroll(200);
    await small.waitFor();
    [bar, plus] = await settled();
    assert.deepEqual(
      [bar.width, bar.height, plus.width, plus.height],
      [48, 48, 48, 48],
    );
    await shot(page, "74-home-small-bar");
    await scroll(-60);
    await small.waitFor({ state: "detached" });
    await scroll(60);
    await small.click();
    await small.waitFor({ state: "detached" });
    [bar] = await settled();
    assert.equal(bar.height, 56);
    await scroll(80);
    await small.waitFor();
    await add.click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Close" })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.evaluate(() => window.scrollTo(0, 0));
    await small.waitFor({ state: "detached" });

    // An iPhone lets the page go past its end and springs back. That is not scrolling up. (Pretended: this browser never does it.)
    await page.waitForTimeout(600);
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await small.waitFor();
    await page.evaluate(async () => {
      const end = window.scrollY;
      for (const past of [40, 80, 40, 0]) {
        Object.defineProperty(window, "scrollY", {
          configurable: true,
          value: end + past,
        });
        window.dispatchEvent(new Event("scroll"));
        await new Promise((r) => setTimeout(r, 50));
      }
      delete window.scrollY;
    });
    await page.waitForTimeout(200);
    assert.equal(await small.count(), 1, "the bounce leaves the bar small");
    await page.evaluate(() => window.scrollTo(0, 0));
    await small.waitFor({ state: "detached" });

    // The ring and the money in and out cover the same days.
    const flow = page.getByRole("region", { name: "In and out" });
    const parts = () =>
      page
        .locator("[data-part]")
        .evaluateAll((list) => list.map((e) => e.dataset.part));
    await flow.getByText("₱500.00").waitFor();
    await flow.getByText("₱100.00").waitFor();
    assert.deepEqual(await parts(), ["Food", "Transport", "School"]);
    const spending = page.getByRole("button", { name: /See breakdown/ });
    assert.match(
      (await spending.innerText()).replace(/\s+/g, " "),
      /Food 45% Transport 30% School 25%/,
    );
    await flow.getByRole("button", { name: "Look back 30 days" }).click();
    await flow.getByText("₱2,500.00").waitFor();
    await flow.getByText("₱200.00").waitFor();
    assert.equal((await parts()).length, 4);

    // The shortcuts.
    const go = (name) =>
      page.getByRole("main").getByRole("button", { name, exact: true }).click();
    const sheet = page.getByRole("dialog");
    await go("Move money");
    await sheet.getByRole("heading", { name: "Move money" }).waitFor();
    await sheet.getByRole("button", { name: "Close" }).click();
    await sheet.waitFor({ state: "hidden" });
    for (const [name, id] of [
      ["Bills", "bills"],
      ["Utang", "utang"],
      ["Goals", "goals"],
    ]) {
      await go(name);
      await page.waitForTimeout(500);
      const { top, bottom } = await page
        .locator(`#${id}`)
        .evaluate((e) => e.getBoundingClientRect().toJSON());
      assert.ok(top >= 60 && bottom > 0 && top < 700, `${name} is at ${top}px`);
      await tab(page, "Today");
    }
    await spending.click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    await tab(page, "Today");

    await page.emulateMedia({ colorScheme: "dark" });
    await shot(page, "75-home-dark");
    await page.setViewportSize({ width: 320, height: 640 });
    assert.ok(await fitsAcross(page), "Today scrolls sideways at 320px");
    const cut = await page
      .locator("nav button")
      .evaluateAll((list) =>
        list
          .filter((e) => e.scrollWidth > e.clientWidth)
          .map((e) => e.textContent),
      );
    assert.deepEqual(cut, [], "every tab's name fits at 320px");
    await shot(page, "76-home-320");

    // Nothing in the two cards sticks out of them, with a part that is everything too.
    const outside = () =>
      page.evaluate(() => {
        const cards = [
          document.querySelector("[data-part]").closest("button"),
          document.querySelector('[aria-label="In and out"]'),
        ];
        return cards.flatMap((card) => {
          const edge = card.getBoundingClientRect().right - 8;
          return [...card.querySelectorAll("*")]
            .filter((e) => e.getBoundingClientRect().right > edge)
            .map((e) => e.textContent);
        });
      });
    const everyWidth = async (what) => {
      for (const width of [320, 360, 375, 389, 390, 412]) {
        await page.setViewportSize({ width, height: 640 });
        await page.waitForTimeout(150);
        assert.deepEqual(await outside(), [], `${what} at ${width}px`);
      }
      await page.setViewportSize({ width: 320, height: 640 });
    };
    await everyWidth("four categories");
    await page.evaluate(() => window.scrollTo(0, 420));
    await shot(page, "77-home-320-down");
    await load(
      page,
      { ...plan, until: "2026-01-29" },
      [expense("a", "2026-01-20", 123456789, "Food", "Lunch")],
      [money("i", "2026-01-18", 987654321)],
    );
    await everyWidth("one category and long amounts");
    await context.close();
    await server.stop();
  },

  // Borrowed and lent money, from the Money tab and from the chat.
  async utang() {
    const server = await serve();
    const { page, context } = await open(server, "utang", {
      date: "2026-01-06T09:00:00",
    });
    await load(page, { ...plan, until: "2026-01-15" }, []);
    await main(page, "₱100.00");
    const sheet = page.getByRole("dialog");
    const closed = () => sheet.waitFor({ state: "hidden" });

    await tab(page, "Money");
    await page.getByRole("button", { name: "I lent" }).click();
    await sheet.getByRole("button", { name: "Add utang" }).click();
    await sheet.getByText("Enter a name.").waitFor();
    await type(page, "200");
    await sheet.getByLabel("Who borrowed it?").fill("Ben");
    await sheet.getByLabel("Date").fill("2026-01-05");
    await sheet.getByText("About ₱80.00 a day until Jan 15, 2026").waitFor();
    await shot(page, "50-utang-new");
    await sheet.getByRole("button", { name: "Add utang" }).dblclick();
    await closed();
    assert.equal(
      await page.getByRole("button", { name: /Ben owes you/ }).count(),
      1,
      "a double tap adds one",
    );
    await tab(page, "Today");
    await main(page, "₱80.00");
    await page.getByText("₱200.00 is owed to you.").waitFor();
    await page.getByText("₱0.00 spent of ₱80.00").waitFor();

    const say = async (text) => {
      await sheet.getByLabel("Message to Yuki").fill(text);
      await page.keyboard.press("Enter");
    };
    await page.getByRole("button", { name: /Tell Yuki/ }).click();
    await say("borrowed 500 from Ana to gcash");
    await sheet.getByText(/^You borrowed ₱500\.00 from Ana\./).waitFor();
    await shot(page, "51-utang-chat");
    await sheet.getByRole("button", { name: "Check and add utang" }).click();
    assert.equal(
      await sheet.getByLabel("Who lent it to you?").inputValue(),
      "Ana",
    );
    assert.ok(
      await sheet.getByRole("radio", { name: "GCash" }).isChecked(),
      "the wallet is filled in",
    );
    await sheet.getByRole("button", { name: "Add utang" }).click();
    await sheet.getByText(/^Done\./).waitFor();
    assert.equal(
      await sheet.getByRole("button", { name: "Check and add utang" }).count(),
      0,
      "it cannot be added twice",
    );
    await sheet.getByRole("button", { name: "Close" }).click();
    await closed();
    await main(page, "₱130.00"); // 1000 - 200 + 500, all of it to use

    await page
      .getByRole("main")
      .getByRole("button", { name: "Add money" })
      .click();
    await type(page, "1000");
    await sheet.getByText("₱500.00 of this is held to pay back Ana.").waitFor();
    await sheet.getByText("About ₱180.00 a day until Jan 15, 2026").waitFor();
    await shot(page, "52-utang-held");
    await finishMoney(page, "");
    await main(page, "₱180.00");
    await tab(page, "Dashboard");
    await page.getByRole("term").filter({ hasText: "Utang" }).waitFor();
    await page.waitForFunction(
      () => !document.querySelector(".z-\\[60\\] > div"),
    );
    await page.screenshot({
      path: `${OUT}/53-utang-dashboard.png`,
      fullPage: true,
    });

    await page.getByRole("button", { name: /Tell Yuki/ }).click();
    await say("paid Ana 200");
    await sheet
      .getByText("Is this ₱200.00 for the ₱500.00 you owe Ana?")
      .waitFor();
    await sheet.getByRole("button", { name: "Yes, pay back Ana" }).click();
    await sheet.getByRole("button", { name: "Pay back", exact: true }).click();
    await sheet
      .getByText(/^Done\./)
      .last()
      .waitFor();
    await say("how much do I owe?");
    await sheet.getByText(/^You owe ₱300\.00: Ana ₱300\.00\./).waitFor();
    await sheet.getByRole("button", { name: "Close" }).click();
    await closed();
    await tab(page, "Today");
    await main(page, "₱180.00"); // paying held money back changes nothing

    await tab(page, "Money");
    await page.getByRole("button", { name: /You owe Ana/ }).click();
    await sheet.getByText("₱300.00 left of ₱500.00").waitFor();
    await sheet.getByLabel("Amount in pesos").fill("301");
    await sheet.getByRole("button", { name: "Pay back", exact: true }).click();
    await sheet.getByText("Only ₱300.00 is left to pay.").waitFor();
    await shot(page, "54-utang-pay");
    await sheet
      .getByRole("button", { name: "Undo payment of ₱200.00" })
      .click();
    await sheet.getByText("left of").waitFor({ state: "detached" });
    await sheet.getByRole("button", { name: "Close" }).click();
    await closed();

    await page.getByRole("button", { name: /Ben owes you/ }).click();
    await sheet.getByRole("button", { name: "Not coming back" }).click();
    const sure = page.getByRole("alertdialog");
    await sure.getByText(/logged as spending on Jan 5, 2026/).waitFor();
    await sure.getByRole("button", { name: "Close it" }).click();
    await closed();
    await page.waitForFunction(
      () => !document.querySelector(".z-\\[60\\] > div"),
    );
    await page.screenshot({
      path: `${OUT}/55-utang-money.png`,
      fullPage: true,
    });
    await reopen(page);
    await main(page, "₱180.00");
    await tab(page, "History");
    await page.getByRole("button", { name: /Utang: Ben/ }).waitFor();

    await page.setViewportSize({ width: 320, height: 640 });
    for (const name of ["Today", "Dashboard", "Money"]) {
      await tab(page, name);
      assert.ok(await fitsAcross(page), `${name} fits a small phone`);
    }
    await page.getByRole("button", { name: "I borrowed" }).click();
    await shot(page, "56-utang-small");
    await context.close();
    await server.stop();
  },

  async insights() {
    const server = await serve();
    const { page, context } = await open(server, "insights", {
      date: "2026-01-10T09:00:00",
    });
    const jeep = (id, day) => expense(id, day, 1300, "Transport", "Jeep");
    await load(page, plan, [
      jeep("a", "2026-01-08"),
      jeep("b", "2026-01-09"),
      expense("c", "2026-01-09", 6500, "Food", "Lunch"),
      expense("d", "2026-01-10", 12000, "School", "Prints"),
      expense("e", "2026-01-05", 4000),
    ]);
    await page.getByRole("button", { name: /^Jeep/ }).click();
    await page.getByRole("listitem").filter({ hasText: "Jeep" }).waitFor();
    await shot(page, "18-add-again");
    await tab(page, "Dashboard");
    const fact = (name, value) =>
      page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name, exact: true }) })
        .getByText(value, { exact: true })
        .waitFor();
    await fact("Spending", "₱264.00");
    await page.getByText("About ₱44.00 a day.").waitFor(); // over the 6 days since the first expense
    await page
      .getByRole("button", { name: "Friday, January 9: ₱78.00" })
      .click();
    await page.getByText("on Friday, January 9").waitFor();
    await page.waitForFunction(
      () => !document.querySelector(".z-\\[60\\] > div"),
    );
    await page.screenshot({ path: `${OUT}/19-dashboard.png`, fullPage: true });
    await page.getByRole("button", { name: "Last 30 days" }).click();
    await page.getByText("Dec 12, 2025").waitFor();
    await shot(page, "20-dashboard-30");
    await tab(page, "History");
    await page.getByLabel("Search expenses").fill("jee");
    await page.getByText("3 found, ₱39.00 in total").waitFor();
    await page.getByLabel("Category").selectOption("Food");
    await page.getByText("No expenses match").waitFor();
    await page.getByLabel("Search expenses").fill("");
    await page.getByText("2 found").waitFor();
    await shot(page, "21-history-search");
    await context.close();
    await server.stop();
  },

  // Yuki sums up the week on Sundays.
  async recap() {
    const server = await serve();
    const week = [
      expense("a", "2025-12-29", 30000),
      expense("b", "2026-01-05", 5000, "Transport"),
      expense("c", "2026-01-10", 12000),
    ];
    const { page, context } = await open(server, "recap", {
      date: "2026-01-11T09:00:00",
    });
    await load(page, plan, week);
    const card = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Your week so far" }) });
    await card.getByText("₱170.00", { exact: true }).waitFor();
    await card
      .getByText(
        "Food took the most, at ₱120.00. So far you spent ₱130.00 less than last week. Nice work!",
      )
      .waitFor();
    await card.scrollIntoViewIfNeeded();
    await shot(page, "36-recap");
    await add(page, "200", "School");
    await card
      .getByText(
        "School took the most, at ₱200.00. You spent ₱70.00 more than last week.",
      )
      .waitFor();
    await context.close();

    const small = await open(server, "recap-small", {
      date: "2026-01-11T09:00:00",
      width: 320,
      height: 640,
      colorScheme: "dark",
    });
    await load(small.page, plan, [
      ...week,
      expense("d", "2026-01-11", 987_654_321, "Load/Data"),
    ]);
    await small.page
      .getByRole("heading", { name: "Your week so far" })
      .scrollIntoViewIfNeeded();
    await shot(small.page, "37-recap-small");
    assert.ok(
      await fitsAcross(small.page),
      "the recap scrolls sideways at 320px",
    );
    await small.context.close();
    await server.stop();
  },

  async history() {
    const server = await serve();
    const { page, context } = await open(server, "history", {
      date: "2026-01-07T09:00:00",
    });
    await load(page, plan, [
      expense("a", "2026-01-06", 5000, "Food", "Lunch"),
      expense("b", "2026-01-06", 1000, "Transport"),
      expense("c", "2026-01-05", 700, "School", "Pens"),
    ]);
    await tab(page, "History");
    const day = (name) =>
      page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name }) });
    await day("Tuesday, January 6").getByText("₱60.00").waitFor();
    await page.getByRole("button", { name: /Lunch/ }).click();
    await page.getByRole("dialog").getByLabel("Amount in pesos").fill("75.25");
    await page.getByRole("button", { name: "Save changes" }).click();
    await day("Tuesday, January 6").getByText("₱85.25").waitFor();
    await page.getByRole("button", { name: /Pens/ }).click();
    await page.getByRole("button", { name: "Delete expense" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await day("Monday, January 5").waitFor({ state: "detached" });
    await context.close();
    await server.stop();
  },

  async update() {
    const server = await serve();
    const { page, context } = await open(server, "update", {
      width: 320,
      height: 640,
      // Notes what is on screen too briefly to be checked from outside, across the reload.
      init: () =>
        new MutationObserver(() => {
          const popup = document.querySelector("[role=alertdialog]");
          if (popup && document.querySelector("#opening:not(.out)"))
            sessionStorage.setItem("popup-behind-opening", "1");
          if (popup?.textContent.includes("Updating…"))
            sessionStorage.setItem("said-updating", "1");
        }).observe(document, {
          subtree: true,
          childList: true,
          characterData: true,
        }),
    });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await add(page, "15", "Food", { note: "Siomai" });
    await reopen(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.getByText("Siomai").waitFor();
    assert.equal(await page.getByText("A new version is ready").count(), 0);
    // The browser also looks by itself shortly after opening. Let that pass, however slow this machine is.
    for (let seen = -1; seen !== server.site.looks;) {
      seen = server.site.looks;
      await page.waitForTimeout(3000);
    }
    server.site.newVersion = true;
    // A home-screen app is rarely started again, so coming back to it has to be enough to find an update.
    const comeBack = () =>
      page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      );
    await page.evaluate(() => {
      window.beforeUpdate = true;
    });
    await page.getByRole("button", { name: "Add expense" }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Note (optional)").fill("Half typed");
    const popup = page.getByText("A new version is ready");
    const looks = server.site.looks;
    await comeBack();
    await popup.waitFor();
    assert.ok(server.site.looks > looks, "coming back looks for a new version");
    // It slides in from below the screen, then has to be on top of the open form.
    await page.waitForFunction(
      (e) => {
        const { left, top, width, height } = e.getBoundingClientRect();
        return e.contains(
          document.elementFromPoint(left + width / 2, top + height / 2),
        );
      },
      await popup.elementHandle(),
    );
    await shot(page, "36-update");
    const wallet = page.getByRole("alertdialog", {
      name: "A new version is ready",
    });
    const inside = await wallet.evaluate((e) =>
      [e, ...e.querySelectorAll("button, svg")].every((part) => {
        const { left, top, right, bottom } = part.getBoundingClientRect();
        return (
          left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
        );
      }),
    );
    assert.ok(inside, "the whole wallet and Yuki fit on a small phone");
    assert.ok(
      await wallet.evaluate((e) => e.contains(document.activeElement)),
      "a keyboard or screen reader is taken to it",
    );
    assert.ok(
      await page.evaluate(() => window.beforeUpdate),
      "it waits for permission to reload",
    );
    await page.getByRole("button", { name: "Later" }).click();
    await popup.waitFor({ state: "detached" });
    assert.equal(
      await form.getByLabel("Note (optional)").inputValue(),
      "Half typed",
      "Later leaves the form alone",
    );
    // Later means tomorrow. Until then a button beside Settings brings it back, on every tab.
    const button = page.getByRole("button", { name: "Update the app" });
    await comeBack();
    await page.waitForTimeout(700);
    assert.equal(await popup.count(), 0, "coming back does not ask again");
    await reopen(page);
    await button.waitFor();
    await page.waitForTimeout(700);
    assert.equal(await popup.count(), 0, "nor does opening the app again");
    for (const name of ["Dashboard", "History", "Money", "Today"]) {
      await tab(page, name);
      const clear = await button.evaluate((e) => {
        const box = e.getBoundingClientRect();
        return [...document.querySelectorAll("h1, [aria-label=Settings]")]
          .filter((other) => other.checkVisibility())
          .every((other) => {
            const text = document.createRange();
            text.selectNodeContents(other);
            return [...text.getClientRects()].every(
              (r) =>
                r.right <= box.left ||
                r.left >= box.right ||
                r.top >= box.bottom ||
                r.bottom <= box.top,
            );
          });
      });
      assert.ok(clear, `the button covers nothing on ${name}`);
      assert.ok(await fitsAcross(page), `${name} scrolls sideways`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    assert.ok(
      await onOneLine(page.getByRole("heading", { level: 1 })),
      "the date fits beside the update button",
    );
    await shot(page, "36-update-button");
    await button.click();
    await popup.waitFor();
    await page.getByRole("button", { name: "Later" }).click();
    await popup.waitFor({ state: "detached" });

    // The next day it is offered again, even while locked.
    await page.evaluate(() => {
      localStorage.setItem("yuki-update-later", "2020-01-01");
      localStorage.setItem(
        "yuki-lock",
        JSON.stringify({ salt: "AAAA", hash: "AAAA" }),
      );
    });
    await reopen(page);
    await page.getByText("Yuki is keeping this locked").waitFor();
    await popup.waitFor();
    await shot(page, "36-update-locked");
    await page.evaluate(() => {
      localStorage.removeItem("yuki-lock");
      window.beforeUpdate = true;
    });
    await page.getByRole("button", { name: "Update" }).click();
    await page.waitForFunction(() => !window.beforeUpdate);
    await page.getByText("Siomai").waitFor();
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("said-updating")),
      "1",
      "a tap on Update shows that something is happening",
    );
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("popup-behind-opening")),
      null,
      "it waits for the opening animation",
    );
    assert.equal(await page.getByText("A new version is ready").count(), 0);
    assert.equal(await button.count(), 0, "nothing is left to update");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("yuki-update-later")),
      null,
      "the next version is offered at once",
    );
    await context.close();
    await server.stop();
  },

  async smallCat() {
    const server = await serve();
    const { page, context } = await open(server, "smallCat", {
      width: 320,
      height: 640,
    });
    const gaps = [];
    for (let i = 0; i < 12; i++) {
      gaps.push(
        await page.evaluate(() => {
          const parts = [".yk-forearm", ".yk-tail", ".yk-head", ".yk-coin"].map(
            (s) => document.querySelector(s).getBoundingClientRect(),
          );
          const bubble = document
            .querySelector('[aria-label="Budget status"] [role=status]')
            .parentElement.getBoundingClientRect();
          return Math.min(
            Math.min(...parts.map((p) => p.left)),
            bubble.left - Math.max(...parts.map((p) => p.right)),
          );
        }),
      );
      await page.waitForTimeout(280);
    }
    await page.screenshot({ path: `${OUT}/16-small-cat.png` });
    console.log(
      `      smallest gap around the cat: ${Math.min(...gaps).toFixed(1)}px`,
    );
    assert.ok(
      Math.min(...gaps) >= 0,
      "the cat stays on screen and clear of the speech bubble",
    );
    await context.close();
    await server.stop();
  },

  async offline() {
    const server = await serve();
    const { page, context } = await open(server, "offline", {
      // The message is short, so the page itself notes whether it could be seen.
      init: () =>
        new MutationObserver((_, watcher) => {
          if (!document.body?.textContent.includes("Ready to use offline"))
            return;
          watcher.disconnect();
          window.offlineMessage = document.querySelector("#opening:not(.out)")
            ? "hidden behind the opening animation"
            : "seen";
        }).observe(document, { subtree: true, childList: true }),
    });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => window.offlineMessage);
    assert.equal(await page.evaluate(() => window.offlineMessage), "seen");
    const icons = await page.evaluate(async () => {
      const link = document.querySelector("link[rel=manifest]").href;
      const manifest = await (await fetch(link)).json();
      const sizes = await Promise.all(
        manifest.icons.map(async (i) => {
          const img = new Image();
          img.src = new URL(i.src, link);
          await img.decode();
          return `${img.naturalWidth}${i.purpose ?? ""}`;
        }),
      );
      return {
        sizes,
        start: new URL(manifest.start_url, link).href,
        scope: (await navigator.serviceWorker.ready).scope,
      };
    });
    assert.deepEqual(icons, {
      sizes: ["192", "512", "512maskable"],
      start: server.url,
      scope: server.url,
    });
    const cdp = await context.newCDPSession(page);
    const { installabilityErrors } = await cdp.send(
      "Page.getInstallabilityErrors",
    );
    // Test windows are private, which is the one reason Edge gives for not offering to install.
    assert.deepEqual(
      installabilityErrors
        .map((e) => e.errorId)
        .filter((id) => id !== "in-incognito"),
      [],
    );

    await server.stop();
    await assert.rejects(fetch(server.url), "the server is really off");
    await reopen(page);
    await page.getByText("Add the money you have").waitFor();
    await add(page, "12.34", "Load/Data");
    await reopen(page);
    await page.getByRole("button", { name: /Load\/Data/ }).waitFor();
    const iconScale = () =>
      page
        .getByRole("button", { name: /Load\/Data/ })
        .locator("svg")
        .evaluate(
          (e) => new DOMMatrix(getComputedStyle(e.parentElement).transform).a,
        );
    await page.waitForTimeout(1500);
    assert.equal(
      await iconScale(),
      1,
      "icons settle at full size after popping",
    );
    assert.ok(
      await page.evaluate(() =>
        document.fonts.ready.then(() =>
          document.fonts.check('700 20px "Gabarito Variable"', "₱1"),
        ),
      ),
      "fonts work offline",
    );
    await tab(page, "History");
    await page.getByText("₱12.34").first().waitFor();
    await context.close();
  },

  async dates() {
    const server = await serve();
    const { page, context } = await open(server, "dates", {
      date: "2026-01-04T23:58:00",
    });
    await load(page, plan, [
      expense("a", "2026-01-04", 5000, "Personal", "New bag"),
    ]);
    await page.getByText("Add the money you have").waitFor();
    await page.getByText("You haven't added any money yet").waitFor();
    await page.getByRole("heading", { name: "Your week so far" }).waitFor();
    await shot(page, "7-before");
    await page.getByRole("button", { name: "Add expense" }).click();
    assert.equal(
      await page.getByRole("dialog").getByLabel("Date").inputValue(),
      "2026-01-04",
    );
    await page.clock.runFor(150_000);
    await page.clock.resume();
    await page.locator("h1", { hasText: "Monday, January 5" }).waitFor();
    assert.equal(
      await page.getByRole("dialog").getByLabel("Date").inputValue(),
      "2026-01-05",
      "an open form follows midnight",
    );
    await page.getByRole("dialog").getByLabel("Date").fill("2026-01-02");
    await page
      .getByText("This date is before the first money you added")
      .waitFor();
    await page.getByRole("button", { name: "Close" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await main(page, "₱100.00");
    assert.equal(
      await page.getByText("Your week so far").count(),
      0,
      "the recap leaves when Sunday ends",
    );

    await add(page, "85", "Food");
    await page.getByText("That's almost all for today").waitFor();
    await main(page, "₱15.00");
    await shot(page, "8-low");
    await add(page, "40", "Personal", { note: "Milk tea" });
    await page.getByText("You're ₱25.00 over today's limit").waitFor();
    await main(page, "₱25.00");
    await shot(page, "9-over-today");
    await add(page, "900", "School", { date: "2026-01-10" });
    await page
      .getByText("You've logged ₱25.00 more than the money you got")
      .waitFor();
    await tab(page, "History");
    await page
      .getByText("Not counted. This is before the first money you added.")
      .waitFor();
    await shot(page, "10-history");
    await load(page, { ...plan, savings: 100100 }, []);
    await page.getByText("₱1.00 into the money you set aside").waitFor();
    // Reopening after days in the background must refresh without waiting for a timer.
    await page.clock.setSystemTime(new Date("2026-01-15T08:00:00+08:00"));
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await page.getByRole("heading", { name: "Thursday, January 15" }).waitFor();
    await load(page, plan, [expense("a", "2026-01-08", 40000)]);
    await page
      .getByText("You have ₱600.00. Tell me how long it should last.")
      .waitFor();
    await shot(page, "22-needs-date");
    await page.getByRole("button", { name: /Tell Yuki/ }).click();
    const chat = page.getByRole("dialog");
    const choose = chat.getByRole("button", { name: "Choose the day" });
    for (const [i, text] of [
      "can I buy shoes 45?",
      "how much is left?",
      "2 weeks",
    ].entries()) {
      await chat.getByLabel("Message to Yuki").fill(text);
      await page.keyboard.press("Enter");
      await choose.nth(i).waitFor(); // Yuki takes one message at a time
    }
    await shot(page, "22-chat-needs-date");
    await choose.nth(2).click();
    await chat.waitFor({ state: "hidden" });
    await page
      .getByRole("main")
      .locator('div:not([hidden]) >> role=button[name="30 days"]')
      .first()
      .click();
    await main(page, "₱20.00");
    await context.close();
    await server.stop();
  },

  // On the real clock, because a fake one freezes animations after a time jump.
  async animation() {
    const server = await serve();
    const { page, context } = await open(server, "animation");
    const now = appDay();
    await load(page, { ...plan, until: now }, [], [money("i", now, 10000)]);
    const frames = [];
    // The coin's own movement, in the drawing's units. One toss takes 2.2 seconds.
    for (let i = 0; i < 8; i++) {
      frames.push(
        await page
          .locator(".yk-happy .yk-coin")
          .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f),
      );
      await page.screenshot({
        path: `${OUT}/15-toss-${i}.png`,
        clip: { x: 0, y: 0, width: 390, height: 300 },
      });
      await page.waitForTimeout(300);
    }
    assert.ok(
      Math.max(...frames) - Math.min(...frames) > 50,
      `happy Yuki tosses the coin, got ${frames}`,
    );
    await add(page, "125", "Personal");
    await page.getByText("more than the money you got").waitFor();
    await page.waitForTimeout(1500);
    const stuck = await page.evaluate(() =>
      [...document.querySelectorAll("main :not(input), nav *")]
        .filter((e) => {
          const { transform, opacity } = e.style;
          return (
            (transform && transform !== "none") || (opacity && opacity !== "1")
          );
        })
        .map((e) => `${e.tagName} ${e.style.cssText}`),
    );
    assert.deepEqual(stuck, [], "every animation finishes");
    // The highlight in the bar glides from tab to tab and lands behind the chosen icon.
    const highlight = page.locator("nav [data-highlight]");
    const middle = async (part) => {
      const { x, width } = await part.boundingBox();
      return x + width / 2;
    };
    const nav = page.getByRole("navigation");
    const from = await middle(highlight);
    const to = await middle(nav.getByRole("button", { name: "Money" }));
    await highlight.evaluate((e) =>
      e.addEventListener(
        "transitionrun",
        () =>
          e.getAnimations().forEach((a) => {
            a.pause();
            a.currentTime = 80;
          }),
        { once: true },
      ),
    );
    await tab(page, "Money");
    await page.waitForFunction(() =>
      document
        .querySelector("nav [data-highlight]")
        .getAnimations()
        .some((a) => a.playState === "paused"),
    );
    const between = await middle(highlight);
    assert.ok(
      between > from + 5 && between < to - 5,
      `the highlight glides, but was at ${between} between ${from} and ${to}`,
    );
    await page.screenshot({ path: `${OUT}/15-glide.png` });
    await highlight.evaluate((e) =>
      e.getAnimations().forEach((a) => a.finish()),
    );
    for (const name of ["Money", "History", "Dashboard", "Today"]) {
      await tab(page, name);
      await page.waitForTimeout(500);
      const off =
        (await middle(highlight)) -
        (await middle(nav.getByRole("button", { name })));
      assert.ok(Math.abs(off) < 1, `the highlight misses ${name} by ${off}px`);
    }
    // The icons change color at once. Only the highlight moves.
    const fading = await page.evaluate(() => {
      const names = new Set();
      document.querySelectorAll("nav button, nav button *").forEach(
        (e) =>
          getComputedStyle(e)
            .transitionDuration.split(", ")
            .some((time) => parseFloat(time) > 0) && names.add(e.tagName),
      );
      return [...names];
    });
    assert.deepEqual(fading, [], "the icons in the bar do not fade");
    // The page slides in the same way as the highlight, and never makes the screen scroll sideways.
    for (const [name, side] of [
      ["Money", 1],
      ["History", -1],
      ["Dashboard", -1],
      ["History", 1],
    ]) {
      await page.evaluate(() => {
        window.sliding = null;
        const hold = (event) => {
          if (event.animationName !== "page-in") return;
          document.removeEventListener("animationstart", hold);
          window.sliding = event.target
            .getAnimations()
            .find((a) => a.animationName === "page-in");
          window.sliding.pause();
          window.sliding.currentTime = 60;
        };
        document.addEventListener("animationstart", hold);
      });
      await tab(page, name);
      await page.waitForFunction(() => window.sliding);
      const x = await page.evaluate(
        () =>
          new DOMMatrix(
            getComputedStyle(window.sliding.effect.target).transform,
          ).e,
      );
      assert.ok(x * side > 1, `${name} slides in from the wrong side: ${x}px`);
      assert.equal(
        await page.evaluate(
          () => getComputedStyle(window.sliding.effect.target).opacity,
        ),
        "1",
        `${name} slides in without fading`,
      );
      assert.ok(
        await fitsAcross(page),
        `${name} scrolls sideways as it slides`,
      );
      if (name === "Money")
        await page.screenshot({ path: `${OUT}/15-page-slide.png` });
      await page.evaluate(() => window.sliding.finish());
      const settled = await page
        .locator("[data-page]:visible")
        .evaluate((e) => getComputedStyle(e).transform);
      assert.equal(settled, "none", `${name} stays where it belongs`);
    }
    await page.screenshot({ path: `${OUT}/14-over-real-clock.png` });
    await context.close();
    await server.stop();
  },

  async layout() {
    const server = await serve();
    const { page, context } = await open(server, "layout", {
      date: "2026-01-07T10:00:00",
      width: 320,
      height: 640,
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    const big = {
      ...plan,
      until: "2026-01-07",
      setAside: [
        { id: "f", name: "Boarding house rent and utilities", amount: 10_000 },
      ],
    };
    await load(
      page,
      big,
      [
        expense(
          "a",
          "2026-01-07",
          123456789,
          "Load/Data",
          "A very long note about load that should not break the layout at all",
        ),
        expense("b", "2026-01-07", 4500, "Food", "Lunch"),
      ],
      [money("i", "2026-01-07", 1_000_000_000)],
    );
    const fits = async (where) =>
      assert.ok(await fitsAcross(page), `${where} scrolls sideways at 320px`);
    await fits("Today");
    const numberFits = () =>
      page
        .getByTestId("main-number")
        .evaluate((e) => e.scrollWidth <= e.clientWidth);
    assert.ok(await numberFits(), "a huge amount fits its card");
    await shot(page, "11-dark-today");
    await tab(page, "History");
    await fits("History");
    await tab(page, "Dashboard");
    await fits("Dashboard");
    await shot(page, "23-dark-dashboard");
    await tab(page, "Money");
    await fits("Money");
    await page.screenshot({ path: `${OUT}/12-dark-money.png`, fullPage: true });
    for (const [allowance, text] of [
      [2_345_678, "₱23,456.78"],
      [99_999, "₱999.99"],
    ]) {
      await load(
        page,
        { ...plan, until: "2026-01-07" },
        [],
        [money("i", "2026-01-07", allowance)],
      );
      await main(page, text);
      assert.ok(await numberFits(), `${allowance} centavos fits in its card`);
    }
    await page.getByRole("button", { name: "Add expense" }).click();
    await fits("Add expense");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add expense" })
      .scrollIntoViewIfNeeded();
    await shot(page, "13-dark-add");
    await context.close();
    await server.stop();
  },
};

// Name scenarios to run only those: npm run check:browser -- chat records
const only = process.argv.slice(2);
const chosen = Object.entries(scenarios).filter(
  ([name]) => !only.length || only.includes(name),
);
/** Saves a picture of a failed scenario, and gives the messages and forms that were open. */
const lastSeen = async (name) => {
  await pages[name].screenshot({ path: `${OUT}/failed-${name}.png` });
  return pages[name]
    .locator("[role=status], [role=alert], [role=dialog], [role=alertdialog]")
    .evaluateAll((list) =>
      JSON.stringify(list.map((e) => e.textContent.slice(0, 120))),
    );
};
// Each one draws a whole phone screen, so too many at once on a small machine time out.
const atOnce = Math.max(1, Math.floor(availableParallelism() * 0.75));
const waiting = [...chosen],
  failures = [];
await Promise.all(
  Array.from({ length: atOnce }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [name, run] = next,
        start = Date.now();
      try {
        await run();
        console.log(
          `ok    ${name} (${((Date.now() - start) / 1000).toFixed(1)}s)`,
        );
      } catch (error) {
        const shown = await lastSeen(name).catch(() => "nothing to show");
        failures.push(
          `FAIL  ${name}\n${String(error?.stack).slice(0, 900)}\nOn the page: ${shown}`,
        );
      }
    }
  }),
);
failures.forEach((failure) => console.log(failure));
if (problems.length)
  console.log("Problems:\n" + [...new Set(problems)].join("\n"));
await browser.close();
process.exit(failures.length || problems.length ? 1 : 0);
