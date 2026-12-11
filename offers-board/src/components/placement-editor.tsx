"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { formatMoney, moneyInput, parseMoney } from "@/lib/money";
import { formatClosingDate, todayIso } from "@/lib/offer-format";
import type { Placement } from "@/lib/store";

/**
 * The placement ledger's editor, rendered as a second table row for a hired
 * application (so it can span the whole table). It appears on its own when the
 * owner hires from the status menu in the row above, and it never names the
 * member: the ledger is about the role and the money.
 */
export function PlacementEditor({
  applicationId,
  hired,
  placement: recorded,
}: {
  applicationId: string;
  hired: boolean;
  placement: Placement | null;
}) {
  const toast = useToast();
  const [hiredNow, setHiredNow] = useState(hired);
  const [placement, setPlacement] = useState<Placement | null>(recorded);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [commission, setCommission] = useState(moneyInput(recorded?.commission_cents ?? 0));
  const [contract, setContract] = useState(moneyInput(recorded?.contract_cents ?? 0));
  const [start, setStart] = useState(recorded?.start_date ?? "");
  const [inRole, setInRole] = useState((recorded?.still_in_role ?? 1) === 1);

  // Hired in the row above: this row is the next step, so it opens itself.
  useEffect(() => {
    function onHired(event: Event) {
      const detail = (event as CustomEvent<{ applicationId?: string }>).detail;
      if (detail?.applicationId !== applicationId) return;
      setHiredNow(true);
      setStart((value) => value || todayIso());
      setOpen(true);
    }

    window.addEventListener("coeso:application-hired", onHired);
    return () => window.removeEventListener("coeso:application-hired", onHired);
  }, [applicationId]);

  function edit() {
    setStart((value) => value || todayIso());
    setError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const commissionCents = parseMoney(commission);
    const contractCents = parseMoney(contract);
    if (commissionCents === null || contractCents === null) {
      setError("Enter the amounts as positive numbers, or 0.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) {
      setError("Pick the day the role started.");
      return;
    }

    setSaving(true);
    setError("");

    const response = await fetch("/api/placements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        application_id: applicationId,
        commission_earned: commissionCents / 100,
        contract_value: contractCents / 100,
        start_date: start,
        still_in_role: inRole,
      }),
    });

    const payload = (await response.json().catch(() => null)) as {
      placement?: Placement;
      error?: string;
    } | null;

    setSaving(false);

    if (!response.ok || !payload?.placement) {
      setError(
        payload?.error === "not_hired"
          ? "Mark the application hired again before recording its placement."
          : "Could not save the placement. Try again.",
      );
      toast("Could not save the placement. Try again.", "error");
      return;
    }

    setPlacement(payload.placement);
    setOpen(false);
    toast(
      `Placement recorded — ${formatMoney(
        payload.placement.commission_cents,
      )} commission.`,
    );
  }

  if (!hiredNow) return null;

  if (!open) {
    return (
      <tr className="block px-4 py-2.5 md:table-row md:p-0">
        <td
          colSpan={9}
          className="block bg-coal/40 md:table-cell md:px-4 md:py-2.5"
        >
          {/* At `md` the table can be wider than the window, so its content
              sticks left; on a phone the row is already a stacked block. */}
          <div className="flex flex-wrap items-center justify-between gap-2 md:sticky md:left-0 md:max-w-[calc(100vw-6rem)]">
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-mute">
              {placement ? (
                <>
                  Placed {formatClosingDate(placement.start_date)} ·{" "}
                  {formatMoney(placement.commission_cents)} commission ·{" "}
                  {placement.still_in_role
                    ? "still in the role"
                    : "no longer in the role"}
                </>
              ) : (
                "Hired — record the placement so it reaches the ledger."
              )}
            </p>
            <button
              type="button"
              onClick={edit}
              className="font-mono text-[10px] uppercase tracking-[0.2em] text-ember underline decoration-ember/40 underline-offset-4 hover:text-paper"
            >
              {placement ? "Edit placement" : "Record placement"}
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="block px-4 py-4 md:table-row md:p-0">
      <td
        colSpan={9}
        className="block bg-coal/40 md:table-cell md:px-4 md:py-5"
      >
        <form
          onSubmit={submit}
          className="flex flex-col gap-4 md:sticky md:left-0 md:max-w-[calc(100vw-6rem)]"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-ember">
              {placement ? "Edit placement" : "Record placement"}
            </p>
            <p className="text-[11px] text-mute">
              Results shows these figures and the offer — never the member.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="label">Commission earned (USD)</span>
              <input
                className="field"
                inputMode="decimal"
                placeholder="3200"
                value={commission}
                onChange={(event) => setCommission(event.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="label">Contract value (USD)</span>
              <input
                className="field"
                inputMode="decimal"
                placeholder="18000"
                value={contract}
                onChange={(event) => setContract(event.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="label">Start date</span>
              <input
                type="date"
                className="field"
                value={start}
                onChange={(event) => setStart(event.target.value)}
                required
              />
            </label>
            <label className="flex items-center gap-2 self-end pb-2.5">
              <input
                type="checkbox"
                checked={inRole}
                onChange={(event) => setInRole(event.target.checked)}
                className="h-4 w-4 accent-[var(--color-ember)]"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mute">
                Still in role
              </span>
            </label>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-xs text-ember"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary px-3 py-1.5 text-xs"
            >
              {saving ? "Saving…" : "Save placement"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-mono text-[10px] uppercase tracking-[0.2em] text-mute underline decoration-line underline-offset-4 hover:text-paper"
            >
              Cancel
            </button>
          </div>
        </form>
      </td>
    </tr>
  );
}
