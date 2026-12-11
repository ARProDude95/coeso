import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  authConfigured,
  sessionCookieOptions,
  sessionToken,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import {
  clearLoginFailures,
  getAccountCredentials,
  loginLockRemainingMs,
  markAccountLogin,
  recordLoginFailure,
} from "@/lib/store";

/**
 * Where the request came from, for the throttle key. Behind Cloudflare this is
 * a real address; a local request falls back to the socket-style headers.
 */
function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    forwarded ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

function throttled(seconds: number) {
  return NextResponse.json(
    { error: "too_many_attempts", retryAfter: seconds },
    {
      status: 429,
      headers: {
        "cache-control": "no-store",
        "retry-after": String(seconds),
      },
    },
  );
}

export async function POST(request: NextRequest) {
  if (!authConfigured()) {
    return NextResponse.json({ error: "auth_not_configured" }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    username?: unknown;
    password?: unknown;
  } | null;

  const username =
    typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  const ip = clientIp(request);

  // Locked out before the password is even looked at, so a guessing loop costs
  // a round trip and nothing else.
  const lockedMs = await loginLockRemainingMs(ip, username);
  if (lockedMs > 0) {
    return throttled(Math.max(1, Math.ceil(lockedMs / 1000)));
  }

  const account = await getAccountCredentials(username);
  const allowed =
    account &&
    account.active === 1 &&
    (await verifyPassword(password, account.password_hash));

  if (!account || !allowed) {
    await recordLoginFailure(ip, username);
    // Slow down guessing without leaking whether the username exists.
    await new Promise((resolve) => setTimeout(resolve, 250));
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  await clearLoginFailures(ip, username);
  await markAccountLogin(account.id);

  const response = NextResponse.json({
    ok: true,
    role: account.role,
    redirectTo: account.role === "admin" ? "/admin" : "/offers",
  });
  response.cookies.set(
    SESSION_COOKIE,
    sessionToken(account.id, Number(account.session_version ?? 0)),
    sessionCookieOptions(),
  );
  return response;
}
