"use client";

import Image from "next/image";
import { useCallback, useState, type ChangeEvent } from "react";
import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { Chip, CollegeBadge, EmptyState, StatusPill } from "@/components/ui";
import { SlashLoader } from "@/components/SlashLoader";
import { COLLEGES, collegeBySlug } from "@/data/colleges";
import { sportShortLabel } from "@/data/sports";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useResource } from "@/lib/useResource";
import { fetchColleges } from "@/lib/appwrite/data";
import {
  fetchRegistrationsForCollege,
  approveOrRejectRegistration,
  approvalErrorMessage,
} from "@/lib/appwrite/poc";
import { approvalResultNotice } from "@/lib/approval-email";
import { rejectionEmailNotice } from "@/lib/participant-email";
import { logoUploadMessage, uploadCollegeLogo } from "@/lib/appwrite/set-college-logo";
import type { RegistrationStatus, PaymentStatus } from "@/lib/appwrite/types";

type FilterTab = "pending" | "approved" | "rejected";

function statusPill(status: RegistrationStatus) {
  if (status === "approved") return <StatusPill tone="good">Approved</StatusPill>;
  if (status === "rejected") return <StatusPill tone="pending">Rejected</StatusPill>;
  return <StatusPill tone="pending">Pending</StatusPill>;
}

function paymentStatusPill(status: PaymentStatus | undefined) {
  if (!status || status === "pending") return <StatusPill tone="pending">Not paid</StatusPill>;
  if (status === "verified") return <StatusPill tone="good">Paid</StatusPill>;
  if (status === "pending_review" || status === "duplicate_flagged") {
    return <StatusPill tone="pending">Under review</StatusPill>;
  }
  if (status === "rejected") return <StatusPill tone="pending">Rejected</StatusPill>;
  if (status === "failed") return <StatusPill tone="pending">Failed</StatusPill>;
  if (status === "refunded") return <StatusPill tone="pending">Refunded</StatusPill>;
  return <StatusPill tone="pending">Pending</StatusPill>;
}

