import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

/**
 * Uptime probe: cheap, unauthenticated, and honest about the database. A
 * monitor can poll this every minute; a `degraded` answer means the Worker is
 * serving but D1 is not, which is exactly the failure a plain 200 would hide.
 */
export async function GET() {
  const started = Date.now();
  let database = "ok";

  try {
    const db = await getDb();
    await db.query("SELECT 1 AS ok");
  } catch {
    database = "error";
  }

  const healthy = database === "ok";
  return NextResponse.json(
    {
      ok: healthy,
      database,
      latencyMs: Date.now() - started,
      version: process.env.NEXT_PUBLIC_APP_VERSION ?? "unknown",
      checkedAt: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: { "cache-control": "no-store" },
    },
  );
}
