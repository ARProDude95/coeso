import { getDb, type Db, type SqlValue } from "./db";
import { todayIso } from "./offer-format";
import { hashPassword } from "./password";
import {
  AUDIT_MAX_ROWS,
  AUDIT_RETENTION_DAYS,
  LOGIN_ATTEMPT_TTL_HOURS,
} from "./prune-limits";
import type {
  ApplicationInput,
  OfferInput,
  ProfileInput,
} from "./validation";

export type RoleType = "setter" | "closer" | "both";

export interface Offer {
  id: string;
  title: string;
  company: string;
  role_type: RoleType;
  commission: string;
  pay_type: string;
  description: string;
  requirements: string;
  status: "open" | "closed";
  featured: number;
  /** Last calendar day (YYYY-MM-DD) that takes applications; null = no date. */
  closes_at: string | null;
  created_at: string;
}

export type ApplicationStatus = "new" | "reviewing" | "shortlisted" | "hired";

export interface Application {
  id: string;
  offer_id: string;
  offer_title?: string;
  offer_company?: string;
  offer_status?: "open" | "closed";
  offer_commission?: string;
  name: string;
  email: string;
  discord: string;
  experience: string;
  availability_hours: number;
  message: string;
  status: ApplicationStatus;
  account_id: string | null;
  account_username: string;
  /** Joined from the applicant's profile; null when they never filled one in. */
  profile_headline?: string | null;
  profile_location?: string | null;
  profile_skills?: string | null;
  profile_bio?: string | null;
  profile_loom_url?: string | null;
  profile_website_url?: string | null;
  created_at: string;
}

export interface Account {
  id: string;
  username: string;
  role: "admin" | "viewer";
  active: number;
  /** Bumped whenever the password changes or the account is disabled. */
  session_version: number;
  created_at: string;
  last_login_at: string | null;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}

export interface AccountWithPassword extends Account {
  password_hash: string;
}

export interface Profile {
  account_id: string;
  display_name: string;
  headline: string;
  bio: string;
  experience: string;
  /** Comma-separated; split for display. */
  skills: string;
  loom_url: string;
  website_url: string;
  location: string;
  updated_at: string;
}

export interface BoardStats {
  open: number;
  total: number;
  fresh: number;
  applications: number;
}

/**
 * One recorded hire. Money is stored in cents so totals never drift, and no
 * member identity is stored here: the application holds that link, and the
 * Results page reads only offers and figures.
 */
export interface Placement {
  id: string;
  application_id: string;
  offer_id: string;
  offer_title?: string;
  offer_company?: string;
  commission_cents: number;
  contract_cents: number;
  /** First day in the role, YYYY-MM-DD. */
  start_date: string;
  /** 1 while the placed member is still in the role. */
  still_in_role: number;
  created_at: string;
  updated_at: string;
}

const TABLES = [
  `CREATE TABLE IF NOT EXISTS offers (
     id          TEXT PRIMARY KEY,
     title       TEXT NOT NULL,
     company     TEXT NOT NULL,
     role_type   TEXT NOT NULL CHECK (role_type IN ('setter', 'closer', 'both')),
     commission  TEXT NOT NULL,
     pay_type    TEXT NOT NULL,
     description TEXT NOT NULL,
     requirements TEXT NOT NULL DEFAULT '',
     status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
     featured    INTEGER NOT NULL DEFAULT 0,
     closes_at   TEXT,
     created_at  TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS accounts (
     id              TEXT PRIMARY KEY,
     username        TEXT NOT NULL,
     password_hash   TEXT NOT NULL,
     role            TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
     active          INTEGER NOT NULL DEFAULT 1,
     session_version INTEGER NOT NULL DEFAULT 0,
     created_at      TEXT NOT NULL,
     last_login_at   TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS applications (
     id                 TEXT PRIMARY KEY,
     offer_id           TEXT NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
     name               TEXT NOT NULL,
     email              TEXT NOT NULL,
     discord            TEXT NOT NULL,
     experience         TEXT NOT NULL,
     availability_hours INTEGER NOT NULL,
     message            TEXT NOT NULL DEFAULT '',
     status             TEXT NOT NULL DEFAULT 'new',
     account_id         TEXT REFERENCES accounts(id) ON DELETE SET NULL,
     account_username   TEXT NOT NULL DEFAULT '',
     created_at         TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS settings (
     key        TEXT PRIMARY KEY,
     value      TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS profiles (
     account_id   TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
     display_name TEXT NOT NULL DEFAULT '',
     headline     TEXT NOT NULL DEFAULT '',
     bio          TEXT NOT NULL DEFAULT '',
     experience   TEXT NOT NULL DEFAULT '',
     skills       TEXT NOT NULL DEFAULT '',
     loom_url     TEXT NOT NULL DEFAULT '',
     website_url  TEXT NOT NULL DEFAULT '',
     location     TEXT NOT NULL DEFAULT '',
     updated_at   TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS placements (
     id               TEXT PRIMARY KEY,
     application_id   TEXT NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
     offer_id         TEXT NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
     commission_cents INTEGER NOT NULL DEFAULT 0,
     contract_cents   INTEGER NOT NULL DEFAULT 0,
     start_date       TEXT NOT NULL,
     still_in_role    INTEGER NOT NULL DEFAULT 1,
     created_at       TEXT NOT NULL,
     updated_at       TEXT NOT NULL
   )`,
  // Who did what: every admin mutation leaves one row here.
  `CREATE TABLE IF NOT EXISTS audit_log (
     id         TEXT PRIMARY KEY,
     actor      TEXT NOT NULL DEFAULT '',
     action     TEXT NOT NULL,
     target     TEXT NOT NULL DEFAULT '',
     detail     TEXT NOT NULL DEFAULT '',
     created_at TEXT NOT NULL
   )`,
  // Login throttling, so guessing a password is slow even without a proxy.
  `CREATE TABLE IF NOT EXISTS login_attempts (
     key          TEXT PRIMARY KEY,
     failures     INTEGER NOT NULL DEFAULT 0,
     first_at     TEXT NOT NULL,
     locked_until TEXT
   )`,
];

