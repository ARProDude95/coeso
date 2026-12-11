"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoutButton } from "@/components/logout-button";

/** `/offers/:id` belongs to Board just as much as `/offers` does. */
function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  href,
  pathname,
  children,
  onNavigate,
  stacked = false,
}: {
  href: string;
  pathname: string;
  children: React.ReactNode;
  onNavigate?: () => void;
  /** A row in the phone menu: the flat underline would sit on the next row. */
  stacked?: boolean;
}) {
  return (
    <Link
      href={href}
      data-active={isActive(pathname, href)}
      onClick={onNavigate}
      className={
        stacked
          ? "block rounded-lg px-3 py-2 transition-colors data-[active=true]:text-ember hover:bg-coal-soft hover:text-paper"
          : "nav-link"
      }
    >
      {children}
    </Link>
  );
}

/**
 * The header nav. A phone cannot fit every label beside the wordmark, so the
 * links collapse into a menu and the username stays on the bar; without that
 * the row grew past the viewport and pushed Results and Sign out off-screen.
 */
export function SiteNav({
  session,
}: {
  session: { username: string; role: "admin" | "viewer" } | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Changing page closes the menu, so it never hangs over the next screen.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  /** The same links, flat on the bar or stacked in the phone menu. */
  function renderLinks(stacked: boolean) {
    return (
      <>
        <a
          href="https://coeso.biz"
          className={
            stacked
              ? "block rounded-lg px-3 py-2 transition-colors hover:bg-coal-soft hover:text-paper"
              : "nav-link"
          }
        >
          Coeso
        </a>
        <NavLink href="/offers" pathname={pathname} stacked={stacked}>
          Board
        </NavLink>
        <NavLink href="/applications" pathname={pathname} stacked={stacked}>
          My applications
        </NavLink>
        {/* "Control room" not "Admin": the signed-in username sits right
            beside this link and the nav is uppercased, so an admin account
            called admin read "ADMIN ADMIN". */}
        {session?.role === "admin" ? (
          <NavLink href="/admin" pathname={pathname} stacked={stacked}>
            Control room
          </NavLink>
        ) : null}
        {/* Open to every member: proof the board places, never who. */}
        <NavLink href="/results" pathname={pathname} stacked={stacked}>
          Results
        </NavLink>
      </>
    );
  }

  return (
    <nav className="relative flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-mute sm:gap-6">
      <div className="hidden items-center gap-4 sm:flex sm:gap-6">
        {renderLinks(false)}
      </div>

      {session ? (
        <>
          {/* The username is the way into the member's own profile, so it
              stays visible on small screens too. */}
          <Link
            href="/profile"
            data-active={isActive(pathname, "/profile")}
            className="nav-link text-paper/70"
            title="Your profile"
          >
            {session.username}
          </Link>
          <span className="hidden sm:inline-flex">
            <LogoutButton />
          </span>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="header-nav-menu"
            aria-label="Menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-paper transition-colors hover:border-line-bright sm:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              {open ? (
                <path d="M5 5l10 10M15 5L5 15" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" />
              )}
            </svg>
          </button>
        </>
      ) : (
        <Link
          href="/login"
          className="rounded-full border border-ember/60 px-3 py-1.5 text-ember transition hover:bg-ember hover:text-ink"
        >
          Sign in
        </Link>
      )}

      {session && open ? (
        <div
          id="header-nav-menu"
          className="absolute top-full right-0 z-30 mt-3 w-60 rounded-xl border border-line-bright/80 bg-ink-deep p-2 text-[10px] shadow-[0_24px_50px_-18px_rgba(0,0,0,0.95)] sm:hidden"
        >
          <div className="flex flex-col gap-0.5">
            {renderLinks(true)}
          </div>
          <div className="mt-1 border-t border-line pt-2">
            <LogoutButton stacked />
          </div>
        </div>
      ) : null}
    </nav>
  );
}
