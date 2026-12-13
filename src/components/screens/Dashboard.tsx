"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { collegeBySlug } from "@/data/colleges";
import { sportShortLabel } from "@/data/sports";
import {
  fetchEvents,
  fetchMyPayment,
  fetchMyRegistration,
  fetchPaymentSettings,
  fetchVenues,
} from "@/lib/appwrite/data";
import type { EventRow, PaymentRow, PaymentSettings, RegistrationRow, VenueRow } from "@/lib/appwrite/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatInr, timeIST } from "@/lib/format";
import { canUpdateRegistration } from "@/lib/registration";
import { useHydrated } from "@/lib/useHydrated";
import { useResource } from "@/lib/useResource";
import { useNavState } from "@/lib/VisibilityProvider";
import { useStarred } from "@/lib/useStarred";
import { SlashLoader } from "@/components/SlashLoader";
import { SlashMark } from "@/components/Wordmark";
import { DiamondStar, EmptyState, Kicker, StatusPill } from "@/components/ui";
import { isPaymentVerifiedForCheckIn } from "@/lib/check-in-gate";
import { generateQrToken } from "@/lib/appwrite/check-in";
import {
  initiateSbiEpay,
  paymentActionErrorMessage,
  submitSbiEpayForm,
  submitUtr,
} from "@/lib/appwrite/payments";
import { QrCode } from "./QrCode";
import { UpiPayPreview } from "./UpiPayPreview";

function registrationPill(status: RegistrationRow["status"]) {
  if (status === "approved") return <StatusPill tone="good">Approved</StatusPill>;
  if (status === "rejected") return <StatusPill tone="pending">Not approved</StatusPill>;
  return <StatusPill tone="pending">Waiting for POC</StatusPill>;
}

function paymentPill(p: PaymentRow | null) {
  if (!p || p.status === "pending") return <StatusPill tone="pending">Not paid</StatusPill>;
  if (p.status === "verified") return <StatusPill tone="good">Verified</StatusPill>;
  if (p.status === "pending_review") return <StatusPill tone="pending">Under review</StatusPill>;
  if (p.status === "rejected") return <StatusPill tone="pending">Rejected</StatusPill>;
  if (p.status === "duplicate_flagged") return <StatusPill tone="pending">Duplicate</StatusPill>;
  if (p.status === "refunded") return <StatusPill tone="pending">Refunded</StatusPill>;
  return <StatusPill tone="pending">Needs attention</StatusPill>;
}

interface PaymentSectionProps {
  regId: string;
  payment: PaymentRow | null;
  settings: PaymentSettings;
  onPaymentUpdate: () => void;
}

function UtrForm({
  utr,
  setUtr,
  submitting,
  error,
  onSubmit,
  submitLabel,
}: {
  utr: string;
  setUtr: (v: string) => void;
  submitting: boolean;
  error: string;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
}) {
  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-2">
      <label htmlFor="utr" className="text-body block font-bold">
        After payment, enter your 12-digit UTR:
      </label>
      <input
        id="utr"
        type="text"
        value={utr}
        onChange={(e) => setUtr(e.target.value)}
        placeholder="Enter 12-digit UTR"
        pattern="[0-9]{12}"
        maxLength={12}
        required
        className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2 text-[15px]"
      />
      {error ? <p className="text-caption text-red-500">{error}</p> : null}
      <button
        type="submit"
        disabled={submitting || !utr.trim()}
        className="bg-gold text-ink rounded-1 w-full px-4 py-2 font-bold disabled:opacity-50"
      >
        {submitting ? "Submitting..." : submitLabel}
      </button>
    </form>
  );
}

