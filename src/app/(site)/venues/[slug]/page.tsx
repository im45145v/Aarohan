import type { Metadata } from "next";
import { Suspense } from "react";
import { VisibilityBar } from "@/components/VisibilityBar";
import { PageTitle } from "@/components/PageTitle";
import { SlashLoader } from "@/components/SlashLoader";
import { VenueFinder } from "@/components/screens/VenueFinder";

export const metadata: Metadata = { title: "Venue finder" };

/** Deep link: /venues/<slug> opens the finder with that venue selected. */
export default function VenuePage({ params }: PageProps<"/venues/[slug]">) {
  return (
    <div>
      <PageTitle title="Venues" />
      <VisibilityBar page="venues" />
      <Suspense fallback={<SlashLoader label="Loading venues" />}>
        <SelectedVenue params={params} />
      </Suspense>
    </div>
  );
}

async function SelectedVenue({ params }: { params: PageProps<"/venues/[slug]">["params"] }) {
  const { slug } = await params;
  return <VenueFinder initialSlug={slug} />;
}
