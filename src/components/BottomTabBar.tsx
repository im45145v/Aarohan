"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS } from "./nav";

/** Mobile bottom tab bar. Hidden from md up, where the header nav takes over. */
export function BottomTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="border-line-dark bg-charcoal-2 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`text-caption flex h-14 flex-col items-center justify-center font-bold ${
                  active ? "text-paper" : "text-text-3"
                }`}
              >
                <span
                  aria-hidden
                  className={`mb-1 h-1 w-6 rounded-full ${active ? "bg-paper" : "bg-transparent"}`}
                />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
