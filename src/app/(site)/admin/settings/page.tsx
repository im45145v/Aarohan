import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireAdmin } from "@/components/RequireSession";
import { VisibilitySettings } from "@/components/screens/VisibilitySettings";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <RequireAdmin next="/admin/settings">
      <PageTitle title="Page visibility" />
      <VisibilitySettings />
    </RequireAdmin>
  );
}
