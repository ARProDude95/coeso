"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    setSending(true);
    setError("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: data.get("username"),
        password: data.get("password"),
      }),
    });

    if (response.status === 503) {
      setError("Sign-in is not configured on this deployment yet.");
      setSending(false);
      return;
    }

    // A locked username answers 429, not 401, so say so: otherwise it reads
    // like a wrong password and people keep retrying, which extends the lock.
    if (response.status === 429) {
      const locked = (await response.json().catch(() => null)) as {
        retryAfter?: number;
      } | null;
      const header = Number(response.headers.get("retry-after"));
      const seconds = Math.ceil(
        locked?.retryAfter ?? (Number.isFinite(header) ? header : 0),
      );
      const minutes = Math.max(1, Math.ceil(seconds / 60));
      setError(
        `Too many wrong passwords. Sign-in is locked for ${minutes} ${
          minutes === 1 ? "minute" : "minutes"
        }. Wait, then try again.`,
      );
      setSending(false);
      return;
    }

    if (!response.ok) {
      setError("Wrong username or password. Credentials come from Coeso.");
      setSending(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as {
      redirectTo?: string;
    } | null;

    router.replace(payload?.redirectTo === "/admin" ? "/admin" : "/offers");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label className="label" htmlFor="login-username">
          Username
        </label>
        <input
          id="login-username"
          name="username"
          required
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="field"
        />
      </div>
      {/* Board credentials are handed out by the owner, so a stale saved
          password autofilled into this form is always wrong — and is the most
          common cause of a "wrong password" the server accepts. */}
      <div>
        <label className="label" htmlFor="login-password">
          Password
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="field"
        />
      </div>

      {error ? (
        <p className="rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-xs text-ember">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn btn-primary w-full"
        disabled={sending}
      >
        {sending ? "Checking…" : "Sign in"}
      </button>

      <p className="text-center text-xs leading-relaxed text-mute">
        There is no sign-up. Accounts are created by Coeso’s Owner.
      </p>
    </form>
  );
}