// Indexes are created after the column migration below, so a database that
// predates the account link still gets its applications index.
const INDEXES = [
  `CREATE INDEX IF NOT EXISTS offers_status_idx ON offers (status)`,
  `CREATE INDEX IF NOT EXISTS applications_offer_idx ON applications (offer_id)`,
  `CREATE INDEX IF NOT EXISTS applications_account_idx ON applications (account_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS accounts_username_idx ON accounts (lower(username))`,
  `CREATE INDEX IF NOT EXISTS placements_offer_idx ON placements (offer_id)`,
  `CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log (created_at)`,
  `CREATE INDEX IF NOT EXISTS applications_status_idx ON applications (status)`,
  `CREATE INDEX IF NOT EXISTS applications_created_idx ON applications (created_at)`,
];

/**
 * A member may hold only one application per offer. account_id is nullable on
 * rows that predate member applications, so the index is partial.
 */
const UNIQUE_INDEXES = [
  `CREATE UNIQUE INDEX IF NOT EXISTS applications_offer_account_idx
     ON applications (offer_id, account_id) WHERE account_id IS NOT NULL`,
];

const DEMO_OFFERS: Array<{
  title: string;
  company: string;
  role_type: RoleType;
  commission: string;
  pay_type: string;
  description: string;
  requirements: string;
  featured: boolean;
}> = [
  {
    title: "High-ticket closer — B2B SaaS",
    company: "Northwind Growth",
    role_type: "closer",
    commission: "18% of contract value",
    pay_type: "Commission only",
    description:
      "We book 40+ qualified demos a month for a $2.4k/mo retention platform aimed at agencies. You take the demos, run a structured discovery call and close on a two-call cycle.\n\nDeals close at 15–25% of annual contract value. Average cycle is 9 days.",
    requirements:
      "12+ months closing B2B deals over Zoom\nComfortable with a 2-call close and a 30% baseline\nReliable wired connection and a quiet room",
    featured: true,
  },
  {
    title: "Setter for a coaching offer (warm inbound)",
    company: "Halden & Co",
    role_type: "setter",
    commission: "$120 per held call + 2% deal bonus",
    pay_type: "Base + commission",
    description:
      "All leads are inbound from a paid funnel — no cold calling. Your job is to qualify, book, and hand off to two senior closers.\n\nTarget is 12 booked calls per week. Scripts, dialler and CRM seat are provided.",
    requirements:
      "Comfortable on the phone for 4–5 hours a day\nSets 12+ calls per week consistently\nWrites clean call notes",
    featured: false,
  },
  {
    title: "Full-cycle sales — DTC brand launch",
    company: "Palewood",
    role_type: "both",
    commission: "20% first order, 5% recurring for 6 months",
    pay_type: "Commission only",
    description:
      "One product, one market, one quarter. You own outreach through close for a DTC skincare launch, working directly with the founders.\n\nExpect a mix of inbound DM interest and outbound list work.",
    requirements:
      "Can build and run a small outbound list yourself\nAvailable 20+ hours per week\nTrack record in DTC or e-commerce is a plus",
    featured: false,
  },
  {
    title: "Closer — solar, pre-set appointments",
    company: "Lumen Field Energy",
    role_type: "closer",
    commission: "$900 per install + weekly draw",
    pay_type: "Base + commission",
    description:
      "Two appointments per day, pre-set and confirmed by our in-house setting team. In-home and Zoom track available.\n\nThis is a high-volume role: 4–6 closes per month expected from a 40-appointment calendar.",
    requirements:
      "Previous solar, home improvement or insurance closing\nCan travel within your metro area\nComfortable with a same-day close",
    featured: false,
  },
  {
    title: "Setter — agency retainers (US hours)",
    company: "Coeso Talent",
    role_type: "setter",
    commission: "$75 per qualified meeting",
    pay_type: "Commission only",
    description:
      "Outbound to agency owners for a $3k/mo white-label fulfilment service. Lists, dialler and opener scripts are supplied; you refine the pitch.",
    requirements:
      "Available 4 hours/day overlap with US Eastern\nComfortable with 100+ dials per day\nGood written English for follow-ups",
    featured: false,
  },
  {
    title: "Closer — partnerships programme",
    company: "Ridgeline Partners",
    role_type: "closer",
    commission: "12% of first-year fees",
    pay_type: "Commission only",
    description:
      "Warm intros only: our partnerships team qualifies every lead before it reaches you. You run the call, scope the engagement and close with a founder on stand-by.\n\nExpect 8–10 qualified conversations a month.",
    requirements:
      "Experience selling services or consulting\nCan run a scoping call without a script\nWrites proposals the same day",
    featured: false,
  },
];