function SbiPayCard({
  regId,
  amount,
  instructions,
  retryLabel,
}: {
  regId: string;
  amount: number;
  instructions: string;
  retryLabel?: boolean;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  async function startPay() {
    setBusy(true);
    setError("");
    try {
      const { form } = await initiateSbiEpay(regId);
      submitSbiEpayForm(form);
    } catch (err) {
      setError(paymentActionErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <section aria-label="Pay with SBI ePay" className="bg-bg-2 border-line rounded-2 border p-3.5">
      <p className="text-body font-bold">Registration fee</p>
      <p className="text-fg mt-1 text-2xl font-bold tabular-nums">{formatInr(amount)}</p>
      <p className="text-fg-2 text-body mt-2">
        {instructions ||
          "You will be redirected to SBI ePay to pay securely. Card, net banking and UPI are handled by the bank — we never see your payment details."}
      </p>
      {error ? (
        <p role="alert" className="text-caption mt-2 text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => void startPay()}
        disabled={busy}
        className="bg-gold text-ink rounded-1 mt-3 w-full px-4 py-2.5 font-bold disabled:opacity-50"
      >
        {busy ? "Redirecting…" : retryLabel ? "Pay again with SBI ePay" : "Pay with SBI ePay"}
      </button>
    </section>
  );
}

function PaymentSection({ regId, payment, settings, onPaymentUpdate }: PaymentSectionProps) {
  const [utr, setUtr] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const amount = settings.amount;
  const instructions = settings.instructions ?? "";
  const sbiLive = settings.activeMode === "sbi_epay" && settings.sbiEpayEnabled !== false;
  // Deprecated manual UPI path — only if an admin re-activates it later.
  const manualUpiLive = settings.activeMode === "manual_upi";
  const upiId = settings.upiId ?? "";
  const payeeName = settings.payeeName ?? "";
  const note = settings.upiNote ?? "";
  const canSubmitUtr = payment?.status === "pending" || payment?.status === "rejected" || !payment;

  async function handleUtrSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmitUtr || !utr.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      await submitUtr(regId, utr.trim());
      setUtr("");
      onPaymentUpdate();
    } catch (err) {
      setError(paymentActionErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (payment?.status === "verified") {
    return (
      <section aria-label="Payment verified" className="bg-bg-2 border-line rounded-2 mt-3 border p-3.5">
        <p className="text-body font-bold">Payment verified</p>
        <p className="text-fg-2 text-body mt-1">
          You&apos;re set for the gate. Show the athlete pass QR above when you arrive.
        </p>
      </section>
    );
  }

  if (payment?.status === "pending_review" || payment?.status === "duplicate_flagged") {
    return (
      <section aria-label="Payment status" className="bg-bg-2 border-line rounded-2 mt-3 border p-3.5">
        <p className="text-body font-bold">Payment under review</p>
        <p className="text-fg-2 text-body mt-1">
          UTR: <strong className="text-fg">{payment.utr}</strong>
        </p>
        <p className="text-fg-3 text-caption mt-1">
          An admin will verify this shortly. Your gate pass works once payment is verified.
        </p>
      </section>
    );
  }

  const sbiCard = sbiLive ? (
    <SbiPayCard
      regId={regId}
      amount={amount}
      instructions={instructions}
      retryLabel={payment?.status === "rejected" || payment?.status === "failed"}
    />
  ) : null;

  const upiCard =
    manualUpiLive && upiId ? (
      <UpiPayPreview
        upiId={upiId}
        payeeName={payeeName || "Aarohan"}
        amount={amount}
        note={note}
        instructions={instructions}
      >
        <UtrForm
          utr={utr}
          setUtr={setUtr}
          submitting={submitting}
          error={error}
          onSubmit={handleUtrSubmit}
          submitLabel={payment?.status === "rejected" ? "Resubmit UTR" : "Submit UTR"}
        />
      </UpiPayPreview>
    ) : null;

  const payCard =
    sbiCard ??
    upiCard ??
    (
      <section className="bg-bg-2 border-line rounded-2 border p-3.5">
        <p className="text-body font-bold">Payment details coming soon</p>
        <p className="text-fg-2 text-body mt-1">
          The organising committee is still finishing payment setup.
        </p>
      </section>
    );

  if (payment?.status === "rejected" || payment?.status === "failed") {
    return (
      <div className="mt-3 space-y-3">
        <section
          aria-label={payment.status === "failed" ? "Payment failed" : "Payment rejected"}
          className="bg-bg-2 border-line rounded-2 border p-3.5"
        >
          <p className="text-body font-bold">
            {payment.status === "failed" ? "Payment failed" : "Payment rejected"}
          </p>
          {payment.rejectionReason ? (
            <p className="text-fg-2 text-body mt-1">Reason: {payment.rejectionReason}</p>
          ) : null}
          <p className="text-fg-3 text-caption mt-1">
            {sbiLive ? "You can try paying again with SBI ePay." : "Pay again, then submit a new UTR."}
          </p>
        </section>
        {payCard}
      </div>
    );
  }

  return <div className="mt-3">{payCard}</div>;
}

/** Participant dashboard: pass, per-event status, payment and starred matches. Reads only the signed-in user's rows. */
export function Dashboard() {
  const { user } = useAuth();
  const hydrated = useHydrated();
  const paymentReturn = hydrated
    ? new URLSearchParams(window.location.search).get("payment")
    : null;
  const userId = user?.id ?? "";
  const reg = useResource(useCallback(() => fetchMyRegistration(userId), [userId]));
  const regId = reg.data?.$id ?? "";
  const payment = useResource(
    useCallback(() => (regId ? fetchMyPayment(regId) : Promise.resolve(null)), [regId]),
  );
  const settings = useResource(fetchPaymentSettings);
  const paymentReload = payment.reload;

  useEffect(() => {
    if (paymentReturn === "success" || paymentReturn === "failed") {
      paymentReload();
    }
  }, [paymentReturn, paymentReload]);
  // Starred matches and venue names appear only when the viewer can see those pages.
  const nav = useNavState();
  const canSchedule = nav.canSee("/schedule");
  const canVenues = nav.canSee("/venues");
  const events = useResource(
    useCallback(() => (canSchedule ? fetchEvents() : Promise.resolve([] as EventRow[])), [canSchedule]),
  );
  const venues = useResource(
    useCallback(() => (canVenues ? fetchVenues() : Promise.resolve([] as VenueRow[])), [canVenues]),
  );
  const starred = useStarred();

  // Fetch QR token for approved registrations
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);

  useEffect(() => {
    if (reg.data?.status !== "approved") return;
    if (qrToken || qrError) return;

    let cancelled = false;

    generateQrToken()
      .then((token) => {
        if (!cancelled) setQrToken(token);
      })
      .catch((err) => {
        console.error("Failed to generate QR token:", err);
        if (!cancelled) setQrError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [reg.data?.status, qrToken, qrError]);

  if (reg.loading) return <SlashLoader />;
  if (reg.error) {
    return (
      <EmptyState title="Your registration can't load right now.">
        Check your connection and try again in a moment.
      </EmptyState>
    );
  }
  if (!reg.data) {
    return (
      <EmptyState title="You haven't registered yet.">
        Pick your sports and your pass appears here.{" "}
        <Link href="/register" className="text-fg font-bold underline">
          Register now
        </Link>
      </EmptyState>
    );
  }

  const r = reg.data;
  const college = collegeBySlug(r.collegeId);
  const passCode = `AR3-${r.$id.slice(-6).toUpperCase()}`;
  const paid = isPaymentVerifiedForCheckIn(payment.data?.status);
  const gateReady = r.status === "approved" && paid;
  const starredEvents = (events.data ?? [])
    .filter((e) => starred.has(e.$id))
    .sort((a, b) => a.start.localeCompare(b.start));
  const venueName = (id?: string | null) =>
    (venues.data ?? []).find((v) => v.slug === id || v.$id === id)?.name;

  return (
    <div>
      {paymentReturn === "success" ? (
        <p role="status" className="text-body bg-bg-2 border-line rounded-2 mb-3 border p-3 font-bold">
          Payment received. Refresh if the status below has not updated yet.
        </p>
      ) : null}
      {paymentReturn === "failed" ? (
        <p role="status" className="text-body bg-bg-2 border-line rounded-2 mb-3 border p-3 font-bold">
          Payment did not go through. You can try again below.
        </p>
      ) : null}
      {paymentReturn === "error" ? (
        <p role="alert" className="text-body mb-3 rounded-2 border border-red-500/40 p-3 font-bold text-red-700 dark:text-red-400">
          We could not confirm the payment. If money was deducted, contact the committee with your bank
          reference.
        </p>
      ) : null}
      <section
        id="pass"
        aria-label="Athlete pass"
        className="bg-paper text-ink rounded-2 border-line overflow-hidden border"
      >
        <div className="flex items-start justify-between px-4 pt-4 pb-2.5">
          <div>
            <p className="date-lockup text-caption text-ink-2">Athlete pass</p>
            <p className="font-display text-title mt-1.5 uppercase">{user?.name || "Your name"}</p>
            <p className="text-ink-2 text-caption">
              {college?.name ?? r.collegeId} · {passCode}
            </p>
            {r.checkedIn && (
              <p className="text-ink-2 text-caption mt-1">
                ✓ Checked in {r.checkedInAt ? `on ${new Date(r.checkedInAt).toLocaleDateString()}` : ""}
              </p>
            )}
          </div>
          <SlashMark />
        </div>
        <div className="grid place-items-center pt-1.5 pb-3.5">
          {r.status === "approved" ? (
            <>
              {qrToken ? (
                <>
                  <QrCode value={qrToken} size={150} label="Athlete pass QR" />
                  <p className="text-ink-2 text-caption mt-1.5">
                    {gateReady
                      ? "Show at the gate"
                      : "Pay below — gate entry needs a verified payment"}
                  </p>
                </>
              ) : qrError ? (
                <div className="border-ink-2 text-ink-2 text-caption rounded-1 grid h-[150px] w-[150px] place-items-center border border-dashed p-3 text-center">
                  Failed to load QR code
                </div>
              ) : (
                <div className="grid h-[150px] w-[150px] place-items-center">
                  <SlashLoader label="" size={110} />
                </div>
              )}
            </>
          ) : (
            <div className="border-ink-2 text-ink-2 text-caption rounded-1 grid h-[150px] w-[150px] place-items-center border border-dashed p-3 text-center">
              Your QR appears once a POC approves your registration
            </div>
          )}
        </div>
      </section>

      <Kicker className="text-fg-2 mt-[18px] mb-2.5">Your events</Kicker>
      <ul className="space-y-2">
        {r.sports.map((s) => (
          <Row key={s} label={sportShortLabel(s)}>
            {registrationPill(r.status)}
          </Row>
        ))}
        <Row label="Payment">{paymentPill(payment.data ?? null)}</Row>
      </ul>

      {canUpdateRegistration(r.status) ? (
        <p className="text-fg-2 text-body mt-3">
          {r.status === "rejected"
            ? "Update your details to send them back for review."
            : "You can still correct your details before a POC reviews them."}{" "}
          <Link href="/register?edit=1" className="text-fg font-bold underline">
            Edit registration
          </Link>
        </p>
      ) : null}

      {r.status === "approved" && settings.data ? (
        <PaymentSection
          regId={regId}
          payment={payment.data ?? null}
          settings={settings.data}
          onPaymentUpdate={() => payment.reload()}
        />
      ) : null}

      {canSchedule ? (
        <>
          <Kicker className="text-fg-2 mt-[18px] mb-2.5">Starred matches</Kicker>
          {starredEvents.length === 0 ? (
            <EmptyState title="No starred matches yet.">
              Tap the star on a match in the{" "}
              <Link href="/schedule" prefetch={false} className="underline">
                schedule
              </Link>{" "}
              to keep it here.
            </EmptyState>
          ) : (
            <ul className="space-y-2">
              {starredEvents.map((e) => (
                <li
                  key={e.$id}
                  className="bg-bg-2 border-line rounded-2 flex items-center gap-3.5 border p-3.5"
                >
                  <p className="font-display text-[22px] leading-none">{timeIST(e.start)}</p>
                  <div className="min-w-0 flex-1">
                    <p className="text-body font-bold">
                      {sportShortLabel(e.sport)}
                      {e.round ? ` · ${e.round}` : ""}
                    </p>
                    <p className="text-fg-3 text-caption">
                      {e.day} Dec{venueName(e.venueId) ? ` · ${venueName(e.venueId)}` : ""}
                    </p>
                  </div>
                  <DiamondStar
                    on
                    label={`Unstar ${sportShortLabel(e.sport)}`}
                    onToggle={() => starred.toggle(e.$id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li className="bg-bg-2 border-line rounded-2 flex items-center justify-between border px-3.5 py-3">
      <span className="text-body font-bold">{label}</span>
      {children}
    </li>
  );
}
