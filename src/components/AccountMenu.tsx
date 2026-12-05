"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { initialsOf, useAuth } from "@/lib/auth/AuthProvider";
import { useNavState } from "@/lib/VisibilityProvider";
import { NavIcon, SIGN_OUT_ROUTE } from "./NavIcon";
import { HiddenBadge } from "./VisibilityIcons";
import { activeHref, buildMainMenu, buildStaffMenu, type NavItem } from "./nav";

/**
 * Full menu: the same rules as the tab bar and nav (pages the viewer can't see
 * are absent), then a Staff section for admins and college POCs, then sign in
 * or out. Used in the mobile menu sheet and the desktop account popover.
 */
function MenuList({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const { signOut } = useAuth();
  const nav = useNavState();
  const main = buildMainMenu(nav);
  const staff = buildStaffMenu(nav.role);
  const active = activeHref(pathname, [...main, ...staff]);
  const row = (item: NavItem, level: string | null, admin: boolean) => {
    const gated = level !== null && level !== "public";
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch={gated ? false : undefined}
        aria-current={item.href === active ? "page" : undefined}
        onClick={onNavigate}
        className="menu-row"
      >
        <NavIcon route={item.href} size={20} />
        {item.label}
        {admin && gated ? (
          <span className="ml-auto">
            <HiddenBadge />
          </span>
        ) : null}
      </Link>
    );
  };
  return (
    <>
      {main.map((item) => row(item, nav.levelOf(item.href), nav.role === "admin"))}
      {staff.length > 0 ? (
        <>
          <p className="menu-head">Staff</p>
          {staff.map((item) => row(item, null, false))}
        </>
      ) : null}
      {nav.signedIn ? (
        <button
          type="button"
          className="menu-row"
          onClick={() => {
            onNavigate();
            void signOut();
          }}
        >
          <NavIcon route={SIGN_OUT_ROUTE} size={20} />
          Sign out
        </button>
      ) : (
        row({ href: "/register", label: "Register" }, null, false)
      )}
    </>
  );
}

/** Mobile: hamburger that opens the menu as a glass sheet from the top. */
export function MobileMenuButton() {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        <Menu size={20} strokeWidth={2} aria-hidden="true" />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        className="menu-sheet glass"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="menu-head p-0">Menu</span>
          <button type="button" className="icon-btn" aria-label="Close menu" onClick={close}>
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-col gap-0.5">
          <MenuList onNavigate={close} />
        </div>
      </dialog>
    </>
  );
}

/** Desktop: account chip (initials, or Sign in) with a popover menu. */
export function DesktopAccountMenu() {
  const { status, user } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (status === "guest") {
    return (
      <Link href="/register" className="btn btn-ghost" style={{ height: 44, padding: "0 18px" }}>
        Register
      </Link>
    );
  }
  if (status !== "user") return <span className="size-[44px]" aria-hidden />;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className="icon-btn"
        style={{ width: 44, height: 44, borderRadius: 999 }}
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {initialsOf(user)}
      </button>
      {open ? (
        <div className="menu-pop glass">
          <MenuList onNavigate={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}
