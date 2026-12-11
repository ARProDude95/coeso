"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * The restore half of the backup. The owner downloads a backup file, keeps it
 * somewhere safe, and can put it back here. Accounts are not touched (the file
 * has no password hashes), which is why this needs no extra confirmation
 * beyond choosing merge or replace.
 */
export function RestoreBackup() {
  const router = useRouter();
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function restore(file: File) {
    if (mode === "replace") {
      const typed = window.prompt(
        'Replace mode deletes every offer, application and placement on this board before restoring. Type REPLACE to continue.',
      );
      if (typed !== "REPLACE") return;
    }

    setBusy(true);
    setMessage("");
    setError("");

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setBusy(false);
      setError("That file is not valid JSON.");
      return;
    }

    const response = await fetch("/api/backup/restore", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ backup: parsed, mode }),
    });
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      issues?: string[];
      offers?: number;
      applications?: number;
      placements?: number;
      applicationsSkipped?: number;
    } | null;

    setBusy(false);

    if (!response.ok || !payload?.ok) {
      setError(
        payload?.issues?.length
          ? `Restore refused: ${payload.issues.slice(0, 3).join("; ")}`
          : payload?.error === "empty"
            ? "That backup has no offers or applications."
            : "Restore refused — the file is not a Coeso backup.",
      );
      return;
    }

    setMessage(
      `Restored ${payload.offers ?? 0} offers, ${payload.applications ?? 0} applications and ${
        payload.placements ?? 0
      } placements${
        payload.applicationsSkipped
          ? ` (${payload.applicationsSkipped} skipped — their offer is missing)`
          : ""
      }.`,
    );
    router.refresh();
  }

  return (
    <details className="card mt-4 p-5">
      <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.22em] text-mute hover:text-paper">
        Restore a backup
      </summary>
      <p className="mt-3 max-w-2xl text-xs leading-relaxed text-mute">
        Choose a backup file downloaded from this board. <strong>Merge</strong>{" "}
        adds what is missing and leaves current rows alone; <strong>replace</strong>{" "}
        clears the board&apos;s content first. Accounts and passwords are never
        touched, so nobody gains or loses a login.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div>
          <span className="label">Mode</span>
          <div className="flex gap-2">
            {(["merge", "replace"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                aria-pressed={mode === option}
                className={`pill ${
                  mode === option ? "border-ember/60 text-ember" : ""
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <label className={`btn ${busy ? "opacity-50" : "cursor-pointer"}`}>
          {busy ? "Restoring…" : "Choose backup file"}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void restore(file);
            }}
          />
        </label>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-xs text-ember">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="mt-3 text-xs text-ember">
          {message}
        </p>
      ) : null}
    </details>
  );
}
