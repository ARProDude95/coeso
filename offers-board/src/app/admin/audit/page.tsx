import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { countAuditEntries, listAuditEntries } from "@/lib/store";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

/** A pager link, or the same shape greyed out at either end of the log. */
function PageLink({
  href,
  children,
}: {
  href: string | null;
  children: string;
}) {
  if (!href) {
    return <span className="btn px-3 py-1.5 text-xs opacity-50">{children}</span>;
  }
  return (
    <Link href={href} className="btn px-3 py-1.5 text-xs">
      {children}
    </Link>
  );
}

function formatStamp(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Who changed what. Offers, applications, placements, accounts, the webhook,
 * restores and the retention sweep all write one row here, so a surprising
 * change on the board has an author and a time.
 */
export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const session = await getSession();
  if (session?.role !== "admin") redirect("/login");

  const raw = (await searchParams).page;
  const requested = Math.max(1, Number(Array.isArray(raw) ? raw[0] : raw) || 1);

  const total = await countAuditEntries();
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested, pageCount);
  const entries = await listAuditEntries({
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-ember">
            Admin
          </p>
          <h1 className="mt-3 font-display text-4xl">Audit log</h1>
          <p className="mt-2 max-w-xl text-sm text-mute">
            Every admin change, newest first: {total}{" "}
            {total === 1 ? "entry" : "entries"}. Password values are never
            recorded.
          </p>
        </div>
        <Link href="/admin" className="btn">
          Back to the control room
        </Link>
      </div>

      {entries.length === 0 ? (
        <p className="mt-8 text-sm text-mute">
          Nothing recorded yet. Offer, application, account and placement
          changes appear here as they happen.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-coal font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-mute">
                    {formatStamp(entry.created_at)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {entry.actor || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-[11px] text-ember">
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-paper/85">
                    {entry.target || "—"}
                  </td>
                  <td className="px-4 py-3 text-mute">{entry.detail || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 ? (
        <nav className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="eyebrow">
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {(page - 1) * PAGE_SIZE + entries.length} of {total}
          </p>
          <div className="flex items-center gap-2">
            <PageLink
              href={
                page > 1
                  ? page === 2
                    ? "/admin/audit"
                    : `/admin/audit?page=${page - 1}`
                  : null
              }
            >
              Previous
            </PageLink>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
              Page {page} of {pageCount}
            </span>
            <PageLink href={page < pageCount ? `/admin/audit?page=${page + 1}` : null}>
              Next
            </PageLink>
          </div>
        </nav>
      ) : null}
    </main>
  );
}
