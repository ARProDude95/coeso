import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccountsManager } from "@/components/accounts-manager";
import { ApplicationsFilters } from "@/components/applications-filters";
import { ApplicationsTable } from "@/components/applications-table";
import { DiscordSettings } from "@/components/discord-settings";
import { LogoutButton } from "@/components/logout-button";
import { MaintenanceTools } from "@/components/maintenance-tools";
import { NotifyBackfill } from "@/components/notify-backfill";
import { NotifyDigest } from "@/components/notify-digest";
import { NotifyTest } from "@/components/notify-test";
import { OfferForm } from "@/components/offer-form";
import { OffersTable } from "@/components/offers-table";
import { RestoreBackup } from "@/components/restore-backup";
import { formatWaiting } from "@/lib/application-format";
import { getSession } from "@/lib/auth";
import { ensureDailyBackup, lastBackupAt } from "@/lib/backup";
import { discordConfig, ensureWeeklyDigest, maskWebhook } from "@/lib/notify";
import { formatClosingDate, isTakingApplications } from "@/lib/offer-format";
import {
  applicationCountsByOffer,
  applicationStatusCounts,
  boardStats,
  closeExpiredOffers,
  countPrunableRows,
  listAccounts,
  listApplicationsPage,
  listAwaitingReply,
  listOffers,
  listPlacementsForApplications,
  offersWithApplications,
  purgeOldApplications,
  retentionWindowDays,
  type Application,
  type ApplicationStatus,
  type Offer,
} from "@/lib/store";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** An open offer with no closing date is called stale after this long. */
const STALE_DAYS = 14;

/** Why this offer is in the needs-attention list, in the owner's words. */
function staleReason(offer: Offer): string {
  if (offer.closes_at && !isTakingApplications(offer)) {
    return `closing date passed ${formatClosingDate(offer.closes_at)}`;
  }
  const days = Math.floor(
    (Date.now() - Date.parse(offer.created_at)) / 86_400_000,
  );
  return `open ${Number.isFinite(days) ? days : 0} days, no closing date`;
}

