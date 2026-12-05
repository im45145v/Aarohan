import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireAdmin } from "@/components/RequireSession";
import { PaymentSettingsForm } from "@/components/screens/PaymentSettingsForm";
import { VisibilitySettings } from "@/components/screens/VisibilitySettings";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <RequireAdmin next="/admin/settings">
      <PageTitle title="Settings" />
      <h2 className="font-display mb-3 text-2xl uppercase">Payment</h2>
      <PaymentSettingsForm />
      <h2 className="font-display mt-10 mb-3 text-2xl uppercase">Page visibility</h2>
      <VisibilitySettings />
    </RequireAdmin>
  );
}
