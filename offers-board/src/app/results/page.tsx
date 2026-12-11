import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatClosingDate } from "@/lib/offer-format";
import { listPlacements } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Results — Coeso Offers Board",
  description:
    "The placements the board has produced: roles, start dates, commission and contract value. The member placed is never named.",
};

/**
 * The board's results, for signed-in members: what the offer was, when the
 * role started, what it paid and whether the member is still in it. The query
 * never reads an account or an application's member fields, so there is no
 * identity on this page to leak.
 */
export default async function ResultsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const placements = await listPlacements();

  const commission = placements.reduce(
    (total, placement) => total + placement.commission_cents,
    0,
  );
  const contract = placements.reduce(
    (total, placement) => total + placement.contract_cents,
    0,
  );
  const inRole = placements.filter(
    (placement) => placement.still_in_role === 1,
  ).length;

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-ember">
            Results
          </p>
          <h1 className="mt-3 font-display text-4xl">
            Hired, not just listed.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-mute">
            Every placement recorded on the board, and the commission it
            earned. Only the offer and the figures are shown — the member
            placed is never named here.
          </p>
        </div>
        <Link
          href={session.role === "admin" ? "/admin" : "/offers"}
          className="btn"
        >
          {session.role === "admin" ? "Control room" : "Back to the board"}
        </Link>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Placements", String(placements.length), "warm"],
          ["Combined commission", formatMoney(commission), "deep"],
          ["Contract value", formatMoney(contract), "deep"],
          ["Still in role", `${inRole}/${placements.length}`, "sage"],
        ].map(([label, value, tone]) => (
          <div
            key={label}
            data-tone={tone === "warm" ? undefined : tone}
            className="stat-tile px-5 py-4"
          >
            <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
              {label}
            </dt>
            <dd
              className={`mt-2 font-display text-3xl ${
                tone === "warm" ? "text-ember" : "text-paper"
              }`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {placements.length === 0 ? (
        <div className="card mt-8 p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
            Nothing placed yet
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-mute">
            Placements appear here as soon as an application is marked hired
            and Coeso’s Owner records the commission and start date in the
            Control room.
          </p>
          <Link
            href={session.role === "admin" ? "/admin#applications" : "/offers"}
            className="mt-4 inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-ember underline decoration-ember/40 underline-offset-4 hover:text-paper"
          >
            {session.role === "admin" ? "Open the applications table" : "See the live offers"}
          </Link>
        </div>
      ) : (
        <section className="mt-8">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
            Placements ({placements.length})
          </h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-coal font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
                <tr>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Offer</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Contract value</th>
                  <th className="px-4 py-3">In role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {placements.map((placement) => (
                  <tr key={placement.id}>
                    <td className="px-4 py-3 text-mute">
                      {formatClosingDate(placement.start_date)}
                    </td>
                    <td className="px-4 py-3">{placement.offer_title}</td>
                    <td className="px-4 py-3 text-mute">
                      {placement.offer_company}
                    </td>
                    <td className="px-4 py-3 text-ember">
                      {formatMoney(placement.commission_cents)}
                    </td>
                    <td className="px-4 py-3 text-mute">
                      {formatMoney(placement.contract_cents)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          placement.still_in_role === 1
                            ? "pill pill-sage"
                            : "pill"
                        }
                      >
                        {placement.still_in_role === 1 ? "In role" : "Left"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
