import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { generatePassword } from "@/lib/password";
import {
  countAdmins,
  deleteAccount,
  getAccountById,
  logAudit,
  setAccountActive,
  setAccountPassword,
} from "@/lib/store";

/**
 * A dictated password: no spaces (so it survives being read over the phone) and
 * at least 8 characters. Optional — without it the route generates one.
 */
const dictatedPassword = z
  .string()
  .trim()
  .min(8, "Use at least 8 characters")
  .max(200)
  .regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, dots, dashes, underscores only");

const patchInput = z.union([
  z.object({
    action: z.literal("reset_password"),
    password: dictatedPassword.optional(),
  }),
  z.object({ action: z.literal("set_active"), active: z.boolean() }),
]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = patchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const { id } = await params;
  const account = await getAccountById(id);
  if (!account) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (parsed.data.action === "reset_password") {
    // An admin may dictate a specific password; otherwise generate a random one.
    const password = parsed.data.password ?? generatePassword();
    // The store bumps the session version, so every cookie the old password
    // signed is dead from this moment.
    await setAccountPassword(id, password);
    await logAudit({
      actor: session.username,
      action: "account.password_reset",
      target: account.username,
      detail: "all sessions revoked",
    });
    return NextResponse.json({ ok: true, account, password });
  }

  const { active } = parsed.data;
  if (!active && account.id === session.id) {
    return NextResponse.json({ error: "cannot_disable_self" }, { status: 400 });
  }
  if (!active && account.role === "admin" && (await countAdmins()) <= 1) {
    return NextResponse.json({ error: "last_admin" }, { status: 409 });
  }

  await setAccountActive(id, active);
  await logAudit({
    actor: session.username,
    action: active ? "account.enabled" : "account.disabled",
    target: account.username,
    detail: active ? "sessions revoked" : "sessions revoked",
  });
  return NextResponse.json({ ok: true, active });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (session?.role !== "admin") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (id === session.id) {
    return NextResponse.json({ error: "cannot_delete_self" }, { status: 400 });
  }

  const account = await getAccountById(id);
  if (!account) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (account.role === "admin" && (await countAdmins()) <= 1) {
    return NextResponse.json({ error: "last_admin" }, { status: 409 });
  }

  await deleteAccount(id);
  await logAudit({
    actor: session.username,
    action: "account.deleted",
    target: account.username,
    detail: account.role,
  });
  return NextResponse.json({ ok: true });
}
