"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileMenuButton } from "./AccountMenu";
import { ThemeFlip } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

const OVER_PHOTO = ["/", "/register", "/medals"];

/**
 * Mobile header (under 1024px): wordmark on the left, theme flip and menu on
 * the right. On Home, Register and Medals it floats as transparent glass over
 * the dark photo, in both themes. Elsewhere it sits in the page. Desktop uses
 * the glass nav instead.
 */
export function MobileHeader() {
  const path = usePathname();
  const overPhoto = OVER_PHOTO.some((p) => path === p || (p !== "/" && path.startsWith(`${p}/`)));
  return (
    <header className={`m-header ${overPhoto ? "over-poster" : ""}`}>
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
