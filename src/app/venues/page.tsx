import type { Metadata } from "next";
import { FEST } from "@/data/fest";
import { PageTitle } from "@/components/PageTitle";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";

export const metadata: Metadata = { title: "Venue finder" };

/**
 * Khelgaon venue finder.
 * TODO: load `venues` (name, category, sport, mapX/mapY, slug) from Appwrite,
 * pin them on the map, filter by category/sport, and support /venues?v=<slug>
 * deep links from schedule entries. Venue rows come from Achal's list.
 */
export default function VenuesPage() {
  return (
    <div>
      <PageTitle title="Venue finder" intro={`Every court, pitch and hall at ${FEST.venue}, ${FEST.city}.`} />
      <PhotoPlaceholder label="Khelgaon map" className="aspect-[4/3] w-full md:aspect-[16/9]" />
      <p className="text-text-2 mt-4">Venues are added once the committee confirms the campus layout.</p>
    </div>
  );
}
