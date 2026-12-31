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

const base = process.env.APP_URL || "http://localhost:3000";

async function shot(page: Page, name: string, selector?: string, maxHeight?: number, pad = 0) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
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

/** Tags the card whose h2 matches, so it can be captured by selector. */
async function tagCard(page: Page, heading: string, tag: string) {
  await page.evaluate(
    (text, id) => {
      const h2 = [...document.querySelectorAll("h2")].find((el) => el.textContent === text);
      h2?.closest(".card")?.setAttribute("data-shot", id);
    },
    heading,
    tag
  );
  return `[data-shot="${tag}"]`;
}

async function clickButton(page: Page, label: string) {
  const clicked = await page.evaluate((text) => {
    const button = [...document.querySelectorAll("button")].find((el) => el.textContent?.trim() === text && !el.disabled);
    button?.click();
    return Boolean(button);
  }, label);
  if (!clicked) throw new Error(`No enabled button: ${label}`);
}

const waitForText = (page: Page, text: string) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 30000 }, text);

async function main() {
  const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1240, height: 775, deviceScaleFactor: 2 });

    await page.goto(`${base}/login`, { waitUntil: "networkidle0" });
    await shot(page, "login", ".login");
    await page.$eval('input[name="username"]', (el, value) => ((el as HTMLInputElement).value = value), process.env.DEMO_USER || "heidi");
    await page.type('input[name="password"]', process.env.DEMO_PASSWORD || "");
    await clickButton(page, "Open workspace");
    await waitForText(page, "Run recovery agent");
    await shot(page, "dashboard");
    await shot(page, "dashboard-top", ".topbar", undefined, 20);
    await shot(page, "shipments", await tagCard(page, "Shipments", "shipments"));

    await clickButton(page, "Run recovery agent");
    await waitForText(page, "Stop for approval");
    await shot(page, "workspace", await tagCard(page, "Agent workspace", "workspace"), 860);
    // Decision steps only: from the rejected route to the first recommendation.
    await page.evaluate(() => {
      const items = [...document.querySelectorAll("ol > li")];
      const first = items.findIndex((li) => li.textContent?.startsWith("Reject paused route"));
      const last = items.findIndex((li) => li.textContent?.startsWith("Recommend "));
      const wrap = document.createElement("div");
      wrap.setAttribute("data-shot", "decisions");
      wrap.style.cssText = "background:#0e1c30;padding:24px 26px 12px;width:600px";
      items.slice(first, last + 1).forEach((li) => wrap.appendChild(li.cloneNode(true)));
      wrap.querySelectorAll("li").forEach((li) => (li.style.listStyle = "none"));
      document.body.appendChild(wrap);
    });
    await shot(page, "decisions", '[data-shot="decisions"]');
    await page.evaluate(() => document.querySelector('[data-shot="decisions"]')?.remove());
    await shot(page, "recommendations", await tagCard(page, "Recommendations", "recs"), 560);
    await shot(page, "drafts", await tagCard(page, "Draft communications", "drafts"), 560);

    await clickButton(page, "Approve to simulated outbox");
    await waitForText(page, "1 queued");
    await shot(page, "approved");
    await shot(page, "history", await tagCard(page, "Action history", "history"));

    const href = await page.$$eval("a", (links) => links.find((a) => a.textContent === "RO-TW-2088")?.getAttribute("href"));
    await page.goto(`${base}${href}`, { waitUntil: "networkidle0" });
    await shot(page, "shipment");
    await shot(page, "routes", await tagCard(page, "Route options", "routes"));

    await page.goto(base, { waitUntil: "networkidle0" });
    await waitForText(page, "Run recovery agent");
    await clickButton(page, "Replay with withdrawn quote");
    await waitForText(page, "Quote invalidated");
    await shot(page, "replan", await tagCard(page, "Recommendations", "recs2"), 560);
    console.log(await page.$eval('[data-shot="recs2"]', (el) => (el as HTMLElement).innerText));

    await clickButton(page, "Simulate AI outage");
    await waitForText(page, "Play labelled recorded run");
    await shot(page, "outage");
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
