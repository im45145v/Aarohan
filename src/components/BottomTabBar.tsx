"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "./NavIcon";
import { TABS, activeHref } from "./nav";

/**
 * Mobile bottom tab bar: 22px icon with the label underneath. The active tab
 * is a Court Blue pill with a white icon. Hidden from md up (side menu takes
 * over) and on /register, where a sticky action bar replaces it.
 */
export function BottomTabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/register")) return null;
  const active = activeHref(pathname, TABS);
  return (
    <nav
      aria-label="Primary"
      className="border-line-dark bg-charcoal-2 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map((t) => {
          const on = t.href === active;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`text-caption flex flex-col items-center justify-center gap-[5px] pt-2.5 pb-2 font-bold ${
                  on ? "text-paper" : "text-text-3"
                }`}
              >
                <span
                  className={`flex h-[30px] w-[52px] items-center justify-center rounded-full ${
                    on ? "bg-blue text-white" : ""
                  }`}
                >
                  <NavIcon route={t.href} size={22} />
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
