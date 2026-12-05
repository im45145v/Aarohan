import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/PageTitle";
import { SlashLoader } from "@/components/Wordmark";
import { SignInScreen } from "./SignInScreen";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <div className="max-w-md">
      <PageTitle
        title="Sign in"
        intro="Use your email to see your registration, QR pass and starred matches."
      />
      <Suspense fallback={<SlashLoader />}>
        <SignInScreen />
      </Suspense>
    </div>
  );
}
