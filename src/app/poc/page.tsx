import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "College POC", robots: { index: false } };

/**
 * College POC panel. Access: members of `poc-<college-slug>`.
 * Appwrite row permissions return only that college's registrations, so the
 * restriction holds even if this UI is bypassed.
 * TODO: list and review registrations; upload the college logo via the
 * set-college-logo Function.
 */
export default function PocPage() {
  return (
    <div>
      <PageTitle
        title="College POC"
        intro="Review your college's registrations and set its logo. You see only your own college."
      />
      <p className="text-text-2">Sign in with your POC account to continue.</p>
    </div>
  );
}