function isoDaysFromNow(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

let ready: Promise<void> | null = null;

async function ensureReady(): Promise<void> {
  ready ??= bootstrap().catch((error: unknown) => {
    ready = null;
    throw error;
  });
  await ready;
}

/**
 * The API refuses a second application, but two tabs submitting at the same
 * moment can both pass that check, so a unique index is the real guard. Any
 * duplicates that predate the index are collapsed onto the earliest one first —
 * once, recorded in settings — so the index can be created.
 */
async function collapseDuplicateApplications(db: Db): Promise<void> {
  const marker = "applications_unique_v1";
  const marked = await db.query(
    "SELECT value FROM settings WHERE key = ? LIMIT 1",
    [marker],
  );
  if (marked.rows.length > 0) return;

  await db.query(
    `DELETE FROM applications
      WHERE account_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM applications earlier
           WHERE earlier.offer_id = applications.offer_id
             AND earlier.account_id = applications.account_id
             AND (earlier.created_at < applications.created_at
                  OR (earlier.created_at = applications.created_at
                      AND earlier.id < applications.id))
        )`,
  );
  await db.query(
    "INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)",
    [marker, new Date().toISOString(), new Date().toISOString()],
  );
}

async function bootstrap(): Promise<void> {
  const db = await getDb();
  for (const statement of TABLES) {
    await db.query(statement);
  }

  await migrate(db);

  for (const statement of INDEXES) {
    await db.query(statement);
  }

  await collapseDuplicateApplications(db);

  for (const statement of UNIQUE_INDEXES) {
    await db.query(statement);
  }

  await seedAdmin(db);

  if (process.env.SEED_DEMO_DATA === "false") return;

  const count = await db.query("SELECT COUNT(*) AS count FROM offers");
  if (Number(count.rows[0]?.count ?? 0) > 0) return;

  for (const [index, offer] of DEMO_OFFERS.entries()) {
    await db.query(
      `INSERT INTO offers (
         id, title, company, role_type, commission, pay_type, description,
         requirements, status, featured, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
      [
        crypto.randomUUID(),
        offer.title,
        offer.company,
        offer.role_type,
        offer.commission,
        offer.pay_type,
        offer.description,
        offer.requirements,
        offer.featured ? 1 : 0,
        isoDaysFromNow(-(index * 2 + 1)),
      ],
    );
  }
}

/**
 * Older databases were created before members could apply, so the application
 * table gains its account link here. SQLite has no IF NOT EXISTS for columns,
 * and D1 does not expose PRAGMA table_info, so a duplicate-column error is the
 * "already applied" signal.
 */
async function migrate(db: Db): Promise<void> {
  const additions = [
    // Offers gained an optional closing date after the first databases shipped.
    "ALTER TABLE offers ADD COLUMN closes_at TEXT",
    "ALTER TABLE applications ADD COLUMN account_id TEXT",
    "ALTER TABLE applications ADD COLUMN account_username TEXT NOT NULL DEFAULT ''",
    // Existing sessions are version 0; a password change bumps past them.
    "ALTER TABLE accounts ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0",
  ];

  for (const statement of additions) {
    try {
      await db.query(statement);
    } catch (error) {
      const message = String(error).toLowerCase();
      if (!message.includes("duplicate column")) throw error;
    }
  }

  // The old two-state flag becomes the first step of the new lifecycle.
  await db.query(
    "UPDATE applications SET status = 'reviewing' WHERE status = 'reviewed'",
  );
}

/**
 * The owner's admin account comes from the environment. It is only created
 * once: after that, passwords live (hashed) in the database, so rotating
 * ADMIN_PASSWORD in hosting does not silently reset the live credentials.
 */
async function seedAdmin(db: Db): Promise<void> {
  const admins = await db.query(
    "SELECT COUNT(*) AS count FROM accounts WHERE role = 'admin'",
  );
  if (Number(admins.rows[0]?.count ?? 0) > 0) return;

  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) return;

  const username = process.env.ADMIN_USERNAME?.trim() || "admin";
  await db.query(
    `INSERT INTO accounts (id, username, password_hash, role, active, created_at)
     VALUES (?, ?, ?, 'admin', 1, ?)`,
    [
      crypto.randomUUID(),
      username,
      await hashPassword(password),
      new Date().toISOString(),
    ],
  );
}

/* ------------------------------ offers ------------------------------ */

export async function listOffers(
  options: { q?: string; role?: string; includeClosed?: boolean } = {},
): Promise<Offer[]> {
  await ensureReady();
  const db = await getDb();

  const where: string[] = [];
  const params: SqlValue[] = [];

  // The board never shows an offer whose closing day has passed; the owner's
  // view keeps it visible so it can be closed properly.
  if (!options.includeClosed) {
    where.push("status = 'open'");
    where.push("(closes_at IS NULL OR closes_at >= ?)");
    params.push(todayIso());
  }

  if (options.role && options.role !== "all") {
    where.push("role_type = ?");
    params.push(options.role);
  }

  const q = options.q?.trim();
  if (q) {
    where.push(
      "(title LIKE ? OR company LIKE ? OR description LIKE ? OR requirements LIKE ?)",
    );
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  // No LIMIT here: the board and the admin table paginate what comes back,
  // and a silent cap would drop older offers from both.
  const sql = `SELECT * FROM offers${
    where.length ? ` WHERE ${where.join(" AND ")}` : ""
  } ORDER BY featured DESC, created_at DESC`;

  const result = await db.query(sql, params);
  return result.rows as unknown as Offer[];
}

export async function getOffer(id: string): Promise<Offer | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("SELECT * FROM offers WHERE id = ?", [id]);
  return (result.rows[0] as unknown as Offer) ?? null;
}

export async function createOffer(input: OfferInput): Promise<Offer> {
  await ensureReady();
  const db = await getDb();
  const id = crypto.randomUUID();

  await db.query(
    `INSERT INTO offers (
       id, title, company, role_type, commission, pay_type, description,
       requirements, status, featured, closes_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
    [
      id,
      input.title,
      input.company,
      input.role_type,
      input.commission,
      input.pay_type,
      input.description,
      input.requirements,
      input.featured ? 1 : 0,
      input.closes_at,
      new Date().toISOString(),
    ],
  );

  const created = await getOffer(id);
  if (!created) throw new Error("[store] Offer insert failed");
  return created;
}

export async function updateOffer(
  id: string,
  input: OfferInput,
): Promise<Offer | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `UPDATE offers
        SET title = ?, company = ?, role_type = ?, commission = ?,
            pay_type = ?, description = ?, requirements = ?, featured = ?,
            closes_at = ?
      WHERE id = ?`,
    [
      input.title,
      input.company,
      input.role_type,
      input.commission,
      input.pay_type,
      input.description,
      input.requirements,
      input.featured ? 1 : 0,
      input.closes_at,
      id,
    ],
  );
  if (result.changes === 0) return null;
  return getOffer(id);
}

export async function deleteOffer(id: string): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("DELETE FROM offers WHERE id = ?", [id]);
  return result.changes > 0;
}

