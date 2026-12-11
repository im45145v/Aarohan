import type { Metadata } from "next";
import { Suspense } from "react";
import { VisibilityBar } from "@/components/VisibilityBar";
import { PageTitle } from "@/components/PageTitle";
import { SlashLoader } from "@/components/SlashLoader";
import { VenueFinder } from "@/components/screens/VenueFinder";

export const metadata: Metadata = { title: "Venue finder" };

export default function VenuesPage() {
  return (
    <div>
      <PageTitle title="Venues" />
      <VisibilityBar page="venues" />
      <Suspense fallback={<SlashLoader label="Loading venues" />}>
        <VenueFinder />
      </Suspense>
    </div>
  );
}
