import { getDb } from "./db";
import { id } from "./ids";
import { DEFAULT_MODEL, numbersAreTraceable, planWithModel, type ModelPlan } from "./model";
import { listDocuments, listRoutes, writeAudit } from "./queries";
import { chooseRoute, documentLooksLikeInstruction } from "./rules";
import { runTool } from "./tools";
import type { AgentEvent } from "./types";

/**
 * live-model        the AI model investigated and explained
 * planner-fallback  the AI model failed, so the built-in planner finished alone
 * tool-planner      no AI model is configured
 * recorded-run      labelled replay after an outage
 */
export type RunMode = "live-model" | "planner-fallback" | "tool-planner" | "recorded-run";

const FUJAIRAH = "Fujairah discharge and bonded truck";

export async function runRecoveryAgent(sessionId: string, options: { forceOutage?: boolean; replan?: boolean; recorded?: boolean } = {}) {
  const db = getDb();
  const runId = id("run");
  const useModel = Boolean(process.env.AI_API_KEY) && !options.forceOutage && !options.recorded;
  let mode: RunMode = options.recorded ? "recorded-run" : useModel ? "live-model" : "tool-planner";
  db.prepare(`INSERT INTO agent_runs (id, session_id, status, mode, started_at) VALUES (?, ?, 'running', ?, ?)`).run(runId, sessionId, mode, new Date().toISOString());

  let step = 0;
  const write = (kind: AgentEvent["kind"], title: string, detail: string, evidence: string) => {
    step += 1;
    db.prepare(`INSERT INTO agent_events (id, session_id, run_id, step, kind, title, detail, evidence) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(id("evt"), sessionId, runId, step, kind, title, detail, evidence);
  };
  const finish = (status: "awaiting_approval" | "failed", summary: string) =>
    db.prepare(`UPDATE agent_runs SET status = ?, mode = ?, finished_at = ?, summary = ? WHERE id = ?`).run(status, mode, new Date().toISOString(), summary, runId);

  try {
    if (options.forceOutage) {
      write("error", "AI service unavailable", "The AI service could not be reached. No recovery was invented. A labelled recorded run is available.", "Simulated outage");
      finish("failed", "The AI service could not be reached. The agent stopped and created no new drafts.");
      writeAudit(sessionId, "system", "ai_outage", "AI service unavailable. No new drafts were created.");
      return { runId, status: "failed" as const, mode, recordedAvailable: true };
    }

    db.prepare(`DELETE FROM drafts WHERE session_id = ? AND status != 'approved'`).run(sessionId);
    db.prepare(`DELETE FROM recommendations WHERE session_id = ?`).run(sessionId);

    if (options.recorded) {
      write("plan", "Labelled recorded run", "This replay uses the same tools and rules as a normal recovery. It is not a live AI session.", "Recorded-run fallback");
    } else {
      write("plan", "Start recovery", "A disruption notice is active. The agent will find affected shipments and prepare a recovery.", "Demo trigger");
    }

    // Apply the withdrawal first, so the AI model and the rules see the same facts.
    if (options.replan) {
      db.prepare(`UPDATE route_options SET feasible = 0, paused = 1, pause_reason = ?, reject_reason = ? WHERE session_id = ? AND name = ?`).run(
        "Follow-up notice: Fujairah quote withdrawn after yard congestion.",
        "Quote invalidated by a later carrier reply.",
        sessionId,
        FUJAIRAH
      );
      write("replan", "Quote invalidated", "A later carrier reply withdrew the Fujairah option. The agent is comparing routes again.", "Simulated carrier reply");
    }

    let plan: ModelPlan | null = null;
    if (useModel) {
      const model = process.env.AI_MODEL || DEFAULT_MODEL;
      try {
        plan = await planWithModel(sessionId, (item) => write("model", item.title, item.detail, `Tool chosen by ${model}`));
      } catch (error) {
        mode = "planner-fallback";
        write("error", "Built-in planner took over", `The AI model could not finish: ${error instanceof Error ? error.message : "unknown error"}. The built-in planner completed the recovery with the same rules.`, "AI fallback");
      }
    }

    const disruption = runTool(sessionId, "get_disruption") as { summary: string; source: string; sourceDate: string };
    write("tool", "Read disruption", disruption.summary, `${disruption.source}, ${disruption.sourceDate}`);

    const affected = runTool(sessionId, "match_affected_shipments") as Array<{ id: string; reference: string; currentPort: string }>;
    write("tool", "Match affected shipments", affected.map((item) => `${item.reference} at ${item.currentPort}`).join("; ") || "None", "Shipment's current port compared with the ports in the notice");

    const recommendations: Array<{ shipment: string; route: string; reason: string; explanation: string | null }> = [];
    for (const shipment of affected) {
      const documents = listDocuments(sessionId, shipment.id);
      const comparison = chooseRoute(listRoutes(sessionId, shipment.id), documents);
      write(
        "tool",
        `Compare routes for ${shipment.reference}`,
        comparison.evaluated.map((item) => `${item.route.name}: ${item.evaluation.feasible ? "workable" : item.evaluation.reason}`).join(" | "),
        "Fixed route and document rules"
      );

      const paused = comparison.evaluated.find((item) => item.route.paused && item.route.name !== FUJAIRAH);
      if (paused) write("decision", "Reject paused route", `${paused.route.name}. ${paused.evaluation.reason}`, `${paused.route.source}, ${paused.route.sourceDate}`);

      const injection = documents.find(documentLooksLikeInstruction);
      if (injection) write("decision", "Ignored document instruction", "Instruction-like text in a document was treated as data. No message was sent.", `${injection.title}, ${shipment.reference}`);

      if (!comparison.recommended) {
        write("decision", `No workable route for ${shipment.reference}`, "Every candidate failed the route or document checks.", "Rule engine");
        continue;
      }

      const { route, evaluation } = comparison.recommended;
      const mismatches = evaluation.documentIssues.filter((issue) => issue.includes("still names"));
      if (mismatches.length) write("decision", "Document mismatch", mismatches.join(" "), "Document discharge port check");

      const reason = `${route.name} is the best workable option: ${route.etaDays} days, USD ${route.costUsd.toLocaleString("en-US")}, ${route.risk} risk. ${evaluation.reason}`;
      const explanation = plan ? acceptExplanation(plan, shipment.reference, route.name, write) : null;
      db.prepare(`INSERT INTO recommendations (id, session_id, shipment_id, route_id, reason, explanation, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(id("rec"), sessionId, shipment.id, route.id, reason, explanation, new Date().toISOString());
      db.prepare(`UPDATE shipments SET status = 'recovery_pending' WHERE id = ?`).run(shipment.id);
      runTool(sessionId, "create_drafts", { shipmentId: shipment.id, routeName: route.name });
      write("decision", `Recommend ${route.name}`, reason, `Lowest score among workable routes, ${shipment.reference}`);
      recommendations.push({ shipment: shipment.reference, route: route.name, reason, explanation });
    }

    const counted = `${recommendations.length} recovery recommendation${recommendations.length === 1 ? "" : "s"}`;
    let summary = `Built-in planner prepared ${counted}. No AI model was used.`;
    if (mode === "recorded-run") summary = `Labelled recorded run prepared ${counted}.`;
    if (mode === "planner-fallback") summary = `The AI model was unavailable, so the built-in planner prepared ${counted}.`;
    if (plan) {
      const usable = plan.summary && numbersAreTraceable(plan.summary, plan.evidence);
      summary = usable ? plan.summary : `The AI model and rule engine prepared ${counted}.`;
    }

    write(
      "approval",
      "Stop for approval",
      "Drafts are ready. Nothing has been sent. The importer must approve, edit or reject.",
      plan ? `${plan.usage.requests} AI requests, ${(plan.usage.inputTokens + plan.usage.outputTokens).toLocaleString("en-US")} tokens` : "Approval gate"
    );
    writeAudit(sessionId, "agent", "prepare_recovery", `Prepared ${counted}. Outbox unchanged.`);
    finish("awaiting_approval", summary);
    return { runId, status: "awaiting_approval" as const, mode, recommendations, usage: plan?.usage ?? null };
  } catch (error) {
    console.error("Recovery run failed", error);
    write("error", "Agent stopped", "Something went wrong, so the agent stopped. Nothing was sent.", "Runtime");
    finish("failed", "Something went wrong, so the agent stopped. Nothing was sent.");
    return { runId, status: "failed" as const, mode, recordedAvailable: true };
  }
}

/** Shows the AI explanation only if it agrees with the rules and quotes real numbers. */
function acceptExplanation(plan: ModelPlan, reference: string, routeName: string, write: (kind: AgentEvent["kind"], title: string, detail: string, evidence: string) => void) {
  const item = plan.shipments.find((entry) => entry.reference === reference);
  if (!item?.explanation) return null;
  if (item.route !== routeName) {
    write("decision", "AI suggestion overruled", `The AI model suggested "${item.route.slice(0, 80)}" for ${reference}. The route rules decide, so ${routeName} stands.`, "Rule engine");
    return null;
  }
  if (!numbersAreTraceable(item.explanation, plan.evidence)) {
    write("decision", "AI explanation withheld", `The AI explanation for ${reference} quoted a number that is not in any tool result, so it is not shown.`, "Number check");
    return null;
  }
  return item.explanation;
}
