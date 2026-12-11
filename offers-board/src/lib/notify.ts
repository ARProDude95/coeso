import type { Application, Offer } from "./store";
import {
  getOffer,
  getSetting,
  listApplications,
  listOffers,
  listUnreadApplications,
  setSetting,
} from "./store";

const TIMEOUT_MS = 5_000;
const FIELD_LIMIT = 1_000;
// The logo's ivory: an accent stripe on the Discord card that matches the board.
const EMBER = 0xf2ecdd;

/** Applications Discord has already been told about, so nothing is posted twice. */
const NOTIFIED_KEY = "discord_notified_v1";

/**
 * Only recent ids are worth keeping: a backfill can only meet an application
 * that is still `new`, and older ones have long been decided. The list is
 * trimmed to the newest ids so the setting cannot grow without end.
 */
const NOTIFIED_LIMIT = 500;

/** When the weekly digest last went out, so a reload does not post it again. */
const DIGEST_KEY = "discord_digest_v1";

/** The digest is weekly; the Control room is what asks for it. */
export const DIGEST_INTERVAL_DAYS = 7;
const DIGEST_INTERVAL_MS = DIGEST_INTERVAL_DAYS * 24 * 60 * 60 * 1000;

const WEBHOOK_SETTING = "discord_webhook_url";
const MENTION_SETTING = "discord_mention";

export interface DiscordConfig {
  webhook: string;
  mention: string;
  /** Where the webhook came from, so the Control room can say which wins. */
  source: "settings" | "env" | "none";
}

/**
 * The webhook the owner saved in the Control room wins; the server secret is a
 * fallback. Saving it in the database means the URL never has to be pasted
 * into a chat window or handed to a deploy step, and it can be changed without
 * a redeploy.
 */
export async function discordConfig(): Promise<DiscordConfig> {
  const saved = await getSetting(WEBHOOK_SETTING).catch(() => null);
  const savedMention = await getSetting(MENTION_SETTING).catch(() => null);
  const fromEnv = process.env.DISCORD_WEBHOOK_URL?.trim() ?? "";

  if (saved?.trim()) {
    return {
      webhook: saved.trim(),
      mention: savedMention?.trim() ?? "",
      source: "settings",
    };
  }
  if (fromEnv) {
    return {
      webhook: fromEnv,
      mention:
        savedMention?.trim() || process.env.DISCORD_MENTION?.trim() || "",
      source: "env",
    };
  }
  return { webhook: "", mention: savedMention?.trim() ?? "", source: "none" };
}

/**
 * Save a webhook from the Control room. Only the host is ever shown back; the
 * token part of the URL stays server-side.
 */
export async function saveDiscordConfig(input: {
  webhook?: string;
  mention?: string;
}): Promise<{ ok: boolean; error?: "invalid_webhook" }> {
  const webhook = input.webhook?.trim() ?? "";
  if (webhook) {
    if (!/^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(webhook)) {
      return { ok: false, error: "invalid_webhook" };
    }
    await setSetting(WEBHOOK_SETTING, webhook);
  } else {
    // An empty field clears the stored value, falling back to the secret.
    await setSetting(WEBHOOK_SETTING, "");
  }

  await setSetting(MENTION_SETTING, (input.mention ?? "").trim());
  return { ok: true };
}

/** A webhook URL with its token masked, for display only. */
export function maskWebhook(webhook: string): string {
  if (!webhook) return "";
  const match = webhook.match(
    /^(https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/)([\w-]+)$/,
  );
  if (!match) return "configured";
  const tail = match[2];
  return `${match[1]}${tail.slice(0, 3)}${"•".repeat(8)}${tail.slice(-2)}`;
}

