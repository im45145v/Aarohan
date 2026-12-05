"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileMenuButton } from "./AccountMenu";
import { ThemeFlip } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

/**
 * Mobile header (under 1024px): wordmark on the left, theme flip and menu on
 * the right. On Home it floats over the poster in Paper; elsewhere it sits in
 * the page. Desktop uses the glass nav instead.
 */
export function MobileHeader() {
  const home = usePathname() === "/";
  return (
    <header className={`m-header ${home ? "over-poster" : ""}`}>
      <Link href="/" aria-label="Aarohan 3.0 home">
        <Wordmark size={22} />
      </Link>
      <div className="flex items-center gap-2">
        <ThemeFlip />
        <MobileMenuButton />
      </div>
    </header>
  );
}
