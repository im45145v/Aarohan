import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { ResultsManager } from "@/components/admin/ResultsManager";

export const metadata: Metadata = { title: "Results", robots: { index: false } };

export default function Page() {
  return (
    <RequireStaff next="/admin/results">
      <PageTitle title="Results" />
      <div className="bg-bg-2 border-line rounded-2 mb-4 border p-4">
        <p className="text-body text-fg-2">
          Assign gold, silver, and bronze medals for each of the 15 events. Each college can win only one medal
          per event. Save results as drafts to work incrementally, then publish them to make them visible on the
          public Medals page.
        </p>
      </div>
      <ResultsManager />
    </RequireStaff>
  );
}
