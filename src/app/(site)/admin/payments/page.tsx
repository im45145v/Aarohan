import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { PaymentsReview } from "./PaymentsReview";

export const metadata: Metadata = { title: "Payments", robots: { index: false } };

export default function Page() {
  return (
    <RequireStaff next="/admin/payments">
      <PageTitle title="Payments" />
      <PaymentsReview />
    </RequireStaff>
  );
}
