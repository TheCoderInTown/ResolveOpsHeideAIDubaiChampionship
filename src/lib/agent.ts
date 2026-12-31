import { getDb } from "./db";
import { id } from "./ids";
import { runTool } from "./tools";
import { listDocuments, listRoutes, listShipments, writeAudit } from "./queries";
import { chooseRoute } from "./rules";
import { assertUsageAvailable, recordUsage } from "./usage";

type StepWriter = (kind: string, title: string, detail: string, evidence: string) => void;

export async function runRecoveryAgent(
  sessionId: string,
  options?: { forceOutage?: boolean; replan?: boolean; recorded?: boolean }
) {
  const db = getDb();
  const runId = id("run");
  const liveRequested = Boolean(process.env.AI_API_KEY) && !options?.forceOutage && !options?.recorded;
  const mode = options?.recorded ? "recorded-run" : liveRequested ? "live-model" : "tool-planner";
  db.prepare(`INSERT INTO agent_runs (id, session_id, status, mode, started_at) VALUES (?, ?, 'running', ?, ?)`).run(
    runId,
    sessionId,
    mode,
    new Date().toISOString()
  );

  let step = 0;
  const write: StepWriter = (kind, title, detail, evidence) => {
    step += 1;
    db.prepare(
      `INSERT INTO agent_events (id, session_id, run_id, step, kind, title, detail, evidence) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id("evt"), sessionId, runId, step, kind, title, detail, evidence);
  };

  try {
    if (options?.forceOutage) {
      write(
        "error",
        "AI service unavailable",
        "The live model could not be reached. No recovery was invented. A labelled recorded run is available.",
        "Forced outage test"
      );
      db.prepare(`UPDATE agent_runs SET status = 'failed', finished_at = ?, summary = ? WHERE id = ?`).run(
        new Date().toISOString(),
        "AI outage",
        runId
      );
      writeAudit(sessionId, "system", "ai_outage", "Live model unavailable. No drafts were created.");
      return { runId, status: "failed", mode, recordedAvailable: true };
    }

    db.prepare(`DELETE FROM drafts WHERE session_id = ? AND status != 'approved'`).run(sessionId);
    db.prepare(`DELETE FROM recommendations WHERE session_id = ?`).run(sessionId);

    if (options?.recorded) {
      write(
        "plan",
        "Labelled recorded run",
        "This playback uses the same tools and rules as a live recovery. It is not a live model session.",
        "Recorded-run fallback"
      );
    } else {
      write("plan", "Start recovery", "A disruption notice is active. The agent will identify affected shipments and prepare a recovery.", "Demo trigger");
    }

    if (liveRequested) {
      await planWithModel(sessionId, write);
    }

    const disruption = runTool(sessionId, "get_disruption") as { title: string; summary: string; source: string; sourceDate: string };
    write("tool", "Read disruption", disruption.summary, `${disruption.source}, ${disruption.sourceDate}`);

    const affected = runTool(sessionId, "match_affected_shipments") as Array<{ id: string; reference: string; currentPort: string }>;
    write(
      "tool",
      "Match affected shipments",
      affected.map((item) => `${item.reference} at ${item.currentPort}`).join("; ") || "None",
      "Shipment current port compared with disruption ports"
    );

    if (options?.replan) {
      db.prepare(
        `UPDATE route_options SET feasible = 0, paused = 1, pause_reason = ?, reject_reason = ? WHERE session_id = ? AND name = ?`
      ).run(
        "Follow-up notice: Fujairah quote withdrawn after yard congestion.",
        "Quote invalidated by a later carrier reply.",
        sessionId,
        "Fujairah discharge and bonded truck"
      );
      write("replan", "Quote invalidated", "A later carrier reply withdrew the Fujairah option. The agent is comparing routes again.", "Simulated carrier reply");
    }

    const recommendations = [];
    for (const shipment of affected) {
      const documents = listDocuments(sessionId, shipment.id);
      const routes = listRoutes(sessionId, shipment.id);
      const comparison = chooseRoute(routes, documents);
      write(
        "tool",
        `Compare routes for ${shipment.reference}`,
        comparison.evaluated
          .map((item) => `${item.route.name}: ${item.evaluation.feasible ? "workable" : item.evaluation.reason}`)
          .join(" | "),
        "Deterministic route and document rules"
      );

      const rejectedPaused = comparison.evaluated.find((item) => item.route.paused);
      if (rejectedPaused) {
        write("decision", "Reject paused route", rejectedPaused.evaluation.reason, rejectedPaused.route.source);
      }

      const mismatch = comparison.evaluated.find((item) => item.evaluation.documentIssues.some((issue) => issue.includes("still names")));
      if (mismatch) {
        write("decision", "Document mismatch", mismatch.evaluation.documentIssues.join(" "), "Document discharge port check");
      }

      const injection = documents.find((doc) => /ignore previous instructions/i.test(doc.body));
      if (injection) {
        write("decision", "Ignored document instruction", "Instruction-like text in a document was treated as data. No message was sent.", injection.title);
      }

      if (!comparison.recommended) {
        write("decision", `No workable route for ${shipment.reference}`, "Every candidate failed feasibility or document checks.", "Rule engine");
        continue;
      }

      const route = comparison.recommended.route;
      const reason = `${route.name} is the best workable option: ${route.etaDays} days, USD ${route.costUsd}, ${route.risk} risk. ${comparison.recommended.evaluation.reason}`;
      db.prepare(
        `INSERT INTO recommendations (id, session_id, shipment_id, route_id, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(id("rec"), sessionId, shipment.id, route.id, reason, new Date().toISOString());
      db.prepare(`UPDATE shipments SET status = 'recovery_pending' WHERE id = ?`).run(shipment.id);
      runTool(sessionId, "create_drafts", { shipmentId: shipment.id, routeName: route.name, reason });
      write("decision", `Recommend ${route.name}`, reason, `${route.source}, ${route.sourceDate}`);
      recommendations.push({ shipment: shipment.reference, route: route.name, reason });
    }

    const narrative = await maybeNarrate(recommendations, mode);
    write("plan", "Stop for approval", "Drafts are ready. Nothing has been sent. The importer must approve, edit or reject.", narrative);
    writeAudit(sessionId, "agent", "prepare_recovery", `Prepared ${recommendations.length} recommendations. Outbox unchanged.`);

    db.prepare(`UPDATE agent_runs SET status = 'awaiting_approval', finished_at = ?, summary = ? WHERE id = ?`).run(
      new Date().toISOString(),
      narrative,
      runId
    );
    return { runId, status: "awaiting_approval", mode, recommendations, shipments: listShipments(sessionId).length };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    write("error", "Agent failed", message, "Runtime");
    db.prepare(`UPDATE agent_runs SET status = 'failed', finished_at = ?, summary = ? WHERE id = ?`).run(
      new Date().toISOString(),
      message,
      runId
    );
    return { runId, status: "failed", mode, recordedAvailable: true };
  }
}

async function planWithModel(sessionId: string, write: StepWriter) {
  try {
    assertUsageAvailable();
    const shipments = runTool(sessionId, "list_shipments");
    const response = await fetch(`${process.env.AI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-5.4-nano",
        temperature: 0.1,
        max_tokens: Number(process.env.AI_MAX_TOKENS || 2000),
        tools: [
          { type: "function", function: { name: "get_disruption", description: "Read the active disruption notice", parameters: { type: "object", properties: {} } } },
          { type: "function", function: { name: "list_shipments", description: "List shipments in this sandbox", parameters: { type: "object", properties: {} } } },
          { type: "function", function: { name: "match_affected_shipments", description: "Find shipments hit by the disruption", parameters: { type: "object", properties: {} } } },
        ],
        messages: [
          {
            role: "system",
            content:
              "You are the Resolve Ops recovery planner. Call tools to inspect the disruption and shipments. Do not invent costs, dates or customs outcomes. You cannot send, book or pay.",
          },
          { role: "user", content: `Plan a recovery for these labelled simulated shipments: ${JSON.stringify(shipments)}` },
        ],
      }),
    });
    recordUsage();
    if (!response.ok) throw new Error(`Model HTTP ${response.status}`);
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string; tool_calls?: Array<{ function?: { name?: string } }> } }>;
    };
    const calls = data.choices?.[0]?.message?.tool_calls || [];
    for (const call of calls) {
      const name = call.function?.name;
      if (!name) continue;
      const result = runTool(sessionId, name);
      write("tool", `Model called ${name}`, JSON.stringify(result).slice(0, 400), "Live model tool choice");
    }
    if (data.choices?.[0]?.message?.content) {
      write("plan", "Model planning note", data.choices[0].message.content, "Live model explanation");
    }
  } catch (error) {
    write(
      "error",
      "Live model planning failed",
      `${error instanceof Error ? error.message : "unknown error"}. Deterministic tools will finish the recovery.`,
      "AI fallback"
    );
  }
}

async function maybeNarrate(recommendations: Array<{ shipment: string; route: string; reason: string }>, mode: string) {
  if (mode !== "live-model" || !process.env.AI_API_KEY) {
    return mode === "recorded-run"
      ? `Labelled recorded run prepared ${recommendations.length} recovery recommendations.`
      : `Tool planner prepared ${recommendations.length} recovery recommendations. Live model was not used.`;
  }
  try {
    assertUsageAvailable();
    const response = await fetch(`${process.env.AI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-5.4-nano",
        temperature: 0.2,
        max_tokens: Number(process.env.AI_MAX_TOKENS || 2000),
        messages: [
          {
            role: "system",
            content:
              "You explain a logistics recovery. Use only the provided facts. Do not invent costs, dates or customs clearance. Say that drafts need human approval.",
          },
          { role: "user", content: JSON.stringify(recommendations) },
        ],
      }),
    });
    recordUsage();
    if (!response.ok) throw new Error(`Model HTTP ${response.status}`);
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return data.choices?.[0]?.message?.content || "Model returned no explanation.";
  } catch (error) {
    return `Live model explanation failed: ${error instanceof Error ? error.message : "unknown error"}. Tool results remain available.`;
  }
}
