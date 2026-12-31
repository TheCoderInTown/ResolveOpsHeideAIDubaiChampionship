import { NextResponse } from "next/server";
import { passwordsConfigured } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { BASE_PATH } from "@/lib/paths";

export const dynamic = "force-dynamic";

/** Public status for deployment checks. Never returns secrets or session data. */
export async function GET() {
  let database = "ok";
  try {
    getDb().prepare("SELECT 1").get();
  } catch {
    database = "error";
  }
  const ok = database === "ok" && passwordsConfigured();
  return NextResponse.json(
    {
      status: ok ? "ok" : "error",
      version: process.env.APP_VERSION,
      commit: process.env.APP_BUILD_COMMIT,
      basePath: BASE_PATH || "/",
      database,
      passwordsConfigured: passwordsConfigured(),
      modelConfigured: Boolean(process.env.AI_API_KEY),
      model: process.env.AI_API_KEY ? process.env.AI_MODEL || "gpt-6-luna" : null,
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
