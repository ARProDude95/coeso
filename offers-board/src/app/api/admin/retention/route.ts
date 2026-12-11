import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import {
  AUDIT_MAX_ROWS,
  AUDIT_RETENTION_DAYS,
  LOGIN_ATTEMPT_TTL_HOURS,
} from "@/lib/prune-limits";
import {
  countPrunableRows,
  logAudit,
  pruneStaleRows,
  purgeOldApplications,
  retentionWindowDays,
} from "@/lib/store";

/**
 * Maintenance: applicant data retention, and housekeeping of the bookkeeping
 * tables that would otherwise grow without limit.
 *
 * Applications are personal data: an email, a Discord handle and whatever the
 * member wrote. Keeping them forever is a liability, so this deletes
 * applications older than the retention window that did not turn into a hire.
 * Hired applications stay because the placement ledger is built on them.
 *
 * GET returns what would be deleted; POST with `confirm: true` deletes
 * applications, and POST with `target: "housekeeping"` drops expired sign-in
 * counters and audit rows. Housekeeping only removes rows past their limit, so
 * it needs no dry run of its own — GET already shows the counts.
 */
const input = z.object({
  target: z.enum(["applications", "housekeeping"]).default("applications"),
  days: z.coerce.number().int().min(30).max(3650).optional(),
  confirm: z.boolean().default(false),
});

export async function GET() {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const days = retentionWindowDays();
  const [preview, prunable] = await Promise.all([
    purgeOldApplications(days, { dryRun: true }),
    countPrunableRows(),
  ]);

  return NextResponse.json(
    {
      days,
      count: preview.count,
      cutoff: preview.cutoff,
      housekeeping: {
        ...prunable,
        auditDays: AUDIT_RETENTION_DAYS,
        auditMaxRows: AUDIT_MAX_ROWS,
        attemptHours: LOGIN_ATTEMPT_TTL_HOURS,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = input.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  if (parsed.data.target === "housekeeping") {
    const deleted = await pruneStaleRows(true);
    await logAudit({
      actor: session.username,
      action: "housekeeping.pruned",
      target: `${deleted.audit} audit rows`,
      detail: `${deleted.attempts} sign-in rows older than ${LOGIN_ATTEMPT_TTL_HOURS} hours`,
    });
    return NextResponse.json(
      { ok: true, deleted },
      { headers: { "cache-control": "no-store" } },
    );
  }

  if (!parsed.data.confirm) {
    return NextResponse.json({ error: "confirmation_required" }, { status: 400 });
  }

  const days = parsed.data.days ?? retentionWindowDays();
  const result = await purgeOldApplications(days);
  await logAudit({
    actor: session.username,
    action: "applications.purged",
    target: `${result.count} applications`,
    detail: `older than ${days} days, non-hired`,
  });

  return NextResponse.json(
    { ok: true, deleted: result.count, days, cutoff: result.cutoff },
    { headers: { "cache-control": "no-store" } },
  );
}
