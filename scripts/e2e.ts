/**
 * Browser tests on production builds at "/" and "/resolveops/".
 * Uses a temporary database, test passwords and a fake AI service. Stop "npm run dev" first.
 * Usage: npm run test:e2e
 */
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { startFakeModel } from "../tests/fake-model.ts";
import { findBrowser } from "./browser.ts";

const root = process.cwd();
const next = path.join(root, "node_modules", "next", "dist", "bin", "next");
const shots = path.join(root, "test-results");
fs.mkdirSync(shots, { recursive: true });
const PASSWORD = { demo: "e2e-demo-pass", judge: "e2e-judge-pass" };
const WIDTHS = [360, 768, 1024, 1440];
const PORT = 3105;

let checks = 0;
const ok = (value: unknown, label: string) => {
  assert.ok(value, label);
  checks += 1;
  console.log(`  ok  ${label}`);
};

const text = (page: Page) => page.evaluate(() => document.body.innerText);
const waitFor = (page: Page, value: string) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 20000 }, value);

async function click(page: Page, label: string) {
  await page.waitForFunction((t) => [...document.querySelectorAll("button")].some((el) => el.textContent?.trim() === t && !el.disabled), { timeout: 20000 }, label);
  await page.evaluate((t) => [...document.querySelectorAll("button")].find((el) => el.textContent?.trim() === t && !el.disabled)!.click(), label);
}

async function signIn(page: Page, base: string, username: string, password: string) {
  await page.goto(`${base}/login/`, { waitUntil: "networkidle0" });
  await page.type('input[name="username"]', username);
  await page.type('input[name="password"]', password);
  await click(page, "Open workspace");
}

async function checkWidths(page: Page, name: string) {
  for (const width of WIDTHS) {
    await page.setViewport({ width, height: 900, isMobile: width < 700, hasTouch: width < 700 });
    await new Promise((resolve) => setTimeout(resolve, 150));
    const problems = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth > window.innerWidth;
      const small = [...document.querySelectorAll("button, summary, input, .back")].filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height < 44;
      });
      return { wide, small: small.map((el) => el.textContent) };
    });
    await page.screenshot({ path: path.join(shots, `${name}-${width}.png`) as `${string}.png`, fullPage: true });
    ok(!problems.wide && problems.small.length === 0, `${name} fits ${width} px with 44 px touch targets ${problems.small.join(", ")}`);
  }
  await page.setViewport({ width: 1280, height: 900 });
}

