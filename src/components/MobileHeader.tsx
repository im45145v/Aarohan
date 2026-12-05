"use client";

import Image from "next/image";
import Link from "next/link";
import { initialsOf, useAuth } from "@/lib/auth/AuthProvider";

/** Mobile header: wordmark and the account chip. Desktop uses the side menu instead. */
export function MobileHeader() {
  const { status, user } = useAuth();
  return (
    <header className="flex items-center justify-between px-5 pt-3.5 pb-3.5 md:hidden">
      <Link href="/" aria-label="Aarohan 3.0 home">
        <Image
          src="/brand/aarohan-wordmark-dark.svg"
          alt="Aarohan 3.0"
          width={112}
          height={22}
          priority
          className="h-[22px] w-auto"
        />
      </Link>
      {status === "user" ? (
        <Link
          href="/dashboard"
          aria-label="Your dashboard"
          className="border-line-dark bg-charcoal-2 text-caption grid h-[30px] w-[30px] place-items-center rounded-full border font-bold"
        >
          {initialsOf(user)}
        </Link>
      ) : status === "guest" ? (
        <Link href="/sign-in" className="text-caption border-text-3 rounded-1 border px-3 py-1.5 font-bold">
          Sign in
        </Link>
      ) : (
        <span className="h-[30px] w-[30px]" aria-hidden />
      )}
    </header>
  );
}
