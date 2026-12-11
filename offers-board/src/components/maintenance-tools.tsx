"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AUDIT_MAX_ROWS,
  AUDIT_RETENTION_DAYS,
  LOGIN_ATTEMPT_TTL_HOURS,
} from "@/lib/prune-limits";

/** The demo seed, the retention sweep and housekeeping in the Control room. */
export function MaintenanceTools({
  retentionDays,
  oldApplications,
  housekeeping,
}: {
  retentionDays: number;
  oldApplications: number;
  housekeeping: { attempts: number; audit: number; auditRows: number };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"" | "seed" | "purge" | "prune">("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function seed() {
    setBusy("seed");
    setMessage("");
    setError("");

    const response = await fetch("/api/admin/seed-demo", { method: "POST" });
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      offers?: number;
      applications?: number;
      alreadySeeded?: boolean;
    } | null;

    setBusy("");
    if (!response.ok || !payload?.ok) {
      setError(
        payload?.error === "not_empty"
          ? "This board already has applications, so the demo data will not be added."
          : "Could not seed the demo board.",
      );
      return;
    }
    setMessage(
      payload.alreadySeeded
        ? "Demo data was already seeded on this board."
        : `Seeded ${payload.offers} offers and ${payload.applications} applications.`,
    );
    router.refresh();
  }

  async function purge() {
    if (
      !window.confirm(
        `Delete ${oldApplications} application${oldApplications === 1 ? "" : "s"} older than ${retentionDays} days? Hired applications are kept. This cannot be undone.`,
      )
    ) {
      return;
    }

    setBusy("purge");
    setMessage("");
    setError("");

    const response = await fetch("/api/admin/retention", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ days: retentionDays, confirm: true }),
    });
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      deleted?: number;
    } | null;

    setBusy("");
    if (!response.ok || !payload?.ok) {
      setError("Could not prune applications.");
      return;
    }
    setMessage(`Deleted ${payload.deleted ?? 0} old applications.`);
    router.refresh();
  }

  async function prune() {
    setBusy("prune");
    setMessage("");
    setError("");

    const response = await fetch("/api/admin/retention", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ target: "housekeeping" }),
    });
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      deleted?: { attempts?: number; audit?: number };
    } | null;

    setBusy("");
    if (!response.ok || !payload?.ok) {
      setError("Could not clean up the old rows.");
      return;
    }
    setMessage(
      `Cleaned up ${payload.deleted?.audit ?? 0} audit rows and ${payload.deleted?.attempts ?? 0} sign-in rows.`,
    );
    router.refresh();
  }

  const stale = housekeeping.attempts + housekeeping.audit;

  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      <div className="card p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
          Preview data
        </p>
        <p className="mt-2 text-xs leading-relaxed text-mute">
          Fill this board with eight offers, twelve applications and two
          placements so pagination, ageing and the ledger can be reviewed. It
          refuses to run on a board that already has applications.
        </p>
        <button
          type="button"
          onClick={seed}
          disabled={busy !== ""}
          className="btn mt-3"
        >
          {busy === "seed" ? "Seeding…" : "Seed demo data"}
        </button>
      </div>

      <div className="card p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
          Applicant retention
        </p>
        <p className="mt-2 text-xs leading-relaxed text-mute">
          Applications older than {retentionDays} days that did not become a hire
          are deleted. Hired applications stay for the placement ledger.
        </p>
        <button
          type="button"
          onClick={purge}
          disabled={busy !== "" || oldApplications === 0}
          className="btn mt-3"
        >
          {busy === "purge"
            ? "Deleting…"
            : oldApplications === 0
              ? "Nothing to delete"
              : `Delete ${oldApplications} old application${oldApplications === 1 ? "" : "s"}`}
        </button>
      </div>

      <div className="card p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">
          Housekeeping
        </p>
        <p className="mt-2 text-xs leading-relaxed text-mute">
          Sign-in counters are deleted {LOGIN_ATTEMPT_TTL_HOURS} hours after the
          last failure. The audit log keeps {AUDIT_RETENTION_DAYS} days, up to{" "}
          {AUDIT_MAX_ROWS.toLocaleString()} rows.
        </p>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
          {housekeeping.auditRows} logged · {housekeeping.audit} past the limit ·{" "}
          {housekeeping.attempts} old sign-ins
        </p>
        <button
          type="button"
          onClick={prune}
          disabled={busy !== "" || stale === 0}
          className="btn mt-3"
        >
          {busy === "prune"
            ? "Cleaning…"
            : stale === 0
              ? "Nothing to clean"
              : `Clean up ${stale} old row${stale === 1 ? "" : "s"}`}
        </button>
      </div>

      {error ? (
        <p role="alert" className="sm:col-span-2 md:col-span-3 text-xs text-ember">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="sm:col-span-2 md:col-span-3 text-xs text-ember">
          {message}
        </p>
      ) : null}
    </div>
  );
}
