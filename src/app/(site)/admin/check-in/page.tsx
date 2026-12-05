import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { CheckInScanner } from "@/components/screens/CheckInScanner";

export const metadata: Metadata = { title: "Check-in", robots: { index: false } };

export default function CheckInPage() {
  return (
    <RequireStaff next="/admin/check-in">
      <PageTitle title="Check-in scanner" />
      <CheckInScanner />
    </RequireStaff>
  );
}
