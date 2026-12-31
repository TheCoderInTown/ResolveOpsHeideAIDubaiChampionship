import { resetDbFile } from "../src/lib/db.ts";
import { createSession } from "../src/lib/seed.ts";
import { runRecoveryAgent } from "../src/lib/agent.ts";
import { listDrafts, listOutbox, listShipments } from "../src/lib/queries.ts";
import { matchAffectedShipments } from "../src/lib/rules.ts";

async function main() {
  const runs = Number(process.env.DEMO_REPEAT || 10);
  let passed = 0;

  for (let index = 1; index <= runs; index += 1) {
    resetDbFile();
    const sessionId = createSession("demo", `repeat-${index}`);
    const result = await runRecoveryAgent(sessionId);
    const shipments = listShipments(sessionId);
    const matched = matchAffectedShipments(shipments, ["Khor Fakkan", "Fujairah", "Jebel Ali", "Sohar"]);
    const ok =
      result.status === "awaiting_approval" &&
      matched.length === 3 &&
      listDrafts(sessionId).length >= 6 &&
      listOutbox(sessionId).length === 0;
    if (!ok) {
      console.error(`Run ${index} failed`, result);
      process.exit(1);
    }
    passed += 1;
    console.log(`Run ${index}/${runs} passed via ${result.mode}`);
  }

  console.log(`Completed ${passed} consecutive recovery runs.`);
}

main();
