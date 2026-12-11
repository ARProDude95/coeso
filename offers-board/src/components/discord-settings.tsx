"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Paste the Discord webhook once. It is stored in the database and never sent
 * back to the browser — only a masked host is shown, so the URL does not live
 * in this page's markup or in anyone's chat history.
 */
export function DiscordSettings({
  configured,
  masked,
  source,
  mention,
}: {
  configured: boolean;
  masked: string;
  source: "settings" | "env" | "none";
  mention: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [mentionValue, setMentionValue] = useState(mention);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save(clear = false) {
    setBusy(true);
    setMessage("");

    const response = await fetch("/api/settings/discord", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        webhook: clear ? "" : value,
        mention: mentionValue,
      }),
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;

    setBusy(false);

    if (!response.ok) {
      setMessage(
        payload?.error === "invalid_webhook"
          ? "That does not look like a Discord webhook URL."
          : "Could not save the webhook.",
      );
      return;
    }

    setValue("");
    setMessage(clear ? "Webhook cleared." : "Webhook saved.");
    router.refresh();
  }

  return (
    <details className="card mt-4 p-5">
      <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.22em] text-mute hover:text-paper">
        Discord webhook{" "}
        <span className={configured ? "text-ember" : "text-mute/70"}>
          {configured ? `configured${source === "env" ? " (secret)" : ""}` : "not set"}
        </span>
      </summary>

      <p className="mt-3 max-w-2xl text-xs leading-relaxed text-mute">
        {configured
          ? `Notifications post to ${masked}. Saving a new URL replaces it; clearing it falls back to the server secret, if one is set.`
          : "Notifications are off until a webhook is saved. Create one in Discord under Server settings → Integrations → Webhooks → Copy Webhook URL."}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1.6fr_1fr_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="discord-webhook">
            Webhook URL
          </label>
          <input
            id="discord-webhook"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="field"
            placeholder="https://discord.com/api/webhooks/…"
          />
        </div>
        <div>
          <label className="label" htmlFor="discord-mention">
            Mention (optional)
          </label>
          <input
            id="discord-mention"
            value={mentionValue}
            onChange={(event) => setMentionValue(event.target.value)}
            className="field"
            placeholder="<@&123456789012345678>"
          />
        </div>
        <button
          type="button"
          onClick={() => save(false)}
          disabled={busy || value.trim() === ""}
          className="btn btn-primary"
        >
          {busy ? "Saving…" : "Save webhook"}
        </button>
      </div>

      {configured ? (
        <button
          type="button"
          onClick={() => save(true)}
          disabled={busy}
          className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-mute underline decoration-line underline-offset-4 hover:text-ember disabled:opacity-50"
        >
          Clear saved webhook
        </button>
      ) : null}

      {message ? (
        <p role="status" className="mt-3 text-xs text-ember">
          {message}
        </p>
      ) : null}
    </details>
  );
}
