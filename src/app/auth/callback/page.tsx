import type { Metadata } from "next";
import { Suspense } from "react";
import { RibbonLoader } from "@/components/Ribbon";
import { Callback } from "./Callback";

export const metadata: Metadata = { title: "Signing in", robots: { index: false } };

export default function CallbackPage() {
  return (
    <Suspense fallback={<RibbonLoader label="Signing you in" />}>
      <Callback />
    </Suspense>
  );
}
