import type { Metadata } from "next";
import { Suspense } from "react";
import { SlashLoader } from "@/components/SlashLoader";
import { RegisterFlow } from "./RegisterFlow";

export const metadata: Metadata = { title: "Register" };

/**
 * Per-person registration. Everyone registers individually for every sport,
 * including the Team ones. Teams are on hold: no team UI.
 * A pending or rejected registration can be corrected at /register?edit=1.
 */
export default function RegisterPage() {
  return (
    <Suspense fallback={<SlashLoader />}>
      <RegisterFlow />
    </Suspense>
  );
}