function clip(value: string | number | null | undefined, max = FIELD_LIMIT) {
  const text = String(value ?? "").trim();
  if (!text) return "—";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function mention(value: string): string | undefined {
  return value.trim() || undefined;
}

interface ApplicationNotice {
  application: Application;
  offer: Offer;
  origin: string;
}

/** The embed one application produces, shared by the live flow and the backfill. */
function applicationEmbed({ application, offer, origin }: ApplicationNotice) {
  return {
    title: clip(offer.title, 250),
    url: `${origin}/admin`,
    description: `**${clip(application.account_username, 80)}** applied to **${clip(
      offer.company,
      120,
    )}**`,
    color: EMBER,
    timestamp: application.created_at,
    fields: [
      { name: "Member", value: clip(application.account_username), inline: true },
      { name: "Email", value: clip(application.email), inline: true },
      { name: "Discord", value: clip(application.discord), inline: true },
      {
        name: "Hours / week",
        value: clip(application.availability_hours),
        inline: true,
      },
      { name: "Pay", value: clip(offer.pay_type), inline: true },
      { name: "Role", value: clip(offer.role_type), inline: true },
      { name: "Experience", value: clip(application.experience) },
      ...(application.message.trim()
        ? [{ name: "Message", value: clip(application.message) }]
        : []),
    ],
    footer: { text: "Coeso Offers Board · review in /admin" },
  };
}

/**
 * One webhook message: the embed plus a line of context. The role mention is
 * what turns a message into a ping, so it is only added when one is configured.
 */
function messageBody(
  notice: ApplicationNotice,
  line: string,
  mentionValue: string,
) {
  const role = mention(mentionValue);
  return {
    username: "Coeso Offers Board",
    content: role ? `${role} ${line}` : line,
    ...(role ? { allowed_mentions: { parse: ["roles", "users"] } } : {}),
    embeds: [applicationEmbed(notice)],
  };
}

interface Posted {
  ok: boolean;
  status: number;
}

/** Best-effort post: Discord problems are logged, never thrown. */
async function post(webhook: string, body: unknown): Promise<Posted> {
  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(
        `[notify] Discord webhook returned ${response.status}`,
        await response.text().catch(() => ""),
      );
      return { ok: false, status: response.status };
    }
    return { ok: true, status: response.status };
  } catch (error) {
    console.error("[notify] Discord webhook failed", error);
    return { ok: false, status: 0 };
  }
}

async function readNotifiedIds(): Promise<Set<string>> {
  const raw = await getSetting(NOTIFIED_KEY).catch(() => null);
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed
        .filter((id): id is string => typeof id === "string")
        .slice(-NOTIFIED_LIMIT),
    );
  } catch {
    return new Set();
  }
}

/**
 * Remember that Discord has seen this application. Failing to write the marker
 * only risks a repeat post from the backfill, so it never surfaces.
 */
async function rememberNotified(ids: Set<string>, id: string): Promise<void> {
  ids.add(id);
  await setSetting(
    NOTIFIED_KEY,
    JSON.stringify([...ids].slice(-NOTIFIED_LIMIT)),
  ).catch((error) =>
    console.error("[notify] could not record notified application", error),
  );
}

/**
 * Post one embed to the owner's Discord webhook. Deliberately best-effort: a
 * missing webhook, a network failure or a Discord error must never stop the
 * member's application from being saved or change their response.
 */
export async function notifyNewApplication({
  application,
  offer,
  origin,
}: ApplicationNotice): Promise<void> {
  const config = await discordConfig();
  if (!config.webhook) return;

  const posted = await post(
    config.webhook,
    messageBody(
      { application, offer, origin },
      "new application on the offers board",
      config.mention,
    ),
  );
  if (posted.ok) await rememberNotified(await readNotifiedIds(), application.id);
}

/** Days an application has been waiting, or null when its date is unreadable. */
function waitDays(iso: string): number | null {
  const received = Date.parse(iso);
  if (!Number.isFinite(received)) return null;
  return Math.max(0, Math.floor((Date.now() - received) / 86_400_000));
}

function waitLabel(days: number | null): string {
  if (days === null) return "—";
  if (days === 0) return "today";
  return days === 1 ? "1 day" : `${days} days`;
}

interface DigestSummary {
  offers: Offer[];
  openOffers: number;
  waiting: number;
  oldestWaitDays: number | null;
}

/**
 * The weekly embed: what is open and how many applications are still waiting.
 * It deliberately carries no member name or contact — this is a board-level
 * summary, and Discord keeps its messages longer than the board keeps an
 * applicant's details.
 */
function digestEmbed(origin: string, summary: DigestSummary) {
  const lines = summary.offers
    .slice(0, 6)
    .map((offer) => `**${clip(offer.title, 90)}** — ${clip(offer.company, 60)}`);
  if (summary.openOffers > lines.length) {
    lines.push(`…and ${summary.openOffers - lines.length} more`);
  }

  return {
    title: "Weekly digest — Coeso Offers Board",
    url: `${origin}/admin`,
    description:
      summary.openOffers === 0 && summary.waiting === 0
        ? "A quiet week: nothing open, and nothing waiting on a reply."
        : "What is open on the board, and what is still waiting on a reply.",
    color: EMBER,
    fields: [
      { name: "Open offers", value: String(summary.openOffers), inline: true },
      { name: "Waiting on a reply", value: String(summary.waiting), inline: true },
      { name: "Oldest wait", value: waitLabel(summary.oldestWaitDays), inline: true },
      ...(lines.length > 0
        ? [{ name: "Open now", value: clip(lines.join("\n"), 1000) }]
        : []),
    ],
    footer: { text: "Sent weekly from the Control room · no member names" },
  };
}

