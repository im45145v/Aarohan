import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "My pass" };

/**
 * Participant dashboard.
 * TODO: read the signed-in user's registration and payment (row permissions
 * let them read only their own), render the QR pass once approved, and list
 * starred matches from the schedule.
 */
export default function DashboardPage() {
  return (
    <div>
      <PageTitle title="My pass" intro="Your registration, payment and entry pass in one place." />
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Status">
          <p>You&apos;re not signed in.</p>
          <Link href="/register" className="mt-3 inline-block font-bold underline">
            Register for Aarohan 3.0
          </Link>
        </Card>
        <Card title="QR pass">
          <div
            aria-label="QR pass placeholder"
            className="border-line-dark text-text-3 rounded-2 text-caption grid aspect-square w-40 place-items-center border border-dashed text-center"
          >
            Appears once your registration is approved
          </div>
        </Card>
        <Card title="Starred matches">
          <p className="text-text-2">Star matches on the schedule to keep them here.</p>
        </Card>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-line-dark bg-charcoal-2 rounded-3 border p-4">
      <h2 className="text-title">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
