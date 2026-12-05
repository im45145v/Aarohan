"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { RibbonLoader } from "@/components/Ribbon";
import { SignInPanel } from "@/components/SignInPanel";
import { useAuth } from "@/lib/auth/AuthProvider";
import { safeNext } from "@/lib/auth/safeNext";

export function SignInScreen() {
  const next = safeNext(useSearchParams().get("next"));
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "user") router.replace(next);
  }, [status, next, router]);

  if (status === "loading" || status === "user") return <RibbonLoader />;
  return (
    <>
      <SignInPanel next={next} />
      <p className="text-text-3 text-caption mt-6">
        Just browsing?{" "}
        <Link href="/schedule" className="underline">
          The schedule
        </Link>
        ,{" "}
        <Link href="/medals" className="underline">
          medals
        </Link>{" "}
        and{" "}
        <Link href="/venues" className="underline">
          venues
        </Link>{" "}
        need no account.
      </p>
    </>
  );
}