async function openPage(browser: Browser, problems: string[], expected: RegExp) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  page.on("pageerror", (error) => problems.push(`script error: ${error instanceof Error ? error.message : error}`));
  page.on("console", (entry) => {
    if (entry.type() === "error" && !/Failed to load resource/.test(entry.text())) problems.push(`console: ${entry.text()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !expected.test(response.url())) problems.push(`${response.status()} ${response.url()}`);
  });
  return page;
}

async function suite(basePath: string, live: boolean) {
  const label = basePath || "/";
  console.log(`\n${label} with ${live ? "a fake AI model" : "the built-in planner"}`);
  const fake = await startFakeModel();
  fake.control.delayMs = 700;
  const database = path.join(os.tmpdir(), `resolve-ops-e2e-${process.pid}-${live}.db`);
  const env = {
    ...process.env, NODE_ENV: "production" as const, PORT: String(PORT), NEXT_PUBLIC_BASE_PATH: basePath, COOKIE_SECURE: "false", DATABASE_PATH: database,
    DEMO_USER: "heidi", DEMO_PASSWORD: PASSWORD.demo, JUDGE_USER_PREFIX: "judge", JUDGE_PASSWORD: PASSWORD.judge,
    AI_API_KEY: live ? "fake-key" : "", AI_BASE_URL: fake.url, AI_MODEL: "fake-model", AI_SESSION_REQUEST_CAP: "", AI_DAILY_REQUEST_CAP: "", AI_CALL_TIMEOUT_MS: "",
  };
  const build = spawnSync(process.execPath, [next, "build"], { cwd: root, env, encoding: "utf8" });
  if (build.status !== 0) throw new Error(`Build failed:\n${build.stdout}\n${build.stderr}`);

  let server: ChildProcess | undefined;
  let browser: Browser | undefined;
  try {
    server = spawn(process.execPath, [next, "start", "-p", String(PORT)], { cwd: root, env, stdio: "ignore" });
    const base = `http://localhost:${PORT}${basePath}`;
    for (let attempt = 0; ; attempt += 1) {
      const response = await fetch(`${base}/api/health/`).catch(() => null);
      if (response?.ok) {
        const health = await response.json();
        ok(health.status === "ok" && health.modelConfigured === live && health.basePath === label, `health check reports version ${health.version}`);
        ok(!JSON.stringify(health).includes("fake-key"), "health check does not reveal the key");
        break;
      }
      if (attempt > 60) throw new Error("The server did not start.");
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true });
    const problems: string[] = [];
    const page = await openPage(browser, problems, /api\/login\/$/);

    ok((await fetch(`${base}/api/state/`)).status === 401, "data is closed without sign-in");
    await page.goto(`${base}/`, { waitUntil: "networkidle0" });
    ok(new URL(page.url()).pathname === `${basePath}/login/`, "signed-out visitors go to sign-in");
    await checkWidths(page, `login${live ? "-live" : ""}`);
    await signIn(page, base, "heidi", "wrong-password");
    await waitFor(page, "Those details were not accepted.");
    ok(true, "wrong password is refused with a message");

    await signIn(page, base, "heidi", PASSWORD.demo);
    await waitFor(page, "Run recovery agent");
    ok(new URL(page.url()).pathname === `${basePath}/`, "sign-in opens the dashboard");
    const cookie = (await page.browserContext().cookies()).find((item) => item.name === "resolve_session");
    ok(cookie?.httpOnly && cookie.path === (basePath || "/"), "session cookie is protected and limited to the app");
    await checkWidths(page, `start${live ? "-live" : ""}`);

    await click(page, "Run recovery agent");
    if (live) {
      await waitFor(page, "Agent is working");
      await page.waitForFunction(() => document.querySelectorAll(".steps > li").length > 0 && document.body.innerText.includes("Agent is working"), { timeout: 20000 });
      ok(true, "steps appear while the agent is still working");
    }
    await waitFor(page, "Recovery prepared.");
    ok((await page.$$(".recovery")).length === 3, "three recommendations");
    ok((await text(page)).includes("Fujairah discharge and bonded truck"), "Fujairah is recommended");
    ok((await text(page)).includes("0 queued"), "nothing is queued before approval");
    ok((await text(page)).includes("AI explanation") === live, live ? "AI explanations are shown" : "no AI explanation without a model");
    await checkWidths(page, `run${live ? "-live" : ""}`);

    await page.focus(".draft textarea");
    await page.keyboard.type("Edited in the browser. ");
    await click(page, "Approve to simulated outbox");
    await waitFor(page, "1 queued");
    ok((await text(page)).includes("Edited in the browser."), "an edited draft is approved with the edit");
    await click(page, "Reject");
    await waitFor(page, "Rejected. Nothing was queued.");
    ok((await text(page)).includes("1 queued"), "rejecting leaves the outbox unchanged");

    await page.setOfflineMode(true);
    await click(page, "Approve to simulated outbox");
    await waitFor(page, "The server could not be reached.");
    await page.setOfflineMode(false);
    ok(true, "a failed approval is shown on screen");
    await page.reload({ waitUntil: "networkidle0" });
    ok((await text(page)).includes("1 queued"), "decisions survive a page reload");

    const shipment = await page.$$eval("a", (links) => links.find((link) => link.textContent === "RO-TW-2088")!.href);
    await page.goto(shipment, { waitUntil: "networkidle0" });
    ok((await text(page)).includes("The agent ignored it."), "the planted instruction is flagged");
    await checkWidths(page, `shipment${live ? "-live" : ""}`);
    await page.evaluate(() => [...document.querySelectorAll("a")].find((link) => link.textContent === "Back to dashboard")!.click());
    await waitFor(page, "Replay with withdrawn quote");

    await click(page, "Replay with withdrawn quote");
    await waitFor(page, "Wait at current gateway");
    await waitFor(page, "Recovery prepared.");
    ok((await text(page)).includes("24 days"), "a withdrawn quote changes the recommendation");
    await click(page, "Simulate AI outage");
    await waitFor(page, "did not invent a recovery");
    await click(page, "Play labelled recorded run");
    await waitFor(page, "Labelled recorded run complete.");
    ok(true, "outage stops safely and the recorded run is labelled");

    if (live) {
      fake.control.mode = "error";
      await click(page, "Run recovery agent");
      await waitFor(page, "because the AI model was unavailable");
      ok((await page.$$(".recovery")).length === 3, "the built-in planner takes over when the AI fails");
      fake.control.mode = "ok";
    }

    await click(page, "Reset demo");
    await waitFor(page, "Demo reset.");
    ok((await page.$$(".recovery")).length === 0, "reset restores the starting scenario");

    const judgeOne = await openPage(browser, problems, /$^/);
    const judgeTwo = await openPage(browser, problems, /$^/);
    await signIn(judgeOne, base, "judge1", PASSWORD.judge);
    await signIn(judgeTwo, base, "judge2", PASSWORD.judge);
    await click(judgeOne, "Run recovery agent");
    await waitFor(judgeOne, "Recovery prepared.");
    await judgeTwo.reload({ waitUntil: "networkidle0" });
    ok((await judgeOne.$$(".recovery")).length === 3 && (await judgeTwo.$$(".recovery")).length === 0, "two judges do not share data");

    await click(page, "Sign out");
    await page.waitForFunction((target) => location.pathname === target, { timeout: 20000 }, `${basePath}/login/`);
    const reused = await fetch(`${base}/api/state/`, { headers: { Cookie: `resolve_session=${cookie!.value}` } });
    ok(reused.status === 401, "a copied cookie stops working after sign-out");
    const missing = await openPage(browser, problems, /not-a-page/);
    await missing.goto(`${base}/not-a-page/`, { waitUntil: "networkidle0" });
    ok((await text(missing)).includes("Page not found"), "unknown pages have a helpful message");
    ok(problems.length === 0, `no script errors or missing files ${problems.join("; ")}`);
  } finally {
    await browser?.close();
    server?.kill();
    await fake.close();
  }
}

async function main() {
  await suite("/resolveops", true);
  // Last, so the build left in .next is the one that runs locally.
  await suite("", false);
  console.log(`\nAll ${checks} browser checks passed. Screenshots are in test-results.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
