import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { sendWeeklyDigest } from "@/lib/notify";

/**
 * Admin-only: send the weekly digest now. The Control room also sends it on
 * its own once a week; this forces one for the pipeline test, and it updates
 * the weekly marker so the automatic one waits another week.
 */
export async function POST(request: NextRequest) {
  if ((await getSession())?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await sendWeeklyDigest(new URL(request.url).origin, {
    force: true,
  });

  return NextResponse.json(result, {
    status: result.reason === "not_configured" ? 400 : 200,
    headers: { "cache-control": "no-store" },
  });
}
