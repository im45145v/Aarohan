import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireAdmin } from "@/components/RequireSession";
import { AdminVenues } from "@/components/screens/AdminVenues";

export const metadata: Metadata = { title: "Venues", robots: { index: false } };

export default function Page() {
  return (
    <RequireAdmin next="/admin/venues">
      <PageTitle title="Venues" />
      <AdminVenues />
    </RequireAdmin>
  );
}
