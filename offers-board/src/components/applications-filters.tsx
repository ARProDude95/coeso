"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SelectMenu } from "@/components/select-menu";
import type { ApplicationStatus } from "@/lib/store";

const STATUS_LABELS: Array<{ value: ApplicationStatus | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "hired", label: "Hired" },
];

/**
 * Search, status and offer filters for the admin applications table. They live
 * in the URL so the filter is shareable and the SQL query — not the browser —
 * decides which rows match. Changing any filter goes back to page one.
 */
export function ApplicationsFilters({
  q,
  status,
  offerId,
  sort,
  counts,
  offers,
}: {
  q: string;
  status: ApplicationStatus | "all";
  offerId: string;
  sort: "newest" | "oldest";
  counts: Record<ApplicationStatus | "all", number>;
  offers: Array<{ id: string; title: string; company: string }>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(q);
  const firstRender = useRef(true);

  function commit(patch: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    const query = params.toString();
    router.push(`${pathname}${query ? `?${query}` : ""}#applications`);
  }

  // Typing filters after a short pause, so each keystroke does not hit D1.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      if (search.trim() !== q) commit({ q: search.trim() || null });
    }, 350);
    return () => window.clearTimeout(timer);
    // `commit` closes over the current params on every render by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, q]);

  const offerOptions = [
    { value: "", label: "All offers" },
    ...offers.map((offer) => ({
      value: offer.id,
      label: `${offer.title} — ${offer.company}`,
    })),
  ];

  return (
    <div className="mt-4 flex flex-wrap items-end gap-3 border-b border-line pb-4">
      <div className="min-w-[200px] flex-1">
        <label className="label" htmlFor="application-search">
          Search
        </label>
        <input
          id="application-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, email, handle, offer…"
          className="field"
        />
      </div>

      <div className="w-full sm:w-64">
        <span className="label">Offer</span>
        <input type="hidden" value={offerId} readOnly />
        <SelectMenu
          label="Filter by offer"
          value={offerId}
          options={offerOptions}
          onChange={(value) => commit({ offer: value || null })}
        />
      </div>

      <div>
        <span className="label">Status</span>
        <div className="flex flex-wrap gap-2">
          {STATUS_LABELS.map((option) => {
            const active = status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  commit({ status: option.value === "all" ? null : option.value })
                }
                className={`pill ${
                  active ? "border-ember/60 text-ember" : "text-mute"
                }`}
              >
                {option.label}
                <span className="ml-1.5 font-mono text-[9px] text-mute/70">
                  {counts[option.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="label">Sort</span>
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em]">
          {(["newest", "oldest"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={sort === option}
              onClick={() => commit({ sort: option === "newest" ? null : option })}
              className={
                sort === option
                  ? "text-ember underline decoration-ember/40 underline-offset-4"
                  : "text-mute underline decoration-line underline-offset-4 hover:text-paper"
              }
            >
              {option === "newest" ? "Newest" : "Oldest"}
            </button>
          ))}
        </div>
      </div>

      {q || status !== "all" || offerId ? (
        <button
          type="button"
          onClick={() => {
            setSearch("");
            commit({ q: null, status: null, offer: null });
          }}
          className="font-mono text-[10px] uppercase tracking-[0.2em] text-mute underline decoration-line underline-offset-4 hover:text-ember"
        >
          Clear filters
        </button>
      ) : null}
    </div>
  );
}
