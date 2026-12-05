import Image from "next/image";
import Link from "next/link";
import { TABS } from "./nav";

export function SiteHeader() {
  return (
    <header className="border-line-dark bg-charcoal/95 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="Aarohan 3.0 home" className="shrink-0">
          {/* Dark-ground wordmark: Paper letters for the charcoal header. */}
          <Image
            src="/brand/aarohan-wordmark-dark.svg"
            alt="Aarohan 3.0"
            width={160}
            height={32}
            priority
            className="h-6 w-auto"
          />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-5 md:flex">
          {TABS.slice(1).map((t) => (
            <Link key={t.href} href={t.href} className="text-text-2 hover:text-paper font-bold">
              {t.label}
            </Link>
          ))}
        </nav>
        <Link href="/register" className="btn-primary hover:brightness-110">
          Register
        </Link>
      </div>
    </header>
  );
}
