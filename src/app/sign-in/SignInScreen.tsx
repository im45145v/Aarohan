"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { RibbonLoader } from "@/components/Ribbon";
import { SignInPanel } from "@/components/SignInPanel";
import { useAuth } from "@/lib/auth/AuthProvider";
import { safeNext } from "@/lib/auth/safeNext";
import { useNavState } from "@/lib/VisibilityProvider";
import { GATED_PAGES } from "@/lib/visibility";

export function SignInScreen() {
  const next = safeNext(useSearchParams().get("next"));
  const { status } = useAuth();
  const router = useRouter();
  const nav = useNavState();
  // Only pages a signed-out visitor can actually open are mentioned.
  const browse = GATED_PAGES.filter((p) => nav.canSee(p.href));

  useEffect(() => {
    if (status === "user") router.replace(next);
  }, [status, next, router]);

  if (status === "loading" || status === "user") return <RibbonLoader />;
  return (
    <>
      <SignInPanel next={next} />
      {browse.length > 0 ? (
        <p className="text-text-3 text-caption mt-6">
          Just browsing?{" "}
          {browse.map((l, i) => (
            <span key={l.href}>
              {i > 0 ? (i === browse.length - 1 ? " and " : ", ") : null}
              <Link href={l.href} prefetch={false} className="underline">
                {l.label}
              </Link>
            </span>
          ))}{" "}
          {browse.length === 1 ? "needs" : "need"} no account.
        </p>
      ) : null}
    </>
  );
}
