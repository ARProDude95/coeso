import { z } from "zod";
import { getDb } from "./db";
import { logAudit } from "./store";

/**
 * Restoring a downloaded backup.
 *
 * Backups deliberately carry no password hashes, so accounts are never
 * restored — sign-in stays exactly as it is on this deployment. What is
 * restored is the board's content: offers, applications and the placement
 * ledger.
 *
 * `replace` wipes offers (which cascades to applications and placements) and
 * writes the backup back. `merge` inserts what is missing and leaves existing
 * rows alone, which is the safe choice when the board has moved on.
 *
 * Every row is validated before anything is written, so a corrupt file is
 * refused instead of half-applied.
 */

const offerRow = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(1).max(140),
  company: z.string().min(1).max(120),
  role_type: z.enum(["setter", "closer", "both"]),
  commission: z.string().max(140),
  pay_type: z.string().max(80),
  description: z.string().max(4000),
  requirements: z.string().max(4000).default(""),
  status: z.enum(["open", "closed"]).default("open"),
  featured: z.coerce.number().int().default(0),
  closes_at: z.string().max(10).nullable().default(null),
  created_at: z.string().min(1).max(40),
});

const applicationRow = z.object({
  id: z.string().min(1).max(80),
  offer_id: z.string().min(1).max(80),
  name: z.string().max(120).default(""),
  email: z.string().max(200).default(""),
  discord: z.string().max(80).default(""),
  experience: z.string().max(400).default(""),
  availability_hours: z.coerce.number().int().min(1).max(80).default(1),
  message: z.string().max(2000).default(""),
  status: z.enum(["new", "reviewing", "shortlisted", "hired"]).default("new"),
  account_id: z.string().max(80).nullable().default(null),
  account_username: z.string().max(80).default(""),
  created_at: z.string().min(1).max(40),
});

const placementRow = z.object({
  id: z.string().min(1).max(80),
  application_id: z.string().min(1).max(80),
  offer_id: z.string().min(1).max(80),
  commission_cents: z.coerce.number().int().min(0).default(0),
  contract_cents: z.coerce.number().int().min(0).default(0),
  start_date: z.string().max(10),
  still_in_role: z.coerce.number().int().default(1),
  created_at: z.string().min(1).max(40),
  updated_at: z.string().max(40).default(""),
});

const payloadSchema = z.object({
  app: z.literal("coeso-offers-board"),
  version: z.union([z.literal(1), z.literal(2)]),
  generated_at: z.string().min(1).max(40),
  offers: z.array(z.unknown()),
  applications: z.array(z.unknown()),
  // Account rows are read only to count what was skipped: the file has no
  // password hashes, so restoring them would be meaningless.
  accounts: z.array(z.unknown()).optional().default([]),
  // Version 1 backups predate the ledger.
  placements: z.array(z.unknown()).optional().default([]),
});

export type RestoreMode = "merge" | "replace";

export type RestoreResult =
  | {
      ok: true;
      mode: RestoreMode;
      offers: number;
      applications: number;
      placements: number;
      /** Account rows in the file are ignored on purpose. */
      accountsSkipped: number;
      /** Applications whose offer is not in the backup or the database. */
      applicationsSkipped: number;
    }
  | {
      ok: false;
      error: "invalid" | "empty";
      issues?: string[];
    };

function parseRows<T>(
  rows: unknown[],
  schema: z.ZodType<T>,
  label: string,
): { rows: T[]; issues: string[] } {
  const parsed: T[] = [];
  const issues: string[] = [];
  rows.forEach((row, index) => {
    const result = schema.safeParse(row);
    if (result.success) parsed.push(result.data);
    else issues.push(`${label}[${index}]: ${result.error.issues[0]?.message ?? "invalid"}`);
  });
  return { rows: parsed, issues };
}

