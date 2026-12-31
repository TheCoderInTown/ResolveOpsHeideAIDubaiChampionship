import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { runRecoveryAgent } from "../src/lib/agent.ts";
import { clientAddress, isLoginBlocked, isSessionActive, login, recordLoginFailure, removeExpiredSessions } from "../src/lib/auth.ts";
import { getDb, resetDbFile } from "../src/lib/db.ts";
import { numbersAreTraceable } from "../src/lib/model.ts";
import { appUrl, normaliseBasePath } from "../src/lib/paths.ts";
import { latestRun, listDrafts, listEvents, listOutbox, listRecommendations, listShipments } from "../src/lib/queries.ts";
import { createSession, resetSession } from "../src/lib/seed.ts";
import { buildState } from "../src/lib/state.ts";
import { approveDraft, DraftError, rejectDraft } from "../src/lib/tools.ts";
import { sessionUsage } from "../src/lib/usage.ts";
import { startFakeModel, type FakeMode } from "./fake-model.ts";

const dbFile = path.join(os.tmpdir(), `resolve-ops-release-${process.pid}.db`);
process.env.DATABASE_PATH = dbFile;
const DAY = 24 * 60 * 60 * 1000;

test.beforeEach(() => {
  resetDbFile();
  Object.assign(process.env, { DEMO_USER: "heidi", DEMO_PASSWORD: "unit-demo-pass", JUDGE_PASSWORD: "unit-judge-pass", AI_API_KEY: "", AI_DAILY_REQUEST_CAP: "", AI_SESSION_REQUEST_CAP: "", AI_CALL_TIMEOUT_MS: "" });
});
test.after(() => resetDbFile());

const refusal = (status: number) => (error: unknown) => error instanceof DraftError && error.status === status;

test("a draft can be decided only once", async () => {
  const session = createSession("demo", "test");
  await runRecoveryAgent(session);
  const [first, second] = listDrafts(session);
  approveDraft(session, first.id);
  assert.throws(() => approveDraft(session, first.id), refusal(409));
  assert.throws(() => rejectDraft(session, first.id), refusal(409));
  rejectDraft(session, second.id);
  assert.throws(() => approveDraft(session, second.id), refusal(409));
  assert.equal(listOutbox(session).length, 1);
});

test("edits are saved, and blank or oversized messages are refused", async () => {
  const session = createSession("demo", "test");
  await runRecoveryAgent(session);
  const [draft] = listDrafts(session);
  assert.throws(() => approveDraft(session, draft.id, "   "), refusal(400));
  assert.throws(() => approveDraft(session, draft.id, "x".repeat(5001)), refusal(400));
  assert.equal(listOutbox(session).length, 0);
  approveDraft(session, draft.id, "Edited by the importer");
  assert.equal(listDrafts(session).find((item) => item.id === draft.id)?.body, "Edited by the importer");
});

test("drafts quote the recommended route and name the documents to change", async () => {
  const session = createSession("demo", "test");
  await runRecoveryAgent(session);
  const drafts = listDrafts(session);
  assert.equal(drafts.length, 6);
  for (const draft of drafts) {
    assert.match(draft.body, /SIMULATED COMMUNICATION/);
    assert.match(draft.body, draft.audience === "Carrier" ? /USD 2,650\nExpected time: 9 days/ : /to Fujairah[\s\S]*- Bill of lading/);
  }
});

test("one sandbox cannot decide another sandbox's draft", async () => {
  const owner = createSession("judge", "judge-a");
  const other = createSession("judge", "judge-b");
  await runRecoveryAgent(owner);
  assert.throws(() => approveDraft(other, listDrafts(owner)[0].id), refusal(404));
});

test("published, placeholder and missing passwords are refused", () => {
  for (const value of ["resolve-demo", "judge-demo", "replace-me", ""]) {
    process.env.DEMO_PASSWORD = value;
    process.env.JUDGE_PASSWORD = value;
    assert.equal(login("heidi", value), null);
    assert.equal(login("judge1", value), null);
  }
  process.env.DEMO_PASSWORD = "unit-demo-pass";
  assert.ok(login("heidi", "unit-demo-pass"));
  assert.equal(login("heidi", "wrong"), null);
});

test("sessions expire after seven days and are removed", () => {
  const session = createSession("demo", "test");
  assert.match(session, /^ses_[0-9a-f-]{36}$/);
  assert.equal(isSessionActive(session), true);
  assert.equal(isSessionActive(session, Date.now() + 8 * DAY), false);
  assert.equal(isSessionActive("ses_1234abcd"), false);
  assert.equal(removeExpiredSessions(Date.now() + 8 * DAY), 1);
  assert.equal(listShipments(session).length, 0);
});

test("ten failed sign-ins block one address for fifteen minutes", () => {
  for (let count = 0; count < 9; count += 1) recordLoginFailure("203.0.113.5");
  assert.equal(isLoginBlocked("203.0.113.5"), false);
  recordLoginFailure("203.0.113.5");
  assert.equal(isLoginBlocked("203.0.113.5"), true);
  assert.equal(isLoginBlocked("203.0.113.6"), false);
  assert.equal(isLoginBlocked("203.0.113.5", Date.now() + 16 * 60 * 1000), false);
  assert.equal(clientAddress(new Headers({ "x-forwarded-for": "spoofed, 203.0.113.5" })), "203.0.113.5");
});

test("paths work at the root and under a sub-path", () => {
  assert.equal(normaliseBasePath("/"), "");
  assert.equal(normaliseBasePath(undefined), "");
  assert.equal(normaliseBasePath("resolveops/"), "/resolveops");
  assert.equal(appUrl("api/login", ""), "/api/login/");
  assert.equal(appUrl("/api/login", "/resolveops"), "/resolveops/api/login/");
  assert.equal(appUrl("/", "/resolveops"), "/resolveops/");
  assert.equal(appUrl("/", ""), "/");
});