export async function setOfferStatus(
  id: string,
  status: Offer["status"],
): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("UPDATE offers SET status = ? WHERE id = ?", [
    status,
    id,
  ]);
  return result.changes > 0;
}

/* --------------------------- applications --------------------------- */

export async function createApplication(
  input: ApplicationInput,
  account: { id: string; username: string },
): Promise<Application | null> {
  await ensureReady();
  const db = await getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await db.query(
      `INSERT INTO applications (
       id, offer_id, name, email, discord, experience, availability_hours,
       message, status, account_id, account_username, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
      [
        id,
        input.offer_id,
        input.name,
        input.email,
        input.discord,
        input.experience,
        input.availability_hours,
        input.message,
        account.id,
        account.username,
        createdAt,
      ],
    );
  } catch (error) {
    // Losing the race to the unique index means the row already exists.
    if (
      error instanceof Error &&
      /UNIQUE constraint failed/i.test(error.message)
    ) {
      return null;
    }
    throw error;
  }

  return {
    id,
    offer_id: input.offer_id,
    name: input.name,
    email: input.email,
    discord: input.discord,
    experience: input.experience,
    availability_hours: input.availability_hours,
    message: input.message,
    status: "new",
    account_id: account.id,
    account_username: account.username,
    created_at: createdAt,
  };
}

/** Offer ids this member has applied to: one query for the whole board. */
export async function listAppliedOfferIds(
  accountId: string,
): Promise<string[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT offer_id FROM applications WHERE account_id = ?",
    [accountId],
  );
  return result.rows.map((row) => String((row as { offer_id: unknown }).offer_id));
}

/** How many applications each offer has, keyed by offer id. */
export async function applicationCountsByOffer(): Promise<
  Record<string, number>
> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT offer_id, COUNT(*) AS count FROM applications GROUP BY offer_id",
  );
  const counts: Record<string, number> = {};
  for (const row of result.rows as Array<{ offer_id: string; count: number }>) {
    counts[row.offer_id] = Number(row.count);
  }
  return counts;
}

/** Whether this account already applied to this offer. */
export async function hasAppliedForOffer(
  offerId: string,
  accountId: string,
): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT 1 AS found FROM applications WHERE offer_id = ? AND account_id = ? LIMIT 1",
    [offerId, accountId],
  );
  return result.rows.length > 0;
}

export async function getApplication(
  id: string,
): Promise<Application | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("SELECT * FROM applications WHERE id = ?", [
    id,
  ]);
  return (result.rows[0] as unknown as Application) ?? null;
}

/** A member's own applications, with the offer they belong to. */
export async function listApplicationsForAccount(
  accountId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<Application[]> {
  await ensureReady();
  const db = await getDb();
  const limit = Math.max(1, Math.min(options.limit ?? 20, 100));
  const offset = Math.max(0, options.offset ?? 0);
  const result = await db.query(
    `SELECT a.*, o.title AS offer_title, o.company AS offer_company,
            o.status AS offer_status, o.commission AS offer_commission
       FROM applications a
       JOIN offers o ON o.id = a.offer_id
      WHERE a.account_id = ?
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?`,
    [accountId, limit, offset],
  );
  return result.rows as unknown as Application[];
}

/** How many applications this member has, for their pager. */
export async function countApplicationsForAccount(
  accountId: string,
): Promise<number> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT COUNT(*) AS count FROM applications WHERE account_id = ?",
    [accountId],
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function setApplicationStatus(
  id: string,
  status: ApplicationStatus,
): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "UPDATE applications SET status = ? WHERE id = ?",
    [status, id],
  );
  return result.changes > 0;
}

export async function listApplications(): Promise<Application[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT a.*, o.title AS offer_title,
            p.headline    AS profile_headline,
            p.location    AS profile_location,
            p.skills      AS profile_skills,
            p.bio         AS profile_bio,
            p.loom_url    AS profile_loom_url,
            p.website_url AS profile_website_url
       FROM applications a
       JOIN offers o ON o.id = a.offer_id
       LEFT JOIN profiles p ON p.account_id = a.account_id
      ORDER BY a.created_at DESC`,
  );
  return result.rows as unknown as Application[];
}

/**
 * Applications nobody has picked up yet (`new`). The admin actions that push
 * to Discord work from this list, so a status change is what "seen" means.
 */
export async function listUnreadApplications(): Promise<Application[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT a.*, o.title AS offer_title
       FROM applications a
       JOIN offers o ON o.id = a.offer_id
      WHERE a.status = 'new'
      ORDER BY a.created_at ASC
      LIMIT 100`,
  );
  return result.rows as unknown as Application[];
}

/**
 * Every application, with no row limit: the CSV export and the backup must be
 * complete, unlike the list the admin page renders.
 */
export async function listAllApplications(): Promise<Application[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT a.*, o.title AS offer_title, o.company AS offer_company,
            o.status AS offer_status, o.commission AS offer_commission
       FROM applications a
       JOIN offers o ON o.id = a.offer_id
      ORDER BY a.created_at DESC`,
  );
  return result.rows as unknown as Application[];
}

