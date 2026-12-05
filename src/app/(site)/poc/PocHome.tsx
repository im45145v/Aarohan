"use client";

import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { EmptyState } from "@/components/ui";
import { collegeBySlug } from "@/data/colleges";
import { useAuth } from "@/lib/auth/AuthProvider";

export function PocHome() {
  const { roles } = useAuth();
  const colleges = roles.pocSlugs.map((s) => collegeBySlug(s)?.name ?? s);
  return (
    <RequireStaff next="/poc">
      <PageTitle
        title="POC approvals"
        intro={colleges.length > 0 ? colleges.join(", ") : "All colleges (admin view)"}
      />
      <EmptyState title="Not built yet.">
        Review your college&apos;s registrations and approve or reject them here.
      </EmptyState>
    </RequireStaff>
  );
}
