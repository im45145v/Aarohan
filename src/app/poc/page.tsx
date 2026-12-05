import type { Metadata } from "next";
import { StaffStub } from "@/components/StaffStub";

export const metadata: Metadata = { title: "POC approvals", robots: { index: false } };

/**
 * College POC approvals. POCs read their own college's registrations (enforced
 * by Appwrite row permissions) and approve or reject through the
 * approve-registration Function.
 */
export default function PocPage() {
  return (
    <StaffStub title="POC approvals" next="/poc">
      Review your college&apos;s registrations and approve or reject them here.
    </StaffStub>
  );
}
