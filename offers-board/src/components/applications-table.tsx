"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import { ApplicantProfile } from "@/components/applicant-profile";
import { ApplicationStatus } from "@/components/application-status";
import { CopyApplication } from "@/components/copy-application";
import { Pager } from "@/components/pager";
import { PlacementEditor } from "@/components/placement-editor";
import { useToast } from "@/components/toast";
import { formatReceived, formatWaiting } from "@/lib/application-format";
import type {
  Application,
  ApplicationStatus as Status,
  Placement,
} from "@/lib/store";

/** A table cell turns into a labelled block on a phone, not a scroll area. */
const CELL = "block px-0 py-1 md:table-cell md:px-4 md:py-3";
const CELL_LABEL =
  "before:mb-1 before:block before:content-[attr(data-label)] before:font-mono before:text-[9px] before:uppercase before:tracking-[0.2em] before:text-mute md:before:hidden";

const BULK: Array<{ status: Status; label: string }> = [
  { status: "reviewing", label: "Reviewing" },
  { status: "shortlisted", label: "Shortlisted" },
  { status: "hired", label: "Hired" },
];

/**
 * Ten applications per page, chosen by SQL. Search, status and offer filters
 * are URL parameters handled server-side, so they cover every application
 * rather than the ten on screen. Selection applies to the current page only,
 * and is cleared when the page changes.
 */
export function ApplicationsTable({
  applications,
  placements,
  total,
  page,
  pageCount,
  pageSize,
}: {
  applications: Application[];
  placements: Placement[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const placementsByApplication = useMemo(
    () => new Map(placements.map((placement) => [placement.application_id, placement])),
    [placements],
  );

  const pageStart = (page - 1) * pageSize;
  const allSelected =
    applications.length > 0 && applications.every((row) => selected.has(row.id));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((current) => {
      if (allSelected) {
        const next = new Set(current);
        for (const row of applications) next.delete(row.id);
        return next;
      }
      return new Set([...current, ...applications.map((row) => row.id)]);
    });
  }

  function goToPage(next: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (next <= 1) params.delete("page");
    else params.set("page", String(next));
    setSelected(new Set());
    const query = params.toString();
    router.push(`${pathname}${query ? `?${query}` : ""}#applications`);
  }

  async function applyToSelected(status: Status) {
    const ids = [...selected];
    if (ids.length === 0 || busy) return;

    setBusy(true);
    let failed = 0;
    for (const id of ids) {
      const response = await fetch(`/api/applications/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      }).catch(() => null);
      if (!response?.ok) failed += 1;
    }
    setBusy(false);

    if (failed > 0) {
      toast(
        `${ids.length - failed} moved, ${failed} could not be changed.`,
        "error",
      );
    } else {
      toast(
        `${ids.length} application${ids.length === 1 ? "" : "s"} moved to ${
          BULK.find((option) => option.status === status)?.label ?? status
        }.`,
      );
    }
    setSelected(new Set());
    router.refresh();
  }

  return (
    <>
      {selected.size > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-ember/40 bg-ember/10 px-4 py-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ember">
            {selected.size} selected
          </span>
          {BULK.map((option) => (
            <button
              key={option.status}
              type="button"
              disabled={busy}
              onClick={() => applyToSelected(option.status)}
              className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper underline decoration-line-bright underline-offset-4 hover:text-ember disabled:opacity-50"
            >
              → {option.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            disabled={busy}
            className="ml-auto font-mono text-[10px] uppercase tracking-[0.2em] text-mute underline decoration-line underline-offset-4 hover:text-paper"
          >
            Clear
          </button>
        </div>
      ) : null}

      <div className="mt-4 overflow-x-auto rounded-xl border border-line">
        <table className="block w-full text-left text-sm md:table md:min-w-[1080px]">
          <thead className="hidden bg-coal font-mono text-[10px] uppercase tracking-[0.2em] text-mute md:table-header-group">
            <tr>
              <th className="px-3 py-3">
                <input
                  type="checkbox"
                  aria-label="Select every application on this page"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="accent-[var(--color-ember)]"
                />
              </th>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Discord</th>
              <th className="px-4 py-3">Offer</th>
              <th className="px-4 py-3">Hours / wk</th>
              <th className="px-4 py-3">Received</th>
              <th className="px-4 py-3">Waiting</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-line md:table-row-group">
            {applications.map((application) => (
              <Fragment key={application.id}>
                <tr
                  className={`block px-4 py-3 md:table-row md:p-0 ${
                    selected.has(application.id) ? "bg-ember/5" : ""
                  }`}
                >
                  <td className="block px-0 pb-1 md:table-cell md:px-3 md:py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${application.name}`}
                      checked={selected.has(application.id)}
                      onChange={() => toggle(application.id)}
                      className="accent-[var(--color-ember)]"
                    />
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} align-top`}
                    data-label="Member"
                  >
                    <span className="font-mono">{application.name}</span>
                    <ApplicantProfile application={application} />
                    {application.message ? (
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-mute">
                        {application.message}
                      </p>
                    ) : null}
                  </td>
                  <td className={`${CELL} ${CELL_LABEL}`} data-label="Email">
                    <a
                      className="break-all text-ember underline"
                      href={`mailto:${application.email}`}
                    >
                      {application.email}
                    </a>
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} text-mute`}
                    data-label="Discord"
                  >
                    {application.discord}
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} text-mute`}
                    data-label="Offer"
                  >
                    {application.offer_title}
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} text-mute`}
                    data-label="Hours / wk"
                  >
                    {application.availability_hours}
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} text-mute`}
                    data-label="Received"
                  >
                    {formatReceived(application.created_at)}
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} text-mute`}
                    data-label="Waiting"
                  >
                    {formatWaiting(application.created_at)}
                  </td>
                  <td className={`${CELL} ${CELL_LABEL}`} data-label="Status">
                    <ApplicationStatus
                      id={application.id}
                      status={application.status}
                      offerId={application.offer_id}
                    />
                  </td>
                  <td
                    className={`${CELL} ${CELL_LABEL} text-right`}
                    data-label="Actions"
                  >
                    <CopyApplication application={application} />
                  </td>
                </tr>
                <PlacementEditor
                  applicationId={application.id}
                  hired={application.status === "hired"}
                  placement={placementsByApplication.get(application.id) ?? null}
                />
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <Pager
        page={page}
        pageCount={pageCount}
        label={
          total === 0
            ? "No applications match"
            : `Showing ${pageStart + 1}–${pageStart + applications.length} of ${total} ${
                total === 1 ? "application" : "applications"
              }`
        }
        onChange={goToPage}
      />
    </>
  );
}
