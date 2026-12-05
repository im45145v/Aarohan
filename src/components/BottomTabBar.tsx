"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNavState } from "@/lib/VisibilityProvider";
import { NavIcon } from "./NavIcon";
import { HiddenBadge } from "./VisibilityIcons";
import { activeHref, buildTabs } from "./nav";

/**
 * Mobile floating glass tab bar: 21px icon with the label underneath. The
 * active tab is a gold pill with an ink icon, in both themes. Tabs the viewer
 * can't see are removed and the rest share the width. Admins see every tab,
 * with a small eye badge on pages others can't fully see. Hidden from 1024px
 * up (the nav takes over) and on /register, where the action bar replaces it.
 */
export function BottomTabBar() {
  const pathname = usePathname();
  const nav = useNavState();
  if (pathname.startsWith("/register")) return null;
  const tabs = buildTabs(nav);
  const active = activeHref(pathname, tabs);
  return (
    <nav
      aria-label="Primary"
      className="tab-bar glass"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      {tabs.map((t) => {
        const on = t.href === active;
        const level = nav.levelOf(t.href);
        const gated = level !== null && level !== "public";
        return (
          <Link
            key={t.href}
            href={t.href}
            prefetch={gated ? false : undefined}
            aria-current={on ? "page" : undefined}
          >
            <span className="pill">
              <NavIcon route={t.href} size={22} />
              {nav.role === "admin" && gated ? (
                <span className="absolute -top-1 right-0 rounded-full shadow-[0_0_0_2px_var(--glass-strong)]">
                  <HiddenBadge size={15} />
                </span>
              ) : null}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
