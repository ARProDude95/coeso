import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { auditRestore, restoreBackup } from "@/lib/restore";

/**
 * Restore a downloaded backup. Admin only, and deliberately explicit about the
 * mode: `merge` adds what is missing, `replace` wipes the board's content
 * first. Accounts are never restored (the file has no password hashes), so
 * nobody gains or loses a login from this.
 */
const input = z.object({
  backup: z.unknown(),
  mode: z.enum(["merge", "replace"]).default("merge"),
});

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const result = await restoreBackup(parsed.data.backup, parsed.data.mode);
  await auditRestore(session.username, result);

  return NextResponse.json(result, {
    status: result.ok ? 200 : 400,
    headers: { "cache-control": "no-store" },
  });
}
