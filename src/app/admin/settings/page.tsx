import type { Metadata } from "next";
import { StaffStub } from "@/components/StaffStub";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function Page() {
  return (
    <StaffStub title="Settings" next="/admin/settings">
      UPI ID, payee name, fee and the Razorpay switch.
    </StaffStub>
  );
}
