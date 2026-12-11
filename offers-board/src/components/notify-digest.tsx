"use client";

import { useState } from "react";

interface DigestPayload {
  sent?: boolean;
  configured?: boolean;
  reason?: string;
  openOffers?: number;
  waiting?: number;
}

/** Send the weekly digest now, and say what it found. */
export function NotifyDigest() {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">(
    "idle",
  );
  const [detail, setDetail] = useState("");

  async function send() {
    setState("sending");
    setDetail("");

    const response = await fetch("/api/notify/digest", {
      method: "POST",
    }).catch(() => null);

    const payload = (await response?.json().catch(() => null)) as
      | DigestPayload
      | null;

    if (!response?.ok || !payload?.sent) {
      setState("error");
      setDetail(
        payload?.reason === "not_configured"
          ? "no webhook set on this deployment"
          : payload?.reason === "failed"
            ? "Discord did not accept the post"
            : `Discord answered ${response?.status ?? "nothing"}`,
      );
      return;
    }

    setState("ok");
    setDetail(
      `${payload.openOffers ?? 0} open · ${payload.waiting ?? 0} waiting`,
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={send}
        disabled={state === "sending"}
        className="font-mono text-[10px] uppercase tracking-[0.2em] text-ember underline decoration-ember/40 underline-offset-4 hover:text-paper disabled:opacity-50"
      >
        {state === "sending" ? "Sending digest…" : "Send weekly digest"}
      </button>
      {detail ? (
        <span
          role="status"
          className={`font-mono text-[10px] uppercase tracking-[0.18em] ${
            state === "error" ? "text-mute" : "text-ember"
          }`}
        >
          {detail}
        </span>
      ) : null}
    </span>
  );
}
