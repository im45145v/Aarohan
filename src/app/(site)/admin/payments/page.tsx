import type { Metadata } from "next";
import { StaffStub } from "@/components/StaffStub";

export const metadata: Metadata = { title: "Payments", robots: { index: false } };

export default function Page() {
  return (
    <StaffStub title="Payments" next="/admin/payments">
      Review submitted UTRs and switch between manual UPI and Razorpay.
    </StaffStub>
  );
}
