"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useNavState } from "@/lib/VisibilityProvider";
import { DesktopAccountMenu } from "./AccountMenu";
import { ThemeToggle } from "./ThemeToggle";
import { HiddenBadge } from "./VisibilityIcons";
import { Wordmark } from "./Wordmark";
import { activeHref, buildMainMenu, type NavItem } from "./nav";

/** The pages the nav shows: Home, then Schedule, Medals and Venues when the viewer can see them. Never Register. */
function navLinks(items: NavItem[]): NavItem[] {
  return items.filter((i) => ["/", "/schedule", "/medals", "/venues"].includes(i.href) && i.href !== "/register");
}

/**
 * Desktop glass nav (1024px and up): wordmark, links, theme toggle, account and
 * the gold Register button. Links follow the same visibility rules as the
 * tab bar; admins get the eye badge on pages others can't fully see.
 */
export function SiteNav() {
  const pathname = usePathname();
  const nav = useNavState();
  const links = navLinks(buildMainMenu(nav));
  const active = activeHref(pathname, links);
  return (
    <header className="site-nav glass">
      <Link href="/" aria-label="Aarohan 3.0 home">
        <Wordmark size={24} slanted={false} />
      </Link>
      <nav aria-label="Primary" className="links">
        {links.slice(0, 1).map((l) => (
          <Link key={l.href} href={l.href} aria-current={l.href === active ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
        <Link href="/#arena">Sports</Link>
        {links.slice(1).map((l) => {
          const level = nav.levelOf(l.href);
          const gated = level !== null && level !== "public";
          return (
            <Link
              key={l.href}
              href={l.href}
              prefetch={gated ? false : undefined}
              aria-current={l.href === active ? "page" : undefined}
            >
              {l.label}
              {nav.role === "admin" && gated ? <HiddenBadge size={14} /> : null}
            </Link>
          );
        })}
      </nav>
      <ThemeToggle />
      <DesktopAccountMenu />
      <Link href="/register" className="btn btn-register" style={{ height: 44 }}>
        Register <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
      </Link>
    </header>
  );
}
