import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getAccountById } from "./store";

export const SESSION_COOKIE = "coeso_offers_session";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type AccountRole = "admin" | "viewer";

export interface Session {
  id: string;
  username: string;
  role: AccountRole;
}

function secret(): string | null {
  return (
    process.env.ADMIN_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    null
  );
}

/** Whether the deployment has the keys needed to sign in at all. */
export function authConfigured(): boolean {
  return Boolean(secret());
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

/**
 * The token carries the account's session version, so changing a password or
 * disabling an account invalidates every cookie already handed out — without
 * a session table to sweep.
 */
export function sessionToken(accountId: string, version = 0): string {
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `${accountId}.${version}.${expires}`;
  return `${payload}.${sign(payload, secret() ?? "")}`;
}

function readToken(
  value: string,
): { accountId: string; version: number } | null {
  const key = secret();
  if (!key) return null;

  const parts = value.split(".");

  // Cookies issued before session versioning have three parts. They are
  // treated as version 0, so the deploy that adds this does not sign everyone
  // out; the first password change or disable retires them.
  const [accountId, version, expires, signature] =
    parts.length === 4
      ? parts
      : parts.length === 3
        ? [parts[0], "0", parts[1], parts[2]]
        : [];
  if (!accountId || version === undefined || !expires || !signature) return null;

  const payload =
    parts.length === 3 ? `${accountId}.${expires}` : `${accountId}.${version}.${expires}`;
  const expected = sign(payload, key);
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }
  if (Number(expires) * 1000 < Date.now()) return null;

  return { accountId, version: Number(version) };
}

/**
 * The signed-in account for this request, or null. Accounts are created by the
 * admin, so a missing/inactive row invalidates the cookie immediately.
 */
export async function getSession(): Promise<Session | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;

  const token = readToken(value);
  if (!token) return null;

  const account = await getAccountById(token.accountId);
  if (!account || account.active !== 1) return null;

  // A password change or a disable bumps the version and revokes this cookie.
  if (Number(account.session_version ?? 0) !== token.version) return null;

  return {
    id: account.id,
    username: account.username,
    role: account.role,
  };
}

export async function isAdmin(): Promise<boolean> {
  return (await getSession())?.role === "admin";
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
