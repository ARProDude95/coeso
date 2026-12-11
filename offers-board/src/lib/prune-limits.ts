/**
 * How long the bookkeeping tables keep a row. They live apart from the store so
 * the Control room can print the same numbers it enforces, without importing
 * anything that touches the database.
 */

/** Attempt counters only matter for the 15-minute window and lock. */
export const LOGIN_ATTEMPT_TTL_HOURS = 24;

/** The audit log keeps a quarter, and never more than this many rows. */
export const AUDIT_RETENTION_DAYS = 90;
export const AUDIT_MAX_ROWS = 2_000;
