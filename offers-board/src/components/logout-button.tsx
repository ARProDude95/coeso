"use client";

import { useRouter } from "next/navigation";

export function LogoutButton({ stacked = false }: { stacked?: boolean } = {}) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      className={
        stacked
          ? "block w-full rounded-lg px-3 py-2 text-left transition-colors hover:bg-coal-soft hover:text-paper"
          : "btn"
      }
    >
      Sign out
    </button>
  );
}
