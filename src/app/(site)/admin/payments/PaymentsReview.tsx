"use client";

import React, { useEffect, useState } from "react";
import { Query } from "appwrite";
import { collegeBySlug } from "@/data/colleges";
import { getAppwrite } from "@/lib/appwrite/client";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { paymentActionErrorMessage, reviewPayment } from "@/lib/appwrite/payments";
import type { PaymentRow, RegistrationRow } from "@/lib/appwrite/types";
import { formatInr } from "@/lib/format";
import { paymentEmailNotice } from "@/lib/participant-email";
import { SlashLoader } from "@/components/SlashLoader";
import { EmptyState, StatusPill } from "@/components/ui";

type FilterTab = "pending" | "duplicate" | "verified" | "rejected" | "all";

interface PaymentWithReg extends PaymentRow {
  registration?: RegistrationRow;
}

export function PaymentsReview() {
  const [payments, setPayments] = useState<PaymentWithReg[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const loadPayments = async () => {
    setLoading(true);
    setError("");

    try {
      const aw = getAppwrite();
      if (!aw) {
        setError("Appwrite not configured");
        return;
      }

      // Fetch all payments with UTR (manual UPI only)
      const paymentsRes = await aw.tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.payments,
        queries: [Query.isNotNull("utr"), Query.orderDesc("$createdAt"), Query.limit(500)],
      });

      const paymentsData = paymentsRes.rows as unknown as PaymentRow[];

      // Fetch registrations for these payments
      const regIds = paymentsData.map((p) => p.registrationId);
      const regsMap = new Map<string, RegistrationRow>();

      if (regIds.length > 0) {
        // Batch fetch registrations - Appwrite may require admin access for this
        for (const regId of regIds) {
          try {
            const reg = (await aw.tables.getRow({
              databaseId: DATABASE_ID,
              tableId: TABLES.registrations,
              rowId: regId,
            })) as unknown as RegistrationRow;
            regsMap.set(regId, reg);
          } catch {
            // Skip if can't read
          }
        }
      }

      const paymentsWithReg = paymentsData.map((p) => ({
        ...p,
        registration: regsMap.get(p.registrationId),
      }));

      setPayments(paymentsWithReg);
    } catch (e) {
      setError("Failed to load payments");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial load
    (async () => {
      await loadPayments();
    })();
  }, []);

  async function handleAction(paymentId: string, action: "verify" | "reject", reason?: string) {
    setActionLoading(paymentId);

    try {
      const result = await reviewPayment(paymentId, action, reason);
      setNotice(paymentEmailNotice(action, result.emailSent));
      await loadPayments();
    } catch (e) {
      alert(paymentActionErrorMessage(e));
    } finally {
      setActionLoading(null);
    }
  }

  function handleVerify(paymentId: string) {
    if (!confirm("Verify this payment?")) return;
    handleAction(paymentId, "verify");
  }

  function handleReject(paymentId: string) {
    const reason = prompt("Rejection reason (required):");
    if (!reason || !reason.trim()) return;
    handleAction(paymentId, "reject", reason.trim());
  }

  const filteredPayments = payments.filter((p) => {
    // Filter by tab
    if (activeTab === "pending" && p.status !== "pending_review") return false;
    if (activeTab === "duplicate" && p.status !== "duplicate_flagged") return false;
    if (activeTab === "verified" && p.status !== "verified") return false;
    if (activeTab === "rejected" && p.status !== "rejected") return false;

    // Search by UTR or name
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchesUtr = p.utr?.toLowerCase().includes(q);
      const matchesName = p.registration?.name?.toLowerCase().includes(q);
      const matchesEmail = p.registration?.email?.toLowerCase().includes(q);
      if (!matchesUtr && !matchesName && !matchesEmail) return false;
    }

    return true;
  });

  const pendingCount = payments.filter(
    (p) => p.status === "pending_review" || p.status === "duplicate_flagged",
  ).length;

  // Group duplicates
  const utrGroups = new Map<string, PaymentWithReg[]>();
  filteredPayments.forEach((p) => {
    if (p.utr) {
      const existing = utrGroups.get(p.utr) || [];
      existing.push(p);
      utrGroups.set(p.utr, existing);
    }
  });

  const displayPayments =
    activeTab === "duplicate"
      ? Array.from(utrGroups.entries())
          .filter(([, group]) => group.length > 1)
          .flatMap(([, group]) => group)
      : filteredPayments;

  if (loading) return <SlashLoader />;

  if (error) {
    return <EmptyState title="Couldn't load payments">{error}</EmptyState>;
  }

  return (
    <div>
      {notice ? (
        <div className="bg-bg-2 border-line rounded-2 mb-4 border p-3.5">
          <p className="text-body">{notice}</p>
        </div>
      ) : null}

      {pendingCount > 0 && (
        <div className="bg-gold text-ink rounded-2 mb-4 p-3.5">
          <p className="font-bold">
            {pendingCount} payment{pendingCount === 1 ? "" : "s"} pending review
          </p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <TabButton active={activeTab === "pending"} onClick={() => setActiveTab("pending")}>
          Pending review
        </TabButton>
        <TabButton active={activeTab === "duplicate"} onClick={() => setActiveTab("duplicate")}>
          Duplicate flagged
        </TabButton>
        <TabButton active={activeTab === "verified"} onClick={() => setActiveTab("verified")}>
          Verified
        </TabButton>
        <TabButton active={activeTab === "rejected"} onClick={() => setActiveTab("rejected")}>
          Rejected
        </TabButton>
        <TabButton active={activeTab === "all"} onClick={() => setActiveTab("all")}>
          All
        </TabButton>
      </div>

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search by UTR, name or email..."
        className="bg-bg border-line text-fg rounded-1 mb-4 w-full border px-3 py-2 text-[15px]"
      />

      {displayPayments.length === 0 ? (
        <EmptyState title="No payments found">Try a different filter or search term.</EmptyState>
      ) : (
        <div className="space-y-3">
          {displayPayments.map((p) => {
            const college = collegeBySlug(p.registration?.collegeId ?? "");
            const isDuplicate = activeTab === "duplicate" && (utrGroups.get(p.utr ?? "")?.length ?? 0) > 1;

            return (
              <div
                key={p.$id}
                className={`bg-bg-2 border-line rounded-2 border p-4 ${isDuplicate ? "border-gold" : ""}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body font-bold">
                      {p.registration?.name?.trim() || "Name not available"}
                    </p>
                    <p className="text-fg-2 text-caption">
                      {college?.name ?? p.registration?.collegeId} · {formatInr(p.amount)}
                    </p>
                    {p.registration?.email ? (
                      <p className="text-fg-3 text-caption">{p.registration.email}</p>
                    ) : null}
                    <p className="text-fg text-caption mt-1">
                      UTR: <strong>{p.utr}</strong>
                    </p>
                    {p.submittedAt && (
                      <p className="text-fg-3 text-caption">
                        Submitted: {new Date(p.submittedAt).toLocaleString()}
                      </p>
                    )}
                    {p.status === "rejected" && p.rejectionReason && (
                      <p className="text-caption mt-1 text-red-500">Rejected: {p.rejectionReason}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">{paymentPill(p.status)}</div>
                </div>

                {isDuplicate && (
                  <div className="bg-gold/10 border-gold rounded-1 mt-3 border p-2">
                    <p className="text-caption text-ink font-bold">
                      ⚠️ Duplicate: {(utrGroups.get(p.utr ?? "")?.length ?? 0) - 1} other payment(s) use this
                      UTR
                    </p>
                  </div>
                )}

                {(p.status === "pending_review" || p.status === "duplicate_flagged") && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => handleVerify(p.$id)}
                      disabled={actionLoading === p.$id}
                      className="bg-gold text-ink rounded-1 px-4 py-2 text-sm font-bold disabled:opacity-50"
                    >
                      {actionLoading === p.$id ? "..." : "Verify"}
                    </button>
                    <button
                      onClick={() => handleReject(p.$id)}
                      disabled={actionLoading === p.$id}
                      className="bg-bg border-line text-fg rounded-1 border px-4 py-2 text-sm font-bold disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-1 px-4 py-2 text-sm font-bold ${
        active ? "bg-gold text-ink" : "bg-bg-2 text-fg border-line border"
      }`}
    >
      {children}
    </button>
  );
}

function paymentPill(status: PaymentRow["status"]) {
  if (status === "pending") return <StatusPill tone="pending">Not paid</StatusPill>;
  if (status === "verified") return <StatusPill tone="good">Verified</StatusPill>;
  if (status === "pending_review") return <StatusPill tone="pending">Under review</StatusPill>;
  if (status === "rejected") return <StatusPill tone="pending">Rejected</StatusPill>;
  if (status === "duplicate_flagged") return <StatusPill tone="pending">Duplicate</StatusPill>;
  if (status === "refunded") return <StatusPill tone="pending">Refunded</StatusPill>;
  return <StatusPill tone="pending">Unknown</StatusPill>;
}
