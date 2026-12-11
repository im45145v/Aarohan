"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SlashLoader } from "@/components/SlashLoader";
import { EmptyState } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthProvider";
import { safeNext } from "@/lib/auth/safeNext";

/** Magic-link landing: Appwrite appends userId and secret, we turn them into a session. */
export function Callback() {
  const params = useSearchParams();
  const router = useRouter();
  const { completeSession } = useAuth();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  const userId = params.get("userId");
  const secret = params.get("secret");
  const next = safeNext(params.get("next"));

  useEffect(() => {
    if (started.current || !userId || !secret) return;
    started.current = true;
    completeSession(userId, secret)
      .then(() => router.replace(next))
      .catch(() => setFailed(true));
  }, [userId, secret, next, completeSession, router]);

  if (failed || !userId || !secret) {
    return (
      <EmptyState title="That sign-in link didn't work.">
        It may have expired or been used already.{" "}
        <Link href="/register" className="underline">
          Request a new one
        </Link>
        .
      </EmptyState>
    );
  }
  return <SlashLoader label="Signing you in" />;
}
