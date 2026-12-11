/*
 * Money in the placement ledger is stored as integer cents and shown in the
 * currency the board's own offers are written in (dollars). The formatter is
 * shared by the owner's editor and the Results page so both read the same.
 */
const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Cents → "$3,200" or "$3,200.50". Anything unreadable reads "$0". */
export function formatMoney(cents: number): string {
  return USD.format((Number.isFinite(cents) ? cents : 0) / 100);
}

/** "3,200.50" typed by the owner → cents, or null when it is not a number. */
export function parseMoney(value: string): number | null {
  const amount = Number.parseFloat(value.replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100);
}

/** Cents → a plain input value: "3200" instead of "3200.00". */
export function moneyInput(cents: number): string {
  if (!cents) return "";
  return (cents / 100).toFixed(2).replace(/\.?0+$/, "");
}