export async function restoreBackup(
  raw: unknown,
  mode: RestoreMode,
): Promise<RestoreResult> {
  const shape = payloadSchema.safeParse(raw);
  if (!shape.success) {
    return {
      ok: false,
      error: "invalid",
      issues: shape.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    };
  }

  const data = shape.data;

  const offers = parseRows(data.offers, offerRow, "offers");
  const applications = parseRows(data.applications, applicationRow, "applications");
  const placements = parseRows(data.placements, placementRow, "placements");

  const issues = [...offers.issues, ...applications.issues, ...placements.issues];
  if (issues.length > 0) return { ok: false, error: "invalid", issues };
  if (offers.rows.length === 0 && applications.rows.length === 0) {
    return { ok: false, error: "empty" };
  }

  const db = await getDb();

  if (mode === "replace") {
    // Applications and placements cascade with their offer.
    await db.query("DELETE FROM placements");
    await db.query("DELETE FROM applications");
    await db.query("DELETE FROM offers");
  }

  const offerIds = new Set<string>();
  for (const offer of offers.rows) {
    await db.query(
      `INSERT OR IGNORE INTO offers (
         id, title, company, role_type, commission, pay_type, description,
         requirements, status, featured, closes_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        offer.id,
        offer.title,
        offer.company,
        offer.role_type,
        offer.commission,
        offer.pay_type,
        offer.description,
        offer.requirements,
        offer.status,
        offer.featured,
        offer.closes_at,
        offer.created_at,
      ],
    );
    offerIds.add(offer.id);
  }

  // Offers already on the board count too, so a merge can add applications to
  // them without re-listing every offer.
  const existingOffers = await db.query("SELECT id FROM offers");
  for (const row of existingOffers.rows as Array<{ id: string }>) {
    offerIds.add(row.id);
  }

  // The backup has no password hashes, so an account id from another
  // deployment is meaningless here: keep the username, drop the link.
  const accounts = await db.query("SELECT id FROM accounts");
  const accountIds = new Set(
    (accounts.rows as Array<{ id: string }>).map((row) => row.id),
  );

  let applicationsWritten = 0;
  let applicationsSkipped = 0;
  const applicationIds = new Set<string>();

  for (const application of applications.rows) {
    if (!offerIds.has(application.offer_id)) {
      applicationsSkipped += 1;
      continue;
    }
    const accountId =
      application.account_id && accountIds.has(application.account_id)
        ? application.account_id
        : null;

    await db.query(
      `INSERT OR IGNORE INTO applications (
         id, offer_id, name, email, discord, experience, availability_hours,
         message, status, account_id, account_username, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        application.id,
        application.offer_id,
        application.name,
        application.email,
        application.discord,
        application.experience,
        application.availability_hours,
        application.message,
        application.status,
        accountId,
        application.account_username,
        application.created_at,
      ],
    );
    applicationIds.add(application.id);
    applicationsWritten += 1;
  }

  const existingApplications = await db.query("SELECT id FROM applications");
  for (const row of existingApplications.rows as Array<{ id: string }>) {
    applicationIds.add(row.id);
  }

  let placementsWritten = 0;
  for (const placement of placements.rows) {
    if (
      !applicationIds.has(placement.application_id) ||
      !offerIds.has(placement.offer_id)
    ) {
      continue;
    }
    await db.query(
      `INSERT OR IGNORE INTO placements (
         id, application_id, offer_id, commission_cents, contract_cents,
         start_date, still_in_role, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        placement.id,
        placement.application_id,
        placement.offer_id,
        placement.commission_cents,
        placement.contract_cents,
        placement.start_date,
        placement.still_in_role,
        placement.created_at,
        placement.updated_at || placement.created_at,
      ],
    );
    placementsWritten += 1;
  }

  return {
    ok: true,
    mode,
    offers: offers.rows.length,
    applications: applicationsWritten,
    placements: placementsWritten,
    accountsSkipped: data.accounts.length,
    applicationsSkipped,
  };
}

/** The route records the restore; this keeps the audit shape in one place. */
export async function auditRestore(actor: string, result: RestoreResult) {
  await logAudit({
    actor,
    action: "backup.restored",
    target: result.ok ? result.mode : "refused",
    detail: result.ok
      ? `${result.offers} offers · ${result.applications} applications · ${result.placements} placements`
      : (result.issues?.slice(0, 3).join("; ") ?? result.error),
  });
}