export interface WeeklyDigestResult {
  sent: boolean;
  configured: boolean;
  reason?: "not_configured" | "recent" | "failed";
  openOffers: number;
  waiting: number;
  oldestWaitDays: number | null;
  lastSentAt: string | null;
}

/**
 * The weekly digest of open offers and applications awaiting a reply. At most
 * one a week unless forced; the Control room calls this on every admin visit,
 * so it needs no cron. A failed post leaves the marker alone, so the next
 * visit retries it.
 */
export async function sendWeeklyDigest(
  origin: string,
  options: { force?: boolean } = {},
): Promise<WeeklyDigestResult> {
  const config = await discordConfig();
  const webhook = config.webhook;
  const lastSentAt = await getSetting(DIGEST_KEY).catch(() => null);
  const base = {
    openOffers: 0,
    waiting: 0,
    oldestWaitDays: null as number | null,
    lastSentAt,
  };

  if (!webhook) {
    return { sent: false, configured: false, reason: "not_configured", ...base };
  }

  if (!options.force && lastSentAt) {
    const age = Date.now() - Date.parse(lastSentAt);
    if (Number.isFinite(age) && age < DIGEST_INTERVAL_MS) {
      return { sent: false, configured: true, reason: "recent", ...base };
    }
  }

  const [offers, applications] = await Promise.all([
    listOffers(),
    listApplications(),
  ]);
  const waiting = applications.filter(
    (application) =>
      application.status === "new" || application.status === "reviewing",
  );

  let oldestWaitDays: number | null = null;
  for (const application of waiting) {
    const days = waitDays(application.created_at);
    if (days === null) continue;
    oldestWaitDays = oldestWaitDays === null ? days : Math.max(oldestWaitDays, days);
  }

  const summary: DigestSummary = {
    offers,
    openOffers: offers.length,
    waiting: waiting.length,
    oldestWaitDays,
  };

  const posted = await post(webhook, {
    username: "Coeso Offers Board",
    embeds: [digestEmbed(origin, summary)],
  });

  if (!posted.ok) {
    return {
      sent: false,
      configured: true,
      reason: "failed",
      openOffers: summary.openOffers,
      waiting: summary.waiting,
      oldestWaitDays: summary.oldestWaitDays,
      lastSentAt,
    };
  }

  const sentAt = new Date().toISOString();
  await setSetting(DIGEST_KEY, sentAt).catch((error) =>
    console.error("[notify] could not record the weekly digest", error),
  );

  return {
    sent: true,
    configured: true,
    openOffers: summary.openOffers,
    waiting: summary.waiting,
    oldestWaitDays: summary.oldestWaitDays,
    lastSentAt: sentAt,
  };
}

/** Weekly, at most once, whenever the owner opens the Control room. */
export async function ensureWeeklyDigest(
  origin: string,
): Promise<WeeklyDigestResult> {
  return sendWeeklyDigest(origin);
}

export interface BackfillResult {
  /** Unread applications found. */
  total: number;
  sent: number;
  /** Already posted to Discord by an earlier click or a live notification. */
  skipped: number;
  failed: number;
  configured: boolean;
  error?: "not_configured";
}

/**
 * One-off catch-up: posts every application still marked `new` that Discord has
 * not seen, which is what built up while the webhook was unset. Idempotent — a
 * second click only covers what the first one failed to deliver.
 */
export async function pushUnreadApplications(
  origin: string,
): Promise<BackfillResult> {
  const config = await discordConfig();
  const webhook = config.webhook;
  const result: BackfillResult = {
    total: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    configured: Boolean(webhook),
  };

  if (!webhook) {
    result.error = "not_configured";
    return result;
  }

  const unread = await listUnreadApplications();
  result.total = unread.length;
  if (unread.length === 0) return result;

  const notified = await readNotifiedIds();

  for (const application of unread) {
    if (notified.has(application.id)) {
      result.skipped += 1;
      continue;
    }

    // Deleting an offer takes its applications with it, so a missing offer here
    // only means the row changed under us; skip it rather than post half a card.
    const offer = await getOffer(application.offer_id);
    if (!offer) {
      result.failed += 1;
      continue;
    }

    const posted = await post(
      webhook,
      messageBody(
        { application, offer, origin },
        "unread application recovered from before notifications were on",
        config.mention,
      ),
    );

    if (!posted.ok) {
      result.failed += 1;
      continue;
    }

    await rememberNotified(notified, application.id);
    result.sent += 1;
  }

  return result;
}