/* ---------------------------- placements ---------------------------- */

/** The placement recorded for an application, or null before it is recorded. */
export async function getPlacement(
  applicationId: string,
): Promise<Placement | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT p.*, o.title AS offer_title, o.company AS offer_company
       FROM placements p
       JOIN offers o ON o.id = p.offer_id
      WHERE p.application_id = ?`,
    [applicationId],
  );
  return (result.rows[0] as unknown as Placement) ?? null;
}

/** Every placement, newest start first. No member identity is read here. */
export async function listPlacements(): Promise<Placement[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT p.*, o.title AS offer_title, o.company AS offer_company
       FROM placements p
       JOIN offers o ON o.id = p.offer_id
      ORDER BY p.start_date DESC, p.created_at DESC
      LIMIT 500`,
  );
  return result.rows as unknown as Placement[];
}

/**
 * One placement per application: saving again replaces the recorded figures.
 * The caller passes the application's own offer, so the request only carries
 * the money, the start date and whether the member is still in the role.
 */
export async function savePlacement(input: {
  applicationId: string;
  offerId: string;
  commissionCents: number;
  contractCents: number;
  startDate: string;
  stillInRole: boolean;
}): Promise<Placement | null> {
  await ensureReady();
  const db = await getDb();
  const now = new Date().toISOString();

  await db.query(
    `INSERT INTO placements (
       id, application_id, offer_id, commission_cents, contract_cents,
       start_date, still_in_role, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(application_id) DO UPDATE SET
       commission_cents = excluded.commission_cents,
       contract_cents   = excluded.contract_cents,
       start_date       = excluded.start_date,
       still_in_role    = excluded.still_in_role,
       updated_at       = excluded.updated_at`,
    [
      crypto.randomUUID(),
      input.applicationId,
      input.offerId,
      Math.max(0, Math.round(input.commissionCents)),
      Math.max(0, Math.round(input.contractCents)),
      input.startDate,
      input.stillInRole ? 1 : 0,
      now,
      now,
    ],
  );

  return getPlacement(input.applicationId);
}

/* ----------------------------- accounts ----------------------------- */

export async function listAccounts(): Promise<Account[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT id, username, role, active, session_version, created_at, last_login_at
       FROM accounts
      ORDER BY role = 'admin' DESC, lower(username) ASC`,
  );
  return result.rows as unknown as Account[];
}

export async function getAccountById(id: string): Promise<Account | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT id, username, role, active, session_version, created_at, last_login_at
       FROM accounts WHERE id = ?`,
    [id],
  );
  return (result.rows[0] as unknown as Account) ?? null;
}

export async function getAccountCredentials(
  username: string,
): Promise<AccountWithPassword | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT * FROM accounts WHERE lower(username) = lower(?)",
    [username.trim()],
  );
  return (result.rows[0] as unknown as AccountWithPassword) ?? null;
}

export async function createAccount(input: {
  username: string;
  password: string;
  role: Account["role"];
}): Promise<Account> {
  await ensureReady();
  const db = await getDb();
  const id = crypto.randomUUID();

  await db.query(
    `INSERT INTO accounts (id, username, password_hash, role, active, created_at)
     VALUES (?, ?, ?, ?, 1, ?)`,
    [
      id,
      input.username.trim(),
      await hashPassword(input.password),
      input.role,
      new Date().toISOString(),
    ],
  );

  const created = await getAccountById(id);
  if (!created) throw new Error("[store] Account insert failed");
  return created;
}

export async function countAdmins(): Promise<number> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT COUNT(*) AS count FROM accounts WHERE role = 'admin' AND active = 1",
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function setAccountActive(
  id: string,
  active: boolean,
): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  // Disabling an account also ends every session it holds, not just the next
  // request: re-enabling it does not bring those cookies back to life.
  const result = await db.query(
    "UPDATE accounts SET active = ?, session_version = session_version + 1 WHERE id = ?",
    [active ? 1 : 0, id],
  );
  return result.changes > 0;
}

export async function setAccountPassword(
  id: string,
  password: string,
): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  // A new password revokes every session signed with the old one.
  const result = await db.query(
    "UPDATE accounts SET password_hash = ?, session_version = session_version + 1 WHERE id = ?",
    [await hashPassword(password), id],
  );
  return result.changes > 0;
}

export async function deleteAccount(id: string): Promise<boolean> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("DELETE FROM accounts WHERE id = ?", [id]);
  return result.changes > 0;
}

export async function markAccountLogin(id: string): Promise<void> {
  await ensureReady();
  const db = await getDb();
  await db.query("UPDATE accounts SET last_login_at = ? WHERE id = ?", [
    new Date().toISOString(),
    id,
  ]);
}

/**
 * The admin account a lockout reset should rescue: the one named by
 * ADMIN_USERNAME when it exists, otherwise the oldest admin (the bootstrap
 * account). Disabled admins are included on purpose — a disabled account is one
 * of the ways to get locked out.
 */
export async function getRecoveryAdmin(): Promise<Account | null> {
  await ensureReady();
  const db = await getDb();
  const columns =
    "id, username, role, active, session_version, created_at, last_login_at";

  const preferred = process.env.ADMIN_USERNAME?.trim();
  if (preferred) {
    const byName = await db.query(
      `SELECT ${columns} FROM accounts
        WHERE role = 'admin' AND lower(username) = lower(?)
        ORDER BY created_at ASC LIMIT 1`,
      [preferred],
    );
    const row = byName.rows[0] as unknown as Account | undefined;
    if (row) return row;
  }

  const result = await db.query(
    `SELECT ${columns} FROM accounts
      WHERE role = 'admin'
      ORDER BY created_at ASC LIMIT 1`,
  );
  return (result.rows[0] as unknown as Account) ?? null;
}

