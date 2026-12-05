import type { Metadata } from "next";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { RegisterFlow } from "./RegisterFlow";

export const metadata: Metadata = { title: "Register" };

/**
 * Per-person registration. Everyone registers individually for every sport,
 * including the Team ones. Teams are on hold: no team UI.
 */
export default function RegisterPage() {
  return <RegisterFlow notice={<PrivacyNotice />} />;
}
