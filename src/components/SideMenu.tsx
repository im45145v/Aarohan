"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useNavState } from "@/lib/VisibilityProvider";
import { NavIcon, SIGN_OUT_ROUTE } from "./NavIcon";
import { HiddenBadge } from "./VisibilityIcons";
import { activeHref, buildMainMenu, buildStaffMenu, type NavItem } from "./nav";

/**
 * Desktop side menu (md and up): 20px icon with the label beside it, active
 * row filled Court Blue. Follows the same visibility rules as the tab bar.
 * Staff items sit under a "Staff" heading: admins see all of them, a college
 * POC sees POC approvals.
 */
export function SideMenu() {
  const pathname = usePathname();
  const { signOut } = useAuth();
  const nav = useNavState();
  const main = buildMainMenu(nav);
  const staff = buildStaffMenu(nav.role);
  const active = activeHref(pathname, [...main, ...staff]);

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
        {main.map((item) => (
          <MenuLink
            key={item.href}
            item={item}
            on={item.href === active}
            level={nav.levelOf(item.href)}
            admin={nav.role === "admin"}
          />
        ))}
        {staff.length > 0 ? (
          <>
            <p className="text-text-3 text-caption px-3 pt-5 pb-1.5 font-bold tracking-[var(--tracking-date)] uppercase">
              Staff
            </p>
            {staff.map((item) => (
              <MenuLink key={item.href} item={item} on={item.href === active} level={null} admin={false} />
            ))}
          </>
        ) : null}
        <div className="flex-1" />
        {nav.signedIn ? (
          <button type="button" onClick={() => void signOut()} className={rowClass(false)}>
            <NavIcon route={SIGN_OUT_ROUTE} size={20} />
            Sign out
          </button>
        ) : (
          <MenuLink
            item={{ href: "/sign-in", label: "Sign in" }}
            on={pathname === "/sign-in"}
            level={null}
            admin={false}
          />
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

function MenuLink({
  item,
  on,
  level,
  admin,
}: {
  item: NavItem;
  on: boolean;
  level: string | null;
  admin: boolean;
}) {
  const badge = admin && level !== null && level !== "public";
  return (
    <Link
      href={item.href}
      prefetch={level !== null && level !== "public" ? false : undefined}
      aria-current={on ? "page" : undefined}
      className={rowClass(on)}
    >
      <NavIcon route={item.href} size={20} />
      {item.label}
      {badge ? (
        <span className="ml-auto">
          <HiddenBadge />
        </span>
      ) : null}
    </Link>
  );
}