export function PocHome() {
  const { roles } = useAuth();
  const isAdmin = roles.isAdmin;
  const pocSlugs = roles.pocSlugs;

  const [selectedCollegeSlug, setSelectedCollegeSlug] = useState<string | null>(
    isAdmin ? null : (pocSlugs[0] ?? null),
  );

  const selectedCollege = selectedCollegeSlug ? collegeBySlug(selectedCollegeSlug) : null;
  const collegeRows = useResource(fetchColleges);

  const registrations = useResource(
    useCallback(() => {
      if (!isAdmin && !selectedCollegeSlug) return Promise.resolve([]);
      return fetchRegistrationsForCollege(selectedCollegeSlug);
    }, [isAdmin, selectedCollegeSlug]),
  );

  const [filterTab, setFilterTab] = useState<FilterTab>("pending");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleApprove = async (registrationId: string) => {
    setBusy(registrationId);
    setError("");
    setNotice("");
    try {
      const result = await approveOrRejectRegistration(registrationId, "approved");
      setNotice(approvalResultNotice(result.emailSent));
      registrations.reload();
    } catch (e) {
      setError(approvalErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleReject = async (registrationId: string) => {
    if (!confirm("Are you sure you want to reject this registration?")) return;
    setBusy(registrationId);
    setError("");
    setNotice("");
    try {
      const result = await approveOrRejectRegistration(registrationId, "rejected");
      setNotice(rejectionEmailNotice(result.emailSent));
      registrations.reload();
    } catch (e) {
      setError(approvalErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const filtered = (registrations.data ?? []).filter((r) => {
    if (r.status !== filterTab) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.participantName?.toLowerCase().includes(q) ||
      r.rollNo.toLowerCase().includes(q) ||
      r.userId.toLowerCase().includes(q)
    );
  });

  const counts = {
    pending: (registrations.data ?? []).filter((r) => r.status === "pending").length,
    approved: (registrations.data ?? []).filter((r) => r.status === "approved").length,
    rejected: (registrations.data ?? []).filter((r) => r.status === "rejected").length,
  };

  const collegeName = selectedCollege?.name ?? "All colleges";

  return (
    <RequireStaff next="/poc">
      <PageTitle
        title="POC approvals"
        intro={
          isAdmin
            ? "Review and approve registrations"
            : pocSlugs.map((s) => collegeBySlug(s)?.name ?? s).join(", ")
        }
      />

      {!isAdmin && pocSlugs.length === 1 && (
        <div className="mb-6">
          <CollegeLogoCard collegeSlug={pocSlugs[0]} />
        </div>
      )}

      {isAdmin && (
        <div className="mb-6">
          <p className="text-caption text-fg-2 mb-2 font-bold tracking-[0.14em] uppercase">College</p>
          <div className="flex flex-wrap gap-2">
            <Chip selected={selectedCollegeSlug === null} onClick={() => setSelectedCollegeSlug(null)}>
              All colleges
            </Chip>
            {COLLEGES.map((college) => (
              <Chip
                key={college.slug}
                selected={selectedCollegeSlug === college.slug}
                onClick={() => setSelectedCollegeSlug(college.slug)}
              >
                {college.shortName}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {isAdmin && selectedCollegeSlug && (
        <div className="mb-6">
          <CollegeLogoCard collegeSlug={selectedCollegeSlug} />
        </div>
      )}

      <div className="mb-6">
        <p className="text-caption text-fg-2 mb-2 font-bold tracking-[0.14em] uppercase">Filter</p>
        <div className="flex flex-wrap gap-2">
          <Chip selected={filterTab === "pending"} onClick={() => setFilterTab("pending")}>
            Pending ({counts.pending})
          </Chip>
          <Chip selected={filterTab === "approved"} onClick={() => setFilterTab("approved")}>
            Approved ({counts.approved})
          </Chip>
          <Chip selected={filterTab === "rejected"} onClick={() => setFilterTab("rejected")}>
            Rejected ({counts.rejected})
          </Chip>
        </div>
      </div>

      <div className="mb-6">
        <label
          htmlFor="search"
          className="text-caption text-fg-2 mb-2 block font-bold tracking-[0.14em] uppercase"
        >
          Search
        </label>
        <input
          id="search"
          type="text"
          placeholder="Search by name or roll no..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border-line bg-bg text-fg rounded-2 focus:border-fg-3 w-full border px-4 py-2.5 text-[15px] outline-none"
        />
      </div>

      {notice && (
        <div className="bg-bg-2 border-line rounded-2 mb-6 border p-4">
          <p className="text-body">{notice}</p>
        </div>
      )}

      {error && (
        <div className="bg-line text-fg rounded-2 mb-6 border border-red-500 p-4">
          <p className="text-body font-bold">Error</p>
          <p className="text-fg-2 text-body mt-1">{error}</p>
        </div>
      )}

      {registrations.loading ? (
        <SlashLoader />
      ) : registrations.error ? (
        <EmptyState title="Could not load registrations.">
          Check your connection and try again in a moment.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState title={search ? "No matches found." : `No ${filterTab} registrations.`}>
          {search ? "Try a different search term." : `${collegeName} has no ${filterTab} registrations yet.`}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {filtered.map((reg) => {
            const collegeRow = (collegeRows.data ?? []).find((c) => c.$id === reg.collegeId);
            const college = collegeRow ? collegeBySlug(collegeRow.slug) : null;
            const isBusy = busy === reg.$id;
            return (
              <div key={reg.$id} className="glass rounded-2 overflow-hidden">
                <div className="p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {isAdmin && college && (
                        <CollegeBadge slug={college.slug} logoFileId={collegeRow?.logoFileId} />
                      )}
                      <div>
                        <p className="text-body font-bold">{reg.participantName || "Name not available"}</p>
                        <p className="text-caption text-fg-2">Roll No: {reg.rollNo}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {statusPill(reg.status)}
                      {paymentStatusPill(reg.payment?.status)}
                    </div>
                  </div>

                  <div className="text-caption text-fg-2 mb-3">
                    <p className="mb-1">
                      <span className="font-bold">Sports:</span>{" "}
                      {reg.sports.map((s) => sportShortLabel(s)).join(", ") || "None"}
                    </p>
                    {reg.approvedBy && (
                      <p>
                        <span className="font-bold">Approved by:</span> {reg.approvedBy.slice(0, 8)}...
                      </p>
                    )}
                  </div>

                  {reg.status === "pending" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(reg.$id)}
                        disabled={isBusy}
                        className="btn-primary rounded-1 px-4 py-2 text-[14px] font-bold disabled:opacity-50"
                      >
                        {isBusy ? "Approving..." : "Approve"}
                      </button>
                      <button
                        onClick={() => handleReject(reg.$id)}
                        disabled={isBusy}
                        className="border-fg-3 text-fg rounded-1 hover:bg-fg/10 border bg-transparent px-4 py-2 text-[14px] font-bold disabled:opacity-50"
                      >
                        {isBusy ? "Rejecting..." : "Reject"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </RequireStaff>
  );
}

function CollegeLogoCard({ collegeSlug }: { collegeSlug: string }) {
  const college = collegeBySlug(collegeSlug);
  const collegesData = useResource(fetchColleges);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const logoFileId = collegesData.data?.find((c) => c.slug === collegeSlug)?.logoFileId ?? null;

  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        setError("Only PNG, JPG, and WebP images are allowed.");
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        setError("The file is too large. Maximum size is 2 MB.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      setUploading(true);
      setError("");

      try {
        await uploadCollegeLogo(collegeSlug, file);
        collegesData.reload();
        setPreview(null);
      } catch (err) {
        setError(logoUploadMessage(err));
        setPreview(null);
      } finally {
        setUploading(false);
      }
    },
    [collegeSlug, collegesData],
  );

  return (
    <div className="bg-bg-2 border-line rounded-2 border p-4">
      <h2 className="text-title mb-3 font-bold">College logo</h2>
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          {preview ? (
            <Image
              src={preview}
              alt="Logo preview"
              width={80}
              height={80}
              className="rounded-full object-cover"
              style={{ width: 80, height: 80 }}
            />
          ) : (
            <CollegeBadge slug={collegeSlug} logoFileId={logoFileId} size={80} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-body text-fg-2 mb-2">
            {logoFileId
              ? `Current logo for ${college?.name ?? collegeSlug}.`
              : `No logo uploaded yet for ${college?.name ?? collegeSlug}.`}
          </p>
          <label className="btn btn-primary inline-block cursor-pointer">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
            {uploading ? "Uploading..." : "Upload logo"}
          </label>
          <p className="text-caption text-fg-3 mt-2">PNG, JPG, or WebP • 2 MB max</p>
          {error ? <p className="text-caption mt-2 text-red-600">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
