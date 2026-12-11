import type { Metadata } from "next";
import { Suspense } from "react";
import { SlashLoader } from "@/components/SlashLoader";
import { Callback } from "./Callback";

export const metadata: Metadata = { title: "Signing in", robots: { index: false } };

export default function CallbackPage() {
  return (
    <main id="main" className="page">
      <Suspense fallback={<SlashLoader label="Signing you in" />}>
        <Callback />
      </Suspense>
    </main>
  );
}
