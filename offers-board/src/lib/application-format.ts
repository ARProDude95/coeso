/** Shared by the admin needs-attention list and the applications table. */

/** Whole days an application has been waiting since it arrived. */
export function waitingDays(iso: string): number | null {
  const received = Date.parse(iso);
  if (!Number.isFinite(received)) return null;
  return Math.max(0, Math.floor((Date.now() - received) / 86_400_000));
}

/** "today", "1 day", "6 days"; "—" when the date cannot be read. */
export function formatWaiting(iso: string): string {
  const days = waitingDays(iso);
  if (days === null) return "—";
  if (days === 0) return "today";
  return days === 1 ? "1 day" : `${days} days`;
}

/** "3 Dec" — the received date in the admin applications table. */
export function formatReceived(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}
