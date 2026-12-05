import type { Metadata } from "next";
import { PocHome } from "./PocHome";

export const metadata: Metadata = { title: "POC approvals", robots: { index: false } };

/**
 * College POC approvals. POCs read their own college's registrations (enforced
 * by Appwrite row permissions) and approve or reject through the
 * approve-registration Function. Stub for now.
 */
export default function PocPage() {
  return <PocHome />;
}