/* ------------------------------ profiles ----------------------------- */

/** The signed-in member's own profile, or null before they fill it in. */
export async function getProfile(accountId: string): Promise<Profile | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT * FROM profiles WHERE account_id = ?",
    [accountId],
  );
  return (result.rows[0] as unknown as Profile) ?? null;
}

/**
 * Profiles are written only for the caller's own account, so the account id
 * always comes from the session and never from the request body.
 */
export async function saveProfile(
  accountId: string,
  input: ProfileInput,
): Promise<Profile> {
  await ensureReady();
  const db = await getDb();
  const updatedAt = new Date().toISOString();

  await db.query(
    `INSERT INTO profiles (
       account_id, display_name, headline, bio, experience, skills,
       loom_url, website_url, location, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(account_id) DO UPDATE SET
       display_name = excluded.display_name,
       headline     = excluded.headline,
       bio          = excluded.bio,
       experience   = excluded.experience,
       skills       = excluded.skills,
       loom_url     = excluded.loom_url,
       website_url  = excluded.website_url,
       location     = excluded.location,
       updated_at   = excluded.updated_at`,
    [
      accountId,
      input.display_name,
      input.headline,
      input.bio,
      input.experience,
      input.skills,
      input.loom_url,
      input.website_url,
      input.location,
      updatedAt,
    ],
  );

  const saved = await getProfile(accountId);
  if (!saved) throw new Error("[store] Profile upsert failed");
  return saved;
}

/* ------------------- admin applications (paged) -------------------- */

export interface ApplicationFilters {
  q?: string;
  status?: ApplicationStatus | "all";
  offerId?: string;
  sort?: "newest" | "oldest";
}

export interface ApplicationPage {
  rows: Application[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
}

/**
 * The WHERE clause the admin table's search, status and offer filters share
 * with the count query, so the row count always matches the rows returned.
 */
function applicationFilter(
  filters: ApplicationFilters,
): { sql: string; params: SqlValue[] } {
  const where: string[] = [];
  const params: SqlValue[] = [];

  const q = filters.q?.trim();
  if (q) {
    const like = `%${q}%`;
    where.push(
      "(a.name LIKE ? OR a.account_username LIKE ? OR a.email LIKE ? OR a.discord LIKE ? OR o.title LIKE ? OR o.company LIKE ?)",
    );
    params.push(like, like, like, like, like, like);
  }

  if (filters.status && filters.status !== "all") {
    where.push("a.status = ?");
    params.push(filters.status);
  }

  if (filters.offerId) {
    where.push("a.offer_id = ?");
    params.push(filters.offerId);
  }

  return {
    sql: where.length ? ` WHERE ${where.join(" AND ")}` : "",
    params,
  };
}

/**
 * One page of applications, filtered in SQL. The admin table used to receive
 * every row and slice in the browser; this keeps the payload flat as the board
 * grows, and the search reaches rows on every page rather than the current one.
 */
export async function listApplicationsPage(
  filters: ApplicationFilters = {},
  options: { page?: number; pageSize?: number } = {},
): Promise<ApplicationPage> {
  await ensureReady();
  const db = await getDb();

  const pageSize = Math.max(1, Math.min(options.pageSize ?? 10, 100));
  const { sql: whereSql, params } = applicationFilter(filters);

  const countResult = await db.query(
    `SELECT COUNT(*) AS count FROM applications a
       JOIN offers o ON o.id = a.offer_id${whereSql}`,
    params,
  );
  const total = Number(countResult.rows[0]?.count ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const offset = (page - 1) * pageSize;

  const order =
    filters.sort === "oldest" ? "a.created_at ASC" : "a.created_at DESC";

  const result = await db.query(
    `SELECT a.*, o.title AS offer_title,
            p.headline    AS profile_headline,
            p.location    AS profile_location,
            p.skills      AS profile_skills,
            p.bio         AS profile_bio,
            p.loom_url    AS profile_loom_url,
            p.website_url AS profile_website_url
       FROM applications a
       JOIN offers o ON o.id = a.offer_id
       LEFT JOIN profiles p ON p.account_id = a.account_id${whereSql}
      ORDER BY ${order}
      LIMIT ? OFFSET ?`,
    [...params, pageSize, offset],
  );

  return {
    rows: result.rows as unknown as Application[],
    total,
    page,
    pageCount,
    pageSize,
  };
}

/** Counts per status, for the filter chips and the Needs-attention line. */
export async function applicationStatusCounts(): Promise<
  Record<ApplicationStatus | "all", number>
> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT status, COUNT(*) AS count FROM applications GROUP BY status",
  );
  const counts: Record<ApplicationStatus | "all", number> = {
    all: 0,
    new: 0,
    reviewing: 0,
    shortlisted: 0,
    hired: 0,
  };
  for (const row of result.rows as Array<{ status: ApplicationStatus; count: number }>) {
    if (row.status in counts) counts[row.status] = Number(row.count);
    counts.all += Number(row.count);
  }
  return counts;
}

