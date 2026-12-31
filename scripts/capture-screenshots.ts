/**
 * Captures the guide and deck screenshots from the running local app.
 * Start the app first (npm run dev). Signs in with the demo values from .env,
 * which opens a fresh sandbox, so existing sandboxes are not changed.
 */
import fs from "node:fs";
import path from "node:path";
import puppeteer, { type Page } from "puppeteer-core";
import { findBrowser } from "./browser.ts";

const root = process.cwd();
const outDir = path.join(root, "docs", "images", "guide");
fs.mkdirSync(outDir, { recursive: true });
process.loadEnvFile(path.join(root, ".env"));

const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

async function shot(page: Page, name: string, selector?: string, maxHeight?: number, pad = 0) {
  const file = path.join(outDir, `${name}.png`) as `${string}.png`;
  if (!selector) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: file });
  } else {
    const handle = await page.$(selector);
    if (!handle) throw new Error(`Nothing matches ${selector}`);
    const box = await handle.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
    });
    await page.screenshot({
      path: file,
      captureBeyondViewport: true,
      clip: {
        x: box.x - pad,
        y: box.y - pad,
        width: box.width + pad * 2,
        height: (maxHeight ? Math.min(box.height, maxHeight) : box.height) + pad * 2,
      },
    });
  }
  console.log(`Wrote ${name}.png`);
}

async function clickButton(page: Page, label: string) {
  await page.waitForFunction((text) => [...document.querySelectorAll("button")].some((el) => el.textContent?.trim() === text && !el.disabled), { timeout: 30000 }, label);
  await page.evaluate((text) => [...document.querySelectorAll("button")].find((el) => el.textContent?.trim() === text && !el.disabled)?.click(), label);
}

const waitForText = (page: Page, text: string) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 30000 }, text);

/** Wraps a range of agent steps so they can be captured together. */
async function stepsShot(page: Page, name: string, first: RegExp, last: RegExp, width: number) {
  await page.evaluate((a, b, w) => {
    const items = [...document.querySelectorAll(".steps > li")];
    const titles = items.map((li) => li.querySelector(".step-title")?.textContent || "");
    const start = titles.findIndex((title) => new RegExp(a).test(title));
    const end = titles.findIndex((title, index) => index >= start && new RegExp(b).test(title));
    const list = document.createElement("ol");
    list.className = "steps panel";
    list.id = "steps-shot";
    list.style.width = w + "px";
    items.slice(start, end + 1).forEach((li) => list.appendChild(li.cloneNode(true)));
    list.querySelectorAll("details").forEach((el) => (el.open = true));
    document.body.appendChild(list);
  }, first.source, last.source, width);
  await shot(page, name, "#steps-shot");
  await page.evaluate(() => document.querySelector("#steps-shot")?.remove());
}

async function main() {
  const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1240, height: 800, deviceScaleFactor: 2 });

    await page.goto(`${base}/login/`, { waitUntil: "networkidle0" });
    await shot(page, "login");
    await page.type('input[name="username"]', process.env.DEMO_USER || "heidi");
    await page.type('input[name="password"]', process.env.DEMO_PASSWORD || "");
    await clickButton(page, "Open workspace");
    await waitForText(page, "Run recovery agent");
    await page.evaluate(() => document.fonts.ready);
    await shot(page, "dashboard");
    await shot(page, "demo-controls", ".demo-controls", undefined, 14);

    await clickButton(page, "Run recovery agent");
    await waitForText(page, "Recovery prepared.");
    await shot(page, "recommendations", ".recoveries", undefined, 14);
    await stepsShot(page, "workspace", /^Start recovery/, /^Recommend /, 820);
    await stepsShot(page, "decisions", /^Reject paused/, /^Recommend /, 620);
    await shot(page, "drafts", ".approval-group", undefined, 14);

    await clickButton(page, "Approve to simulated outbox");
    await waitForText(page, "1 queued");
    await shot(page, "history", "#history", undefined, 14);

    const href = await page.$$eval("a", (links) => links.find((a) => a.textContent === "RO-TW-2088")?.href);
    await page.goto(href!, { waitUntil: "networkidle0" });
    await shot(page, "routes", "#routes", undefined, 1);
    await shot(page, "documents", "#documents", undefined, 14);

    await page.goto(`${base}/`, { waitUntil: "networkidle0" });
    await clickButton(page, "Replay with withdrawn quote");
    await waitForText(page, "Recovery prepared.");
    await shot(page, "replan", ".recovery", undefined, 14);
    await clickButton(page, "Simulate AI outage");
    await waitForText(page, "did not invent a recovery");
    await shot(page, "outage", "#status-message", undefined, 14);

    await clickButton(page, "Reset demo");
    await waitForText(page, "Demo reset.");
    await clickButton(page, "Run recovery agent");
    await waitForText(page, "Recovery prepared.");
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await shot(page, "phone-top");
    await page.evaluate(() => document.querySelector("#recommendations")?.scrollIntoView());
    await page.screenshot({ path: path.join(outDir, "phone-recommendation.png") as `${string}.png` });
    console.log("Wrote phone-recommendation.png");
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
