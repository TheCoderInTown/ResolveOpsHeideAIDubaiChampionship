import http from "node:http";
import type { AddressInfo } from "node:net";

export type FakeMode = "ok" | "wrong-route" | "made-up-number" | "bad-tools" | "never-finishes" | "bad-answer" | "slow" | "error";

type Body = { model: string; tool_choice: string; reasoning_effort?: string; tools: Array<{ function: { name: string } }>; messages: Array<{ role: string; content: string | null }> } & Record<string, unknown>;

const call = (name: string, args: unknown, index = 0) => ({ id: `call_${name}_${index}`, type: "function", function: { name, arguments: typeof args === "string" ? args : JSON.stringify(args) } });

/** Stands in for the OpenAI API, so automated tests cost nothing and can force failures. */
export async function startFakeModel(initial: FakeMode = "ok", port = 0) {
  const control = { mode: initial, delayMs: 0, requests: [] as Body[] };

  const server = http.createServer((request, response) => {
    let raw = "";
    request.on("data", (chunk) => (raw += chunk));
    request.on("end", async () => {
      const body = JSON.parse(raw) as Body;
      control.requests.push(body);
      const send = (message: unknown, finish: string, status = 200) => {
        response.writeHead(status, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ choices: [{ finish_reason: finish, message }], usage: { prompt_tokens: 1000, completion_tokens: 100 } }));
      };
      if (control.delayMs) await new Promise((resolve) => setTimeout(resolve, control.delayMs));
      if (control.mode === "slow") return void setTimeout(() => send({ content: "{}" }, "stop"), 1500);
      if (control.mode === "error") return send({ content: "sk-secret-in-error-body" }, "stop", 500);
      if (control.mode === "bad-answer") return send({ content: "Not JSON" }, "stop");

      const results = body.messages.filter((item) => item.role === "tool").map((item) => JSON.parse(item.content || "{}"));
      const ask = (calls: unknown[]) => send({ content: null, tool_calls: calls }, "tool_calls");
      if (control.mode === "never-finishes") return ask([call("get_disruption", {}, results.length)]);
      if (control.mode === "bad-tools" && results.length === 0) {
        return ask([call("send_email", { to: "supplier" }), call("compare_routes", "{not json"), call("check_documents", { reference: "RO-XX-0000" })]);
      }

      const matched = results.find((item) => item.shipments);
      if (!matched) return ask([call("get_disruption", {}), call("match_affected_shipments", {})]);
      const compared = results.filter((item) => item.routes);
      if (!compared.length) {
        return ask(matched.shipments.flatMap(({ reference }: { reference: string }, index: number) => [call("compare_routes", { reference }, index), call("check_documents", { reference }, index)]));
      }
      const shipments = compared.map((item) => {
        const route = item.routes.find((entry: { name: string }) => entry.name === item.recommendedByRules);
        const days = control.mode === "made-up-number" ? 777 : route.days;
        return {
          reference: item.reference,
          route: control.mode === "wrong-route" ? "Sohar landbridge" : route.name,
          explanation: `This route takes ${days} days and costs USD ${route.costUsd.toLocaleString("en-US")}. Update the documents to name ${route.dischargePort} first. You decide.`,
        };
      });
      send({ content: JSON.stringify({ summary: `${matched.count} shipments are affected. The drafts are ready for your decision.`, shipments }) }, "stop");
    });
  });

  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    control,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}