/** The oldest applications still awaiting a decision, for Needs attention. */
export async function listAwaitingReply(limit = 25): Promise<Application[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT a.*, o.title AS offer_title
       FROM applications a
       JOIN offers o ON o.id = a.offer_id
      WHERE a.status IN ('new', 'reviewing')
      ORDER BY a.created_at ASC
      LIMIT ?`,
    [Math.max(1, Math.min(limit, 100))],
  );
  return result.rows as unknown as Application[];
}

/** The offers that have applications, for the table's offer filter. */
export async function offersWithApplications(): Promise<
  Array<{ id: string; title: string; company: string }>
> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `SELECT DISTINCT o.id, o.title, o.company
       FROM offers o
       JOIN applications a ON a.offer_id = o.id
      ORDER BY o.title ASC`,
  );
  return result.rows as unknown as Array<{
    id: string;
    title: string;
    company: string;
  }>;
}

/** Placement rows for just the applications on screen. */
export async function listPlacementsForApplications(
  applicationIds: string[],
): Promise<Placement[]> {
  await ensureReady();
  if (applicationIds.length === 0) return [];
  const db = await getDb();
  const placeholders = applicationIds.map(() => "?").join(", ");
  const result = await db.query(
    `SELECT p.*, o.title AS offer_title, o.company AS offer_company
       FROM placements p
       JOIN offers o ON o.id = p.offer_id
      WHERE p.application_id IN (${placeholders})`,
    applicationIds,
  );
  return result.rows as unknown as Placement[];
}

/* ------------------------- maintenance jobs ------------------------- */

/**
 * Offers whose closing day has passed stop taking applications the moment the
 * day turns (isTakingApplications), but their recorded status stayed `open`,
 * which is what the Needs-attention list kept flagging. This flips them to
 * closed once, so the board and the owner agree. Idempotent and cheap.
 */
export async function closeExpiredOffers(): Promise<number> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    `UPDATE offers
        SET status = 'closed'
      WHERE status = 'open'
        AND closes_at IS NOT NULL
        AND closes_at < ?`,
    [todayIso()],
  );
  return result.changes;
}

/** How long applicant data is kept: RETENTION_DAYS, defaulting to a year. */
export function retentionWindowDays(): number {
  const configured = Number(process.env.RETENTION_DAYS);
  if (!Number.isFinite(configured) || configured <= 0) return 365;
  return Math.min(Math.max(Math.round(configured), 30), 3650);
}

/**
 * Applicant data retention: applications that are not part of a hire are
 * deleted once they are older than the retention window. Hired applications
 * stay because the placement ledger is built on them.
 */
export async function purgeOldApplications(
  days: number,
  options: { dryRun?: boolean } = {},
): Promise<{ count: number; cutoff: string }> {
  await ensureReady();
  const db = await getDb();
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();

  const count = await db.query(
    "SELECT COUNT(*) AS count FROM applications WHERE status != 'hired' AND created_at < ?",
    [cutoff],
  );

  if (!options.dryRun) {
    await db.query(
      "DELETE FROM applications WHERE status != 'hired' AND created_at < ?",
      [cutoff],
    );
  }

  return { count: Number(count.rows[0]?.count ?? 0), cutoff };
}

/* ----------------------------- audit log ---------------------------- */

/**
 * One row per admin mutation. Writing an audit entry must never break the
 * action it records, so failures are logged and swallowed.
 */
export async function logAudit(input: {
  actor: string;
  action: string;
  target?: string;
  detail?: string;
}): Promise<void> {
  try {
    await ensureReady();
    const db = await getDb();
    await db.query(
      `INSERT INTO audit_log (id, actor, action, target, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        input.actor.slice(0, 80),
        input.action.slice(0, 80),
        (input.target ?? "").slice(0, 120),
        (input.detail ?? "").slice(0, 500),
        new Date().toISOString(),
      ],
    );
    await pruneStaleRows().catch((error) =>
      console.error("[prune] could not trim the audit log", error),
    );
  } catch (error) {
    console.error("[audit] could not record entry", error);
  }
}

export async function listAuditEntries(
  options: { limit?: number; offset?: number } = {},
): Promise<AuditEntry[]> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query(
    "SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ? OFFSET ?",
    [
      Math.max(1, Math.min(options.limit ?? 50, 200)),
      Math.max(0, options.offset ?? 0),
    ],
  );
  return result.rows as unknown as AuditEntry[];
}

export async function countAuditEntries(): Promise<number> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("SELECT COUNT(*) AS count FROM audit_log");
  return Number(result.rows[0]?.count ?? 0);
}

/* ------------------------------ pruning ----------------------------- */

const LOGIN_ATTEMPT_TTL_MS = LOGIN_ATTEMPT_TTL_HOURS * 60 * 60 * 1000;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000;

let lastPrunedAt = 0;

export interface PruneCount {
  /** Sign-in counters past their day. */
  attempts: number;
  /** Audit rows the age or row limit leaves out. */
  audit: number;
}

export interface PrunePreview extends PruneCount {
  /** Audit rows the log holds now, for the Control room count. */
  auditRows: number;
}

/** What housekeeping would delete, without deleting anything. */
export async function countPrunableRows(): Promise<PrunePreview> {
  await ensureReady();
  const db = await getDb();
  const now = Date.now();

  const attempts = await db.query(
    "SELECT COUNT(*) AS count FROM login_attempts WHERE first_at < ?",
    [new Date(now - LOGIN_ATTEMPT_TTL_MS).toISOString()],
  );
  const total = await db.query("SELECT COUNT(*) AS count FROM audit_log");
  const fresh = await db.query(
    "SELECT COUNT(*) AS count FROM audit_log WHERE created_at >= ?",
    [new Date(now - AUDIT_RETENTION_DAYS * 86_400_000).toISOString()],
  );

  const auditRows = Number(total.rows[0]?.count ?? 0);
  // What survives both rules: rows inside the age window, capped at the limit.
  const kept = Math.min(Number(fresh.rows[0]?.count ?? 0), AUDIT_MAX_ROWS);

  return {
    attempts: Number(attempts.rows[0]?.count ?? 0),
    audit: Math.max(0, auditRows - kept),
    auditRows,
  };
}

