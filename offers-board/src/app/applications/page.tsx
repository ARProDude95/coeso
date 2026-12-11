import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { getSession } from "@/lib/auth";
import {
  countApplicationsForAccount,
  listApplicationsForAccount,
  type ApplicationStatus,
} from "@/lib/store";

export const dynamic = "force-dynamic";

/** Ten per page. The query pages in SQL, so an old application is never
 *  dropped just because a member has applied to a lot of offers. */
const PAGE_SIZE = 10;

const STEPS: ApplicationStatus[] = ["new", "reviewing", "shortlisted", "hired"];

const COPY: Record<
  ApplicationStatus,
  { label: string; hint: string; active: boolean }
> = {
  new: {
    label: "Received",
    hint: "Waiting for Coeso to pick it up.",
    active: true,
  },
  reviewing: {
    label: "In review",
    hint: "Coeso is reading your application.",
    active: true,
  },
  shortlisted: {
    label: "Shortlisted",
    hint: "You are through the first cut — expect a message.",
    active: true,
  },
  hired: {
    label: "Hired",
    hint: "You got the role. The offer is closed.",
    active: false,
  },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function MyApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const raw = (await searchParams).page;
  const requested = Math.max(1, Number(Array.isArray(raw) ? raw[0] : raw) || 1);
  const total = await countApplicationsForAccount(session.id);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested, pageCount);
  const applications = await listApplicationsForAccount(session.id, {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  return (
    <main className="mx-auto max-w-4xl px-5">
      <section className="relative border-b border-line py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-0 h-52 w-[36rem] max-w-full"
          style={{
            background:
              "radial-gradient(closest-side, rgba(242,236,221,0.09), rgba(242,236,221,0))",
          }}
        />
        <p className="relative font-mono text-[11px] uppercase tracking-[0.35em] text-ember">
          Coeso · Offers Board
        </p>
        <h1 className="relative mt-5 font-display text-4xl leading-[0.95] sm:text-5xl">
          My applications
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-mute">
          Everything you have applied to, and where it stands right now. Only{" "}
          <span className="font-mono text-paper">{session.username}</span> and
          Coeso&rsquo;s Owner can see this list.
        </p>
      </section>

      {total === 0 ? (
        <EmptyState
          eyebrow="Nothing sent yet"
          title="Your applications will land here."
          body="Open an offer, apply in under a minute, and follow it from received to hired. Only you and Coeso’s Owner see this page."
          action={{ href: "/offers", label: "Browse offers" }}
        />
      ) : (
        <ul className="mt-8 divide-y divide-line">
          {applications.map((application) => {
            const copy = COPY[application.status];
            const reached = STEPS.indexOf(application.status);

            return (
              <li key={application.id} className="py-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.22em] text-mute">
                      {application.offer_company}
                    </p>
                    <h2 className="mt-1 font-display text-2xl leading-snug">
                      <Link
                        href={`/offers/${application.offer_id}`}
                        className="hover:text-ember"
                      >
                        {application.offer_title}
                      </Link>
                    </h2>
                    <p className="mt-1 text-xs text-mute">
                      Applied {formatDate(application.created_at)}
                      {application.offer_status === "closed"
                        ? " · offer closed"
                        : ""}
                    </p>
                  </div>
                  <span
                    className={
                      copy.active ? "pill border-ember/60 text-ember" : "pill pill-sage"
                    }
                  >
                    {copy.label}
                  </span>
                </div>

                <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em]">
                  {STEPS.map((step, index) => (
                    <li key={step} className="flex items-center gap-2">
                      {index > 0 ? (
                        <span
                          aria-hidden="true"
                          className={`inline-block h-px w-4 ${
                            index <= reached ? "bg-ember/60" : "bg-line"
                          }`}
                        />
                      ) : null}
                      <span
                        className={
                          index === reached
                            ? "text-ember"
                            : index < reached
                              ? "text-paper"
                              : "text-mute/50"
                        }
                      >
                        {COPY[step].label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-2 text-sm leading-relaxed text-mute">
                  {copy.hint}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {pageCount > 1 ? (
        <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="eyebrow">
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {(page - 1) * PAGE_SIZE + applications.length} of {total}
          </p>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Link
                href={page === 2 ? "/applications" : `/applications?page=${page - 1}`}
                className="btn px-3 py-1.5 text-xs"
              >
                Previous
              </Link>
            ) : (
              <span className="btn px-3 py-1.5 text-xs opacity-50">Previous</span>
            )}
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
              Page {page} of {pageCount}
            </span>
            {page < pageCount ? (
              <Link
                href={`/applications?page=${page + 1}`}
                className="btn px-3 py-1.5 text-xs"
              >
                Next
              </Link>
            ) : (
              <span className="btn px-3 py-1.5 text-xs opacity-50">Next</span>
            )}
          </div>
        </nav>
      ) : null}

      <div className="mt-12 border-t border-line pt-6">
        <Link
          href="/offers"
          className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute hover:text-paper"
        >
          ← Back to the board
        </Link>
      </div>
    </main>
  );
}
