"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNavState } from "@/lib/VisibilityProvider";
import { NavIcon } from "./NavIcon";
import { HiddenBadge } from "./VisibilityIcons";
import { activeHref, buildTabs } from "./nav";

/**
 * Mobile bottom tab bar: 22px icon with the label underneath. The active tab
 * is a Court Blue pill with a white icon. Tabs the viewer can't see are
 * removed and the rest share the width. Admins see every tab, with a small
 * eye badge on pages others can't fully see. Hidden from md up (side menu
 * takes over) and on /register, where a sticky action bar replaces it.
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
      className="border-line-dark bg-charcoal-2 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const on = t.href === active;
          const level = nav.levelOf(t.href);
          const badge = nav.role === "admin" && level !== null && level !== "public";
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                prefetch={level !== null && level !== "public" ? false : undefined}
                aria-current={on ? "page" : undefined}
                className={`text-caption flex flex-col items-center justify-center gap-[5px] pt-2.5 pb-2 font-bold ${
                  on ? "text-paper" : "text-text-3"
                }`}
              >
                <span
                  className={`relative flex h-[30px] w-[52px] items-center justify-center rounded-full ${
                    on ? "bg-blue text-white" : ""
                  }`}
                >
                  <NavIcon route={t.href} size={22} />
                  {badge ? (
                    <span className="absolute top-0 right-2 rounded-full shadow-[0_0_0_2px_var(--color-charcoal-2)]">
                      <HiddenBadge />
                    </span>
                  ) : null}
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
