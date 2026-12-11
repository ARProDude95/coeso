import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { seedDemoBoard } from "@/lib/demo-seed";

/**
 * Fills a throwaway environment with a realistic board so the control room can
 * actually be reviewed. Admin only, one shot (a marker in `settings` makes a
 * second press a no-op), and it refuses to touch a board that already has
 * applications, so it can never bury real rows.
 */
export async function POST() {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await seedDemoBoard(session.username);
  return NextResponse.json(result, {
    status: result.ok ? 200 : 409,
    headers: { "cache-control": "no-store" },
  });
}
