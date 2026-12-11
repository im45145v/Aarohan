"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { SlashLoader } from "./SlashLoader";

/**
 * Client-side session gate. Appwrite sessions live in the browser, so the
 * redirect happens here; the data itself is protected by Appwrite row
 * permissions, which hold even if this gate is bypassed.
 */
export function RequireSession({ next, children }: { next: string; children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "guest") router.replace(`/register?next=${encodeURIComponent(next)}`);
  }, [status, next, router]);

  if (status !== "user")
    return <SlashLoader label={status === "guest" ? "Taking you to register" : "Loading"} />;
  return <>{children}</>;
}

/** Staff gate: POC or admin only. Shows a plain notice to everyone else. */
export function RequireStaff({ next, children }: { next: string; children: ReactNode }) {
  const { status, roles } = useAuth();
  return (
    <RequireSession next={next}>
      {status === "user" && !roles.isStaff ? (
        <p className="text-fg-2 text-body">This area is for the organising committee and college POCs.</p>
      ) : (
        children
      )}
    </RequireSession>
  );
}

/** Admin gate: members of the `admins` team only. */
export function RequireAdmin({ next, children }: { next: string; children: ReactNode }) {
  const { status, roles } = useAuth();
  return (
    <RequireSession next={next}>
      {status === "user" && !roles.isAdmin ? (
        <p className="text-fg-2 text-body">This area is for central admins.</p>
      ) : (
        children
      )}
    </RequireSession>
  );
}
