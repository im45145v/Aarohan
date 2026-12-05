import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireAdmin } from "@/components/RequireSession";
import { AdminSchedule } from "@/components/screens/AdminSchedule";

export const metadata: Metadata = { title: "Schedule", robots: { index: false } };

export default function Page() {
  return (
    <RequireAdmin next="/admin/schedule">
      <PageTitle title="Schedule" />
      <AdminSchedule />
    </RequireAdmin>
  );
}
