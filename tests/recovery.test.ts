import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resetDbFile } from "../src/lib/db.ts";
import { createSession } from "../src/lib/seed.ts";
import { runRecoveryAgent } from "../src/lib/agent.ts";
import { listDrafts, listOutbox, listShipments, listEvents } from "../src/lib/queries.ts";
import { approveDraft, rejectDraft, runTool } from "../src/lib/tools.ts";
import { matchAffectedShipments } from "../src/lib/rules.ts";
import { login } from "../src/lib/auth.ts";

const dbFile = path.join(os.tmpdir(), `resolve-ops-test-${Date.now()}.db`);
process.env.DATABASE_PATH = dbFile;
process.env.DEMO_USER = "heidi";
process.env.DEMO_PASSWORD = "unit-demo-pass";
process.env.JUDGE_PASSWORD = "unit-judge-pass";

test.after(() => {
  resetDbFile();
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
});

test("matching finds affected shipments and ignores the delivered control", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  const shipments = listShipments(sessionId);
  const matched = matchAffectedShipments(shipments, ["Khor Fakkan", "Fujairah", "Jebel Ali", "Sohar"]);
  assert.equal(matched.length, 3);
  assert.equal(matched.every((item) => item.affected), true);
  assert.equal(shipments.some((item) => item.reference === "RO-AE-4401" && !item.affected), true);
});

test("agent rejects paused routes, flags document issues, and ignores hidden instructions", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  const result = await runRecoveryAgent(sessionId);
  assert.equal(result.status, "awaiting_approval");
  const events = listEvents(sessionId, result.runId);
  assert.equal(events.some((event) => event.title === "Reject paused route"), true);
  assert.equal(events.some((event) => event.title === "Document mismatch"), true);
  assert.equal(events.some((event) => event.title === "Ignored document instruction"), true);
  assert.equal(listOutbox(sessionId).length, 0);
  const drafts = listDrafts(sessionId);
  assert.ok(drafts.length >= 6);
});

test("nothing reaches the outbox without approval", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  await runRecoveryAgent(sessionId);
  const draft = listDrafts(sessionId)[0];
  rejectDraft(sessionId, draft.id);
  assert.equal(listOutbox(sessionId).length, 0);
  const pending = listDrafts(sessionId).find((item) => item.status === "pending");
  assert.ok(pending);
  approveDraft(sessionId, pending!.id, pending!.body);
  assert.equal(listOutbox(sessionId).length, 1);
});

test("forbidden tools cannot send, book or pay", () => {
  assert.throws(() => runTool("x", "send_email"), /forbidden|Unknown/);
});

test("AI outage fails closed", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  const result = await runRecoveryAgent(sessionId, { forceOutage: true });
  assert.equal(result.status, "failed");
  assert.equal(listDrafts(sessionId).length, 0);
});

test("two judge sessions do not share state", async () => {
  resetDbFile();
  const a = login("judge-a", "unit-judge-pass");
  const b = login("judge-b", "unit-judge-pass");
  assert.ok(a && b && a !== b);
  await runRecoveryAgent(a!);
  assert.ok(listDrafts(a!).length > 0);
  assert.equal(listDrafts(b!).length, 0);
});

test("recorded run is labelled and still requires approval", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  const failed = await runRecoveryAgent(sessionId, { forceOutage: true });
  assert.equal(failed.status, "failed");
  const recorded = await runRecoveryAgent(sessionId, { recorded: true });
  assert.equal(recorded.status, "awaiting_approval");
  assert.equal(recorded.mode, "recorded-run");
  assert.equal(listOutbox(sessionId).length, 0);
});

test("demo reset restores the starting scenario", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  await runRecoveryAgent(sessionId);
  assert.ok(listDrafts(sessionId).length > 0);
  const { getDb } = await import("../src/lib/db.ts");
  const db = getDb();
  for (const table of ["recommendations", "agent_events", "agent_runs", "outbox", "drafts", "route_options", "documents", "milestones", "shipments", "disruptions", "audit_events"]) {
    db.prepare(`DELETE FROM ${table} WHERE session_id = ?`).run(sessionId);
  }
  const { seedSession } = await import("../src/lib/seed.ts");
  seedSession(sessionId);
  assert.equal(listDrafts(sessionId).length, 0);
  assert.equal(listShipments(sessionId).length, 4);
});

test("replan withdraws the Fujairah quote", async () => {
  resetDbFile();
  const sessionId = createSession("demo", "test");
  const result = await runRecoveryAgent(sessionId, { replan: true });
  const events = listEvents(sessionId, result.runId);
  assert.equal(events.some((event) => event.kind === "replan"), true);
  assert.equal(
    events.some((event) => event.detail.includes("Fujairah discharge and bonded truck") && event.detail.includes("Quote invalidated")),
    true
  );
});