/** Applications read the same as the member-facing status wording. */
const STATUS_LABEL: Record<Application["status"], string> = {
  new: "Received",
  reviewing: "In review",
  shortlisted: "Shortlisted",
  hired: "Hired",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (session?.role !== "admin") redirect("/login");

  const params = await searchParams;
  const q = first(params.q).trim();
  const statusRaw = first(params.status);
  const status: ApplicationStatus | "all" = (
    ["new", "reviewing", "shortlisted", "hired"] as const
  ).includes(statusRaw as ApplicationStatus)
    ? (statusRaw as ApplicationStatus)
    : "all";
  const offerId = first(params.offer);
  const sort = first(params.sort) === "oldest" ? "oldest" : "newest";
  const requestedPage = Math.max(1, Number(first(params.page)) || 1);
  const filtersActive = Boolean(q || status !== "all" || offerId);
  const retentionDays = retentionWindowDays();

  // A passed closing day closes the offer for real, so the board and this page
  // stop disagreeing the moment the owner looks at either one.
  await closeExpiredOffers();

  const [
    offers,
    stats,
    accounts,
    counts,
    statusCounts,
    awaitingReply,
    filterOffers,
    applicationPage,
    retentionPreview,
    prunable,
    discord,
  ] = await Promise.all([
    listOffers({ includeClosed: true }),
    boardStats(),
    listAccounts(),
    applicationCountsByOffer(),
    applicationStatusCounts(),
    listAwaitingReply(10),
    offersWithApplications(),
    listApplicationsPage(
      { q, status, offerId: offerId || undefined, sort },
      { page: requestedPage, pageSize: 10 },
    ),
    purgeOldApplications(retentionDays, { dryRun: true }),
    countPrunableRows(),
    discordConfig(),
  ]);

  const notificationsOn = discord.source !== "none";
  const maskedWebhook = maskWebhook(discord.webhook);

  const placements = await listPlacementsForApplications(
    applicationPage.rows.map((application) => application.id),
  );

  // Still open, but nothing is happening: a fortnight with no closing date.
  const staleOffers = offers.filter((offer) => {
    if (offer.status !== "open") return false;
    if (offer.closes_at) return !isTakingApplications(offer);
    const posted = Date.parse(offer.created_at);
    return (
      Number.isFinite(posted) && Date.now() - posted > STALE_DAYS * 86_400_000
    );
  });

  const attention =
    staleOffers.length + statusCounts.new + statusCounts.reviewing;

  const unread = statusCounts.new;

  // At most one snapshot a day: the backup happens while the owner is here.
  const backup = await ensureDailyBackup();
  const backedUpAt = await lastBackupAt();

  // The same pattern for the Discord digest: a weekly post that needs no cron,
  // sent while the owner is looking at the board.
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  const digest = await ensureWeeklyDigest(
    host ? `${protocol}://${host}` : "",
  );

  const digestLine = digest.sent
    ? "Weekly digest sent just now."
    : digest.reason === "failed"
      ? "The weekly digest could not reach Discord; the next visit retries it."
      : digest.lastSentAt
        ? `Weekly digest last sent ${formatDateTime(digest.lastSentAt)}.`
        : "The weekly digest is ready.";

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-ember">
            Admin
          </p>
          <h1 className="mt-3 font-display text-4xl">Control room</h1>
          <p className="mt-2 text-sm text-mute">
            Signed in as{" "}
            <span className="font-mono text-paper">{session.username}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/audit" className="btn">
            Audit log
          </Link>
          <Link href="/results" className="btn">
            Results
          </Link>
          <Link href="/offers" className="btn">
            View board
          </Link>
          <LogoutButton />
        </div>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Open offers", stats.open, "warm"],
          ["Total offers", stats.total, "deep"],
          ["Members", accounts.length, "deep"],
          ["Applications", stats.applications, "sage"],
        ].map(([label, value, tone]) => (
          <div
            key={String(label)}
            data-tone={tone === "warm" ? undefined : String(tone)}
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

      {attention > 0 ? (
        <section className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-ember">
              Needs attention ({attention})
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
              Stale offers · applications awaiting a reply
            </p>
          </div>
          {staleOffers.length > 0 ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mute">
              These offers have been open {STALE_DAYS}+ days with no closing
              date. Set one so they close themselves, or close them by hand.
            </p>
          ) : null}
          {statusCounts.new + statusCounts.reviewing > 0 ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mute">
              {statusCounts.new + statusCounts.reviewing} applications are still
              waiting on a decision. The longest wait is first — move each one
              along from the status menu, or select several and move them at
              once in the applications table below.
            </p>
          ) : null}
          {staleOffers.length > 0 ? (
            <div className="mt-6">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
                Stale open offers ({staleOffers.length})
              </h3>
              {/* One fluid column: an auto grid track sized a long name to its
                  nowrap width and pushed the page sideways on a phone. */}
              <ul className="mt-3 grid grid-cols-1 gap-2">
                {staleOffers.map((offer) => (
                  <li
                    key={offer.id}
                    className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-paper">
                        {offer.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-mute">
                        {offer.company} · {staleReason(offer)}
                      </p>
                    </div>
                    <Link
                      href={`/admin/offers/${offer.id}`}
                      className="shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-mute underline decoration-line underline-offset-4 hover:text-paper"
                    >
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {awaitingReply.length > 0 ? (
            <div className="mt-6">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
                Waiting on your reply ({statusCounts.new + statusCounts.reviewing})
              </h3>
              {/* One fluid column: an auto grid track sized a long name to its
                  nowrap width and pushed the page sideways on a phone. */}
              <ul className="mt-3 grid grid-cols-1 gap-2">
                {awaitingReply.map((application) => (
                  <li
                    key={application.id}
                    className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-paper">
                        {application.account_username || application.name}
                        {" · "}
                        {application.offer_title ?? "—"}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-mute">
                        {STATUS_LABEL[application.status]} · waiting{" "}
                        {formatWaiting(application.created_at)}
                      </p>
                    </div>
                    <Link
                      href="#applications"
                      className="shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-mute underline decoration-line underline-offset-4 hover:text-paper"
                    >
                      Reply
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="mt-12">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
          Post an offer
        </h2>
        <div className="card mt-4 p-6">
          <OfferForm />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
          Offers ({offers.length})
        </h2>
        <OffersTable offers={offers} counts={counts} />
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
          Accounts ({accounts.length})
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mute">
          Only people you create here can sign in. Viewers can read the board
          and nothing else; accounts you disable or delete lose access
          immediately, and a password reset signs the old password out
          everywhere.
        </p>
        <div className="mt-4">
          <AccountsManager accounts={accounts} currentId={session.id} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
          Notifications
        </h2>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-mute">
          {notificationsOn
            ? `Each new application is posted to ${maskedWebhook}.`
            : "Notifications are off until a webhook is saved below."}
        </p>
        {notificationsOn ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-mute">
            {unread > 0 ? <NotifyBackfill unread={unread} /> : null}
            <NotifyTest />
          </div>
        ) : null}
        {notificationsOn ? (
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
            <NotifyDigest />
            <span>{digestLine}</span>
          </p>
        ) : null}
        <DiscordSettings
          configured={notificationsOn}
          masked={maskedWebhook}
          source={discord.source}
          mention={discord.mention}
        />
      </section>

      <section id="applications" className="mt-12 scroll-mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
            Applications ({statusCounts.all})
          </h2>
          {/* The two downloads wrap together, so a narrow screen never
              leaves one of them stranded on its own line. */}
          <span className="flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase tracking-[0.22em]">
            <a
              href="/api/applications/export"
              download
              className="text-ember underline decoration-ember/40 underline-offset-4 hover:text-paper"
            >
              Download CSV
            </a>
            <a
              href="/api/backup"
              download
              className="text-mute underline decoration-line underline-offset-4 hover:text-paper"
            >
              Full backup
            </a>
          </span>
        </div>
        <p className="mt-1 text-xs text-mute">
          {backup.ok && backedUpAt
            ? `Snapshot stored off the database: ${formatDateTime(backedUpAt)}. The last 14 daily snapshots are kept; take the full backup for a copy of your own.`
            : "No snapshot stored yet — the backup bucket is not attached to this environment. Download the full backup instead."}
        </p>

        <RestoreBackup />

        <ApplicationsFilters
          q={q}
          status={status}
          offerId={offerId}
          sort={sort}
          counts={statusCounts}
          offers={filterOffers}
        />

        {applicationPage.total === 0 ? (
          <p className="mt-6 text-sm text-mute">
            {filtersActive
              ? "No applications match these filters."
              : "No applications yet. They appear here as soon as a signed-in member applies from an offer page."}
          </p>
        ) : (
          <ApplicationsTable
            applications={applicationPage.rows}
            placements={placements}
            total={applicationPage.total}
            page={applicationPage.page}
            pageCount={applicationPage.pageCount}
            pageSize={applicationPage.pageSize}
          />
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
          Maintenance
        </h2>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-mute">
          A throwaway environment can be filled with review data, and applicant
          data is pruned on a {retentionDays}-day window.
        </p>
        <MaintenanceTools
          retentionDays={retentionDays}
          oldApplications={retentionPreview.count}
          housekeeping={{
            attempts: prunable.attempts,
            audit: prunable.audit,
            auditRows: prunable.auditRows,
          }}
        />
      </section>
    </main>
  );
}
