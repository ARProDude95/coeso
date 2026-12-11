import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getApplication, logAudit, savePlacement } from "@/lib/store";
import { placementInput } from "@/lib/validation";

/**
 * Admin-only: record the placement that followed a hire. One per application,
 * and only while the application is hired — the ledger is a record of what the
 * board actually produced, not a forecast.
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = placementInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const application = await getApplication(parsed.data.application_id);
  if (!application) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (application.status !== "hired") {
    return NextResponse.json({ error: "not_hired" }, { status: 409 });
  }

  const placement = await savePlacement({
    applicationId: application.id,
    offerId: application.offer_id,
    commissionCents: parsed.data.commission_earned * 100,
    contractCents: parsed.data.contract_value * 100,
    startDate: parsed.data.start_date,
    stillInRole: parsed.data.still_in_role,
  });

  await logAudit({
    actor: session.username,
    action: "placement.saved",
    target: application.account_username || application.name,
    detail: `${(parsed.data.commission_earned / 100).toFixed(2)} commission`,
  });

  return NextResponse.json({ ok: true, placement });
}
