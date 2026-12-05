"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { NavIcon, SIGN_OUT_ROUTE } from "./NavIcon";
import { MAIN_MENU, STAFF_MENU, activeHref, type NavItem } from "./nav";

/**
 * Desktop side menu (md and up): 20px icon with the label beside it, active
 * row filled Court Blue. Staff items sit under a "Staff" heading and show only
 * to POC and admin roles.
 */
export function SideMenu() {
  const pathname = usePathname();
  const { status, roles, signOut } = useAuth();
  const visible = roles.isStaff ? [...MAIN_MENU, ...STAFF_MENU] : MAIN_MENU;
  const active = activeHref(pathname, visible);

  return (
    <aside
      aria-label="Site menu"
      className="border-line-dark bg-charcoal-2 fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r px-3 py-5 md:flex"
    >
      <Link href="/" aria-label="Aarohan 3.0 home" className="mb-5 block px-3">
        <Image
          src="/brand/aarohan-wordmark-dark.svg"
          alt="Aarohan 3.0"
          width={152}
          height={30}
          priority
          className="h-[26px] w-auto"
        />
      </Link>
      <nav aria-label="Primary" className="flex flex-1 flex-col gap-0.5">
        {MAIN_MENU.map((item) => (
          <MenuLink key={item.href} item={item} on={item.href === active} />
        ))}
        {roles.isStaff ? (
          <>
            <p className="text-text-3 text-caption px-3 pt-5 pb-1.5 font-bold tracking-[var(--tracking-date)] uppercase">
              Staff
            </p>
            {STAFF_MENU.map((item) => (
              <MenuLink key={item.href} item={item} on={item.href === active} />
            ))}
          </>
        ) : null}
        <div className="flex-1" />
        {status === "user" ? (
          <button type="button" onClick={() => void signOut()} className={rowClass(false)}>
            <NavIcon route={SIGN_OUT_ROUTE} size={20} />
            Sign out
          </button>
        ) : (
          <MenuLink item={{ href: "/sign-in", label: "Sign in" }} on={pathname === "/sign-in"} />
        )}
      </nav>
    </aside>
  );
}

function rowClass(on: boolean) {
  return `text-body flex w-full items-center gap-3 rounded-3 px-3 py-2.5 text-left font-bold ${
    on ? "bg-blue text-white" : "text-text-2 hover:bg-charcoal-3"
  }`;
}

function MenuLink({ item, on }: { item: NavItem; on: boolean }) {
  return (
    <Link href={item.href} aria-current={on ? "page" : undefined} className={rowClass(on)}>
      <NavIcon route={item.href} size={20} />
      {item.label}
    </Link>
  );
}
