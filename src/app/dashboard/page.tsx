import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RequireSession } from "@/components/RequireSession";
import { Dashboard } from "@/components/screens/Dashboard";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function DashboardPage() {
  return (
    <RequireSession next="/dashboard">
      <PageTitle title="My fest" />
      <Dashboard />
    </RequireSession>
  );
}