test("a database from before 1.0.0 is upgraded in place", () => {
  const old = new DatabaseSync(dbFile);
  old.exec("CREATE TABLE recommendations (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, shipment_id TEXT NOT NULL, route_id TEXT NOT NULL, reason TEXT NOT NULL, created_at TEXT NOT NULL)");
  old.close();
  const columns = getDb().prepare("PRAGMA table_info(recommendations)").all() as Array<{ name: string }>;
  assert.ok(columns.some((column) => column.name === "explanation"));
});

test("after a withdrawn quote the agent recommends waiting, and reset restores Fujairah", async () => {
  const session = createSession("demo", "test");
  await runRecoveryAgent(session, { replan: true });
  assert.ok(buildState(session).recoveries.every((item) => item.recommended.name === "Wait at current gateway"));
  resetSession(session);
  await runRecoveryAgent(session);
  const state = buildState(session);
  assert.equal(state.recoveries.length, 3);
  assert.ok(state.recoveries.every((item) => item.recommended.name === "Fujairah discharge and bonded truck"));
  assert.deepEqual(state.recoveries[0].recommended.documentsToUpdate, ["Commercial invoice", "Packing list", "Bill of lading"]);
});

test("numbers in AI text must come from a tool result", () => {
  assert.equal(numbersAreTraceable("9 days for USD 2,650", '{"days":9,"costUsd":2650}'), true);
  assert.equal(numbersAreTraceable("Saves 15 days", '{"days":9,"costUsd":2650}'), false);
  assert.equal(numbersAreTraceable("No figures here", ""), true);
});

async function withModel(mode: FakeMode, work: (session: string, fake: Awaited<ReturnType<typeof startFakeModel>>) => Promise<void>) {
  const fake = await startFakeModel(mode);
  Object.assign(process.env, { AI_API_KEY: "test-key", AI_BASE_URL: fake.url, AI_CALL_TIMEOUT_MS: "500" });
  try {
    await work(createSession("demo", "test"), fake);
  } finally {
    await fake.close();
  }
}
const titles = (session: string) => listEvents(session).map((event) => event.title);

test("live model investigates with read-only tools, then stops for approval", () =>
  withModel("ok", async (session, fake) => {
    const result = await runRecoveryAgent(session);
    assert.equal(result.mode, "live-model");
    assert.equal(result.status, "awaiting_approval");
    assert.equal(fake.control.requests.length, 3);
    assert.equal(sessionUsage(session), 3);
    const [request] = fake.control.requests;
    assert.equal(request.reasoning_effort, "none");
    assert.equal("temperature" in request || "max_tokens" in request, false);
    assert.deepEqual(request.tools.map((tool) => tool.function.name), ["get_disruption", "match_affected_shipments", "compare_routes", "check_documents"]);
    const recommendations = listRecommendations(session);
    assert.equal(recommendations.length, 3);
    assert.ok(recommendations.every((item) => item.explanation?.includes("2,650")));
    assert.ok(titles(session).includes("Ignored document instruction"));
    assert.equal(listOutbox(session).length, 0);
  }));

test("live model cannot override the route rules", () =>
  withModel("wrong-route", async (session) => {
    await runRecoveryAgent(session);
    assert.ok(titles(session).includes("AI suggestion overruled"));
    assert.ok(buildState(session).recoveries.every((item) => item.recommended.name.startsWith("Fujairah") && item.explanation === null));
  }));

test("AI text with a made-up number is withheld", () =>
  withModel("made-up-number", async (session) => {
    await runRecoveryAgent(session);
    assert.ok(titles(session).includes("AI explanation withheld"));
    assert.ok(listRecommendations(session).every((item) => item.explanation === null));
  }));

test("bad tool calls are refused and the run continues", () =>
  withModel("bad-tools", async (session) => {
    const result = await runRecoveryAgent(session);
    assert.equal(result.mode, "live-model");
    assert.ok(titles(session).includes("Refused an unavailable tool"));
    assert.equal(listOutbox(session).length, 0);
  }));

for (const mode of ["slow", "error", "bad-answer", "never-finishes"] as const) {
  test(`built-in planner finishes when the model fails: ${mode}`, () =>
    withModel(mode, async (session, fake) => {
      const result = await runRecoveryAgent(session);
      assert.equal(result.mode, "planner-fallback");
      assert.equal(result.status, "awaiting_approval");
      assert.equal(latestRun(session)?.mode, "planner-fallback");
      assert.equal(listDrafts(session).length, 6);
      assert.ok(fake.control.requests.length <= 6);
      assert.equal(JSON.stringify(listEvents(session)).includes("sk-secret"), false);
    }));
}

test("request limits stop model calls but not the recovery", () =>
  withModel("ok", async (session, fake) => {
    process.env.AI_SESSION_REQUEST_CAP = "2";
    assert.equal((await runRecoveryAgent(session)).mode, "planner-fallback");
    assert.equal(fake.control.requests.length, 2);
    resetSession(session);
    assert.equal(sessionUsage(session), 2, "a demo reset must not restore the allowance");
    process.env.AI_DAILY_REQUEST_CAP = "0";
    assert.equal((await runRecoveryAgent(createSession("demo", "other"))).mode, "planner-fallback");
    assert.equal(fake.control.requests.length, 2);
  }));

test("no real secret is stored in the example settings", () => {
  const example = fs.readFileSync(path.join(process.cwd(), ".env.example"), "utf8");
  assert.match(example, /^AI_API_KEY=\r?$/m);
});
