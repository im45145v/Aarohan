import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/**
 * Central admin panel. Access: members of the Appwrite `admins` team.
 * TODO: guard with the signed-in session + team membership; every write goes
 * through Appwrite permissions or Functions, never UI checks alone.
 */
export default function AdminPage() {
  return (
    <div>
      <PageTitle title="Admin" intro="For the organising committee. Sign in with an admin account." />
      <ul className="grid gap-3 md:grid-cols-2">
        <Item title="Registrations">Approve, reject or override any registration.</Item>
        <Item title="Payments">Switch between manual UPI and Razorpay, set the UPI ID, payee and fee.</Item>
        <Item title="Fixtures and results">Publish matches, mark them live, and publish medals.</Item>
        <Item title="People">Replace the placeholder POC and admin accounts with real people.</Item>
      </ul>
    </div>
  );
}

function Item({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="border-line-dark bg-charcoal-2 rounded-3 border p-4">
      <h2 className="text-title">{title}</h2>
      <p className="text-text-2 mt-1">{children}</p>
    </li>
  );
}
