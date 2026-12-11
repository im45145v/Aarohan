"use client";

import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { SlashLoader } from "@/components/SlashLoader";
import { Chip, CollegeBadge, EmptyState, StatusPill } from "@/components/ui";
import { COLLEGES } from "@/data/colleges";
import { SPORT_EVENTS, sportShortLabel } from "@/data/sports";
import { getAppwrite } from "@/lib/appwrite/client";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { approvalErrorMessage, approveOrRejectRegistration } from "@/lib/appwrite/poc";
import type { CollegeRow, PaymentRow, RegistrationRow } from "@/lib/appwrite/types";
import { approvalResultNotice } from "@/lib/approval-email";
import { rejectionEmailNotice } from "@/lib/participant-email";
import { Query } from "appwrite";
import { Download, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

interface RegistrationWithDetails extends RegistrationRow {
  collegeName?: string;
  collegeSlug?: string;
  collegeLogoFileId?: string | null;
  paymentStatus?: string;
}

interface SummaryStats {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  paid: number;
  byCollege: Record<string, number>;
  bySport: Record<string, number>;
}

export function AdminHome() {
  const [registrations, setRegistrations] = useState<RegistrationWithDetails[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [colleges, setColleges] = useState<CollegeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCollege, setFilterCollege] = useState<string>("");
  const [filterSport, setFilterSport] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterPayment, setFilterPayment] = useState<string>("");
  const [approving, setApproving] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const aw = getAppwrite();
      if (!aw) return;

      const [regsRes, paymentsRes, collegesRes] = await Promise.all([
        aw.tables.listRows({
          databaseId: DATABASE_ID,
          tableId: TABLES.registrations,
          queries: [Query.orderDesc("$createdAt"), Query.limit(500)],
        }),
        aw.tables.listRows({
          databaseId: DATABASE_ID,
          tableId: TABLES.payments,
          queries: [Query.limit(500)],
        }),
        aw.tables.listRows({
          databaseId: DATABASE_ID,
          tableId: TABLES.colleges,
          queries: [Query.limit(50)],
        }),
      ]);

      const regs = regsRes.rows as unknown as RegistrationRow[];
      const pays = paymentsRes.rows as unknown as PaymentRow[];
      const cols = collegesRes.rows as unknown as CollegeRow[];

      setColleges(cols);
      setPayments(pays);

      const enriched: RegistrationWithDetails[] = regs.map((r) => {
        const college = cols.find((c) => c.$id === r.collegeId);
        const payment = pays.find((p) => p.registrationId === r.$id);
        return {
          ...r,
          collegeName: college?.name,
          collegeSlug: college?.slug,
          collegeLogoFileId: college?.logoFileId,
          paymentStatus: payment?.status,
        };
      });

      setRegistrations(enriched);
    } catch (err) {
      console.error("Failed to load registrations:", err);
    } finally {
      setLoading(false);
    }
  }

  const stats = computeStats(registrations, payments);
  const filtered = filterRegistrations(
    registrations,
    filterCollege,
    filterSport,
    filterStatus,
    filterPayment,
  );

  async function handleApprove(registrationId: string, newStatus: "approved" | "rejected") {
    setApproving((prev) => ({ ...prev, [registrationId]: true }));
    setNotice("");
    try {
      const result = await approveOrRejectRegistration(registrationId, newStatus);
      setNotice(
        newStatus === "approved"
          ? approvalResultNotice(result.emailSent)
          : rejectionEmailNotice(result.emailSent),
      );
      await loadData();
    } catch (err) {
      console.error("Approval failed:", err);
      alert(approvalErrorMessage(err));
    } finally {
      setApproving((prev) => ({ ...prev, [registrationId]: false }));
    }
  }

  function downloadCsv() {
    const headers = [
      "Email",
      "Roll No",
      "Phone",
      "College",
      "Gender",
      "Sports",
      "Status",
      "Payment Status",
      "Approved By",
      "Created At",
    ];

    const rows = filtered.map((r) => [
      `"${r.email}"`,
      `"${r.rollNo}"`,
      `"${r.phone}"`,
      `"${r.collegeName ?? ""}"`,
      `"${r.gender}"`,
      `"${r.sports.map((s) => sportShortLabel(s)).join("; ")}"`,
      `"${r.status}"`,
      `"${r.paymentStatus ?? "pending"}"`,
      `"${r.approvedBy ?? ""}"`,
      `"${new Date(r.$createdAt).toLocaleString()}"`,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <RequireStaff next="/admin">
        <PageTitle title="Admin" />
        <SlashLoader label="Loading registrations" />
      </RequireStaff>
    );
  }

  return (
    <RequireStaff next="/admin">
      <PageTitle title="Admin" intro="Central administration for Aarohan 3.0" />

      {notice && (
        <div className="bg-bg-2 border-line rounded-2 mb-6 border p-4">
          <p className="text-body">{notice}</p>
        </div>
      )}

      {/* Summary tiles */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <SummaryTile label="Total" value={stats.total} />
        <SummaryTile label="Approved" value={stats.approved} tone="good" />
        <SummaryTile label="Pending" value={stats.pending} tone="pending" />
        <SummaryTile label="Rejected" value={stats.rejected} />
        <SummaryTile label="Paid" value={stats.paid} tone="good" />
      </div>

      {/* Breakdown by college */}
      <div className="bg-bg-2 border-line rounded-2 mb-6 border p-4">
        <h2 className="text-h3 mb-3">By College</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {COLLEGES.map((c) => {
            const count = stats.byCollege[c.slug] ?? 0;
            const college = colleges.find((col) => col.slug === c.slug);
            return (
              <div key={c.slug} className="flex items-center gap-2">
                <CollegeBadge slug={c.slug} logoFileId={college?.logoFileId} size={32} />
                <div>
                  <p className="text-caption text-fg-2">{c.shortName}</p>
                  <p className="text-body font-bold">{count}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdown by sport */}
      <div className="bg-bg-2 border-line rounded-2 mb-6 border p-4">
        <h2 className="text-h3 mb-3">By Sport</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SPORT_EVENTS.map((s) => {
            const count = stats.bySport[s.id] ?? 0;
            return (
              <div key={s.id}>
                <p className="text-caption text-fg-2">{sportShortLabel(s.id)}</p>
                <p className="text-body font-bold">{count}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters and actions */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          <Chip selected={filterCollege === ""} onClick={() => setFilterCollege("")}>
            All Colleges
          </Chip>
          {COLLEGES.map((c) => (
            <Chip key={c.slug} selected={filterCollege === c.slug} onClick={() => setFilterCollege(c.slug)}>
              {c.shortName}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip selected={filterStatus === ""} onClick={() => setFilterStatus("")}>
            All Status
          </Chip>
          <Chip selected={filterStatus === "pending"} onClick={() => setFilterStatus("pending")}>
            Pending
          </Chip>
          <Chip selected={filterStatus === "approved"} onClick={() => setFilterStatus("approved")}>
            Approved
          </Chip>
          <Chip selected={filterStatus === "rejected"} onClick={() => setFilterStatus("rejected")}>
            Rejected
          </Chip>
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip selected={filterPayment === ""} onClick={() => setFilterPayment("")}>
            All Payment
          </Chip>
          <Chip selected={filterPayment === "verified"} onClick={() => setFilterPayment("verified")}>
            Verified
          </Chip>
          <Chip selected={filterPayment === "pending"} onClick={() => setFilterPayment("pending")}>
            Pending
          </Chip>
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip selected={filterSport === ""} onClick={() => setFilterSport("")}>
            All Sports
          </Chip>
          {SPORT_EVENTS.slice(0, 5).map((s) => (
            <Chip key={s.id} selected={filterSport === s.id} onClick={() => setFilterSport(s.id)}>
              {s.sport}
            </Chip>
          ))}
        </div>

        <button
          type="button"
          onClick={downloadCsv}
          className="border-line hover:bg-fg/10 text-fg flex items-center gap-2 rounded-full border px-4 py-2 font-bold transition"
        >
          <Download size={16} />
          CSV
        </button>
      </div>

      {/* Registrations table */}
      {filtered.length === 0 ? (
        <EmptyState title="No registrations match the filters.">
          Adjust the filters above to see registrations.
        </EmptyState>
      ) : (
        <div className="bg-bg-2 border-line rounded-2 overflow-x-auto border">
          <table className="w-full">
            <thead>
              <tr className="border-line border-b">
                <th className="text-caption text-fg-2 p-3 text-left font-bold">College</th>
                <th className="text-caption text-fg-2 p-3 text-left font-bold">Name</th>
                <th className="text-caption text-fg-2 p-3 text-left font-bold">Sports</th>
                <th className="text-caption text-fg-2 p-3 text-left font-bold">Status</th>
                <th className="text-caption text-fg-2 p-3 text-left font-bold">Payment</th>
                <th className="text-caption text-fg-2 p-3 text-left font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.$id} className="border-line border-b last:border-0">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <CollegeBadge slug={r.collegeSlug ?? ""} logoFileId={r.collegeLogoFileId} size={28} />
                      <span className="text-body">{r.collegeName}</span>
                    </div>
                  </td>
                  <td className="text-body p-3">
                    <p className="font-bold">{r.name?.trim() || "Name not available"}</p>
                    <p className="text-caption text-fg-3">{r.email}</p>
                  </td>
                  <td className="text-caption text-fg-2 p-3">
                    {r.sports.map((s) => sportShortLabel(s)).join(", ")}
                  </td>
                  <td className="p-3">
                    <StatusPill tone={r.status === "approved" ? "good" : "pending"}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </StatusPill>
                  </td>
                  <td className="p-3">
                    <StatusPill tone={r.paymentStatus === "verified" ? "good" : "pending"}>
                      {(r.paymentStatus ?? "pending").charAt(0).toUpperCase() +
                        (r.paymentStatus ?? "pending").slice(1)}
                    </StatusPill>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      {r.status !== "approved" && (
                        <button
                          type="button"
                          onClick={() => void handleApprove(r.$id, "approved")}
                          disabled={approving[r.$id]}
                          className="bg-green text-caption rounded-1 px-3 py-1 font-bold text-white transition hover:opacity-90 disabled:opacity-50"
                        >
                          {approving[r.$id] ? "..." : "Approve"}
                        </button>
                      )}
                      {r.status !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => void handleApprove(r.$id, "rejected")}
                          disabled={approving[r.$id]}
                          className="border-line hover:bg-fg/10 text-caption rounded-1 border px-3 py-1 font-bold transition disabled:opacity-50"
                        >
                          {approving[r.$id] ? "..." : "Reject"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick links */}
      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-4">
        <QuickLink href="/admin/settings" label="Payment & visibility settings" />
        <QuickLink href="/admin/payments" label="Review UTR payments" />
        <QuickLink href="/admin/check-in" label="Gate check-in" />
        <QuickLink href="/admin/results" label="Results" />
      </div>
    </RequireStaff>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: number; tone?: "good" | "pending" }) {
  return (
    <div
      className={`border-line rounded-2 border p-4 ${tone === "good" ? "bg-green/10" : tone === "pending" ? "bg-gold/10" : "bg-bg-2"}`}
    >
      <p className="text-caption text-fg-2 mb-1 font-bold">{label}</p>
      <p className="font-display text-[32px] leading-none">{value}</p>
    </div>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="bg-bg-2 border-line hover:bg-fg/10 rounded-2 flex items-center justify-between border p-4 transition"
    >
      <span className="text-body font-bold">{label}</span>
      <ExternalLink size={20} className="text-fg-2" />
    </Link>
  );
}

function computeStats(registrations: RegistrationWithDetails[], payments: PaymentRow[]): SummaryStats {
  const stats: SummaryStats = {
    total: registrations.length,
    approved: 0,
    pending: 0,
    rejected: 0,
    paid: 0,
    byCollege: {},
    bySport: {},
  };

  for (const r of registrations) {
    if (r.status === "approved") stats.approved++;
    if (r.status === "pending") stats.pending++;
    if (r.status === "rejected") stats.rejected++;

    const payment = payments.find((p) => p.registrationId === r.$id);
    if (payment?.status === "verified") stats.paid++;

    const slug = r.collegeSlug ?? "unknown";
    stats.byCollege[slug] = (stats.byCollege[slug] ?? 0) + 1;

    for (const sport of r.sports) {
      stats.bySport[sport] = (stats.bySport[sport] ?? 0) + 1;
    }
  }

  return stats;
}

function filterRegistrations(
  registrations: RegistrationWithDetails[],
  college: string,
  sport: string,
  status: string,
  payment: string,
): RegistrationWithDetails[] {
  return registrations.filter((r) => {
    if (college && r.collegeSlug !== college) return false;
    if (sport && !r.sports.includes(sport)) return false;
    if (status && r.status !== status) return false;
    if (payment) {
      if (payment === "pending" && r.paymentStatus !== "pending" && r.paymentStatus != null) return false;
      if (payment !== "pending" && r.paymentStatus !== payment) return false;
    }
    return true;
  });
}
