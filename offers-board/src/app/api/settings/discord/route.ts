import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import {
  discordConfig,
  maskWebhook,
  saveDiscordConfig,
} from "@/lib/notify";
import { logAudit } from "@/lib/store";

/**
 * The owner saves the Discord webhook here instead of handing the URL to a
 * deploy step: the value lives in the database, is never echoed back (only a
 * masked form is), and takes effect on the next notification.
 */
const input = z.object({
  webhook: z.string().trim().max(400).default(""),
  mention: z.string().trim().max(100).default(""),
});

/** The saved state, with the webhook masked: the token never leaves the server. */
async function currentConfig() {
  const config = await discordConfig();
  return {
    configured: config.source !== "none",
    source: config.source,
    masked: maskWebhook(config.webhook),
    mention: config.mention,
  };
}

export async function GET() {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return NextResponse.json(await currentConfig(), {
    headers: { "cache-control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const saved = await saveDiscordConfig(parsed.data);
  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: 400 });
  }

  await logAudit({
    actor: session.username,
    action: "discord.settings",
    target: "webhook",
    detail: parsed.data.webhook ? "webhook saved" : "webhook cleared",
  });

  return NextResponse.json(
    { ok: true, ...(await currentConfig()) },
    { headers: { "cache-control": "no-store" } },
  );
}