/**
 * Drop stale throttle rows and audit rows past the age or row limit. Guarded
 * to once an hour unless forced, so the write paths pay for it rarely.
 */
export async function pruneStaleRows(force = false): Promise<PruneCount> {
  await ensureReady();
  if (!force && Date.now() - lastPrunedAt < PRUNE_INTERVAL_MS) {
    return { attempts: 0, audit: 0 };
  }
  lastPrunedAt = Date.now();

  const db = await getDb();
  const preview = await countPrunableRows();
  const now = Date.now();

  await db.query("DELETE FROM login_attempts WHERE first_at < ?", [
    new Date(now - LOGIN_ATTEMPT_TTL_MS).toISOString(),
  ]);

  await db.query("DELETE FROM audit_log WHERE created_at < ?", [
    new Date(now - AUDIT_RETENTION_DAYS * 86_400_000).toISOString(),
  ]);
  await db.query(
    `DELETE FROM audit_log WHERE id NOT IN (
       SELECT id FROM audit_log ORDER BY created_at DESC LIMIT ?
     )`,
    [AUDIT_MAX_ROWS],
  );

  return { attempts: preview.attempts, audit: preview.audit };
}

/* --------------------------- login guard ---------------------------- */

/** Five bad passwords in a quarter of an hour locks that pair for a while. */
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_LOCK_MS = 15 * 60 * 1000;

function attemptKeys(ip: string, username: string): string[] {
  const keys = [`ip:${ip || "unknown"}`];
  const name = username.trim().toLowerCase();
  if (name) keys.push(`user:${name}`);
  return keys;
}

/** Milliseconds left on either key's lock, or 0 when the attempt may proceed. */
export async function loginLockRemainingMs(
  ip: string,
  username: string,
): Promise<number> {
  await ensureReady();
  const db = await getDb();
  const keys = attemptKeys(ip, username);
  let longest = 0;
  for (const key of keys) {
    const result = await db.query(
      "SELECT locked_until FROM login_attempts WHERE key = ?",
      [key],
    );
    const value = (result.rows[0] as { locked_until?: string | null } | undefined)
      ?.locked_until;
    if (!value) continue;
    const remaining = Date.parse(value) - Date.now();
    if (remaining > longest) longest = remaining;
  }
  return longest;
}

/** Record one failed attempt; the fifth inside the window starts the lock. */
export async function recordLoginFailure(
  ip: string,
  username: string,
): Promise<void> {
  await ensureReady();
  const db = await getDb();
  const now = Date.now();

  for (const key of attemptKeys(ip, username)) {
    const existing = await db.query(
      "SELECT failures, first_at FROM login_attempts WHERE key = ?",
      [key],
    );
    const row = existing.rows[0] as
      | { failures: number; first_at: string }
      | undefined;

    const firstAt = row ? Date.parse(row.first_at) : now;
    const fresh = !row || !Number.isFinite(firstAt) || now - firstAt > LOGIN_WINDOW_MS;
    const failures = fresh ? 1 : Number(row.failures) + 1;
    const lockedUntil =
      failures >= LOGIN_MAX_FAILURES
        ? new Date(now + LOGIN_LOCK_MS).toISOString()
        : null;

    await db.query(
      `INSERT INTO login_attempts (key, failures, first_at, locked_until)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         failures = excluded.failures,
         first_at = excluded.first_at,
         locked_until = excluded.locked_until`,
      [key, failures, new Date(fresh ? now : firstAt).toISOString(), lockedUntil],
    );
  }

  await pruneStaleRows().catch((error) =>
    console.error("[prune] could not trim login attempts", error),
  );
}

/** A successful sign-in clears the counters for that IP and username. */
export async function clearLoginFailures(
  ip: string,
  username: string,
): Promise<void> {
  await ensureReady();
  const db = await getDb();
  for (const key of attemptKeys(ip, username)) {
    await db.query("DELETE FROM login_attempts WHERE key = ?", [key]);
  }
}

/* ----------------------------- settings ----------------------------- */

/** Small key/value store for one-off state, such as a spent reset token. */
export async function getSetting(key: string): Promise<string | null> {
  await ensureReady();
  const db = await getDb();
  const result = await db.query("SELECT value FROM settings WHERE key = ?", [
    key,
  ]);
  const row = result.rows[0] as { value?: string } | undefined;
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await ensureReady();
  const db = await getDb();
  await db.query(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value,
                                    updated_at = excluded.updated_at`,
    [key, value, new Date().toISOString()],
  );
}

/* ------------------------------- stats ------------------------------ */

export async function boardStats(): Promise<BoardStats> {
  await ensureReady();
  const db = await getDb();

  const [open, total, fresh, applications] = await Promise.all([
    db.query(
      "SELECT COUNT(*) AS count FROM offers WHERE status = 'open' AND (closes_at IS NULL OR closes_at >= ?)",
      [todayIso()],
    ),
    db.query("SELECT COUNT(*) AS count FROM offers"),
    db.query("SELECT COUNT(*) AS count FROM offers WHERE created_at >= ?", [
      isoDaysFromNow(-7),
    ]),
    db.query("SELECT COUNT(*) AS count FROM applications"),
  ]);

  const value = (result: { rows: Record<string, unknown>[] }) =>
    Number(result.rows[0]?.count ?? 0);

  return {
    open: value(open),
    total: value(total),
    fresh: value(fresh),
    applications: value(applications),
  };
}
