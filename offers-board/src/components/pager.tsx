"use client";

/**
 * One pager for the board grid and the admin offers table. With a single page
 * it renders nothing, so a small board looks exactly as it did before.
 */
export function Pager({
  page,
  pageCount,
  label,
  onChange,
}: {
  page: number;
  pageCount: number;
  /** What this page shows, e.g. "Showing 13–24 of 57 offers". */
  label: string;
  onChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
    >
      <p className="eyebrow" aria-live="polite">
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="btn px-3 py-1.5 text-xs"
        >
          Previous
        </button>
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
          Page {page} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
          className="btn px-3 py-1.5 text-xs"
        >
          Next
        </button>
      </div>
    </nav>
  );
}
