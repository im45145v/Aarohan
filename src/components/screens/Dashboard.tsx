"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { collegeBySlug } from "@/data/colleges";
import { sportShortLabel } from "@/data/sports";
import {
  fetchEvents,
  fetchMyPayment,
  fetchMyRegistration,
  fetchPaymentSettings,
  fetchVenues,
} from "@/lib/appwrite/data";
import type { EventRow, PaymentRow, RegistrationRow, VenueRow } from "@/lib/appwrite/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatInr, timeIST } from "@/lib/format";
import { useResource } from "@/lib/useResource";
import { useNavState } from "@/lib/VisibilityProvider";
import { useStarred } from "@/lib/useStarred";
import { SlashLoader, SlashMark } from "@/components/Wordmark";
import { DiamondStar, EmptyState, Kicker, StatusPill } from "@/components/ui";
import { QrCode } from "./QrCode";
import { generateQrToken } from "@/lib/appwrite/check-in";

function registrationPill(status: RegistrationRow["status"]) {
  if (status === "approved") return <StatusPill tone="good">Approved</StatusPill>;
  if (status === "rejected") return <StatusPill tone="pending">Not approved</StatusPill>;
  return <StatusPill tone="pending">Waiting for POC</StatusPill>;
}

function paymentPill(p: PaymentRow | null) {
  if (!p || p.status === "pending") return <StatusPill tone="pending">Not paid yet</StatusPill>;
  if (p.status === "verified") return <StatusPill tone="good">Paid</StatusPill>;
  if (p.status === "submitted") return <StatusPill tone="pending">UTR under review</StatusPill>;
  if (p.status === "refunded") return <StatusPill tone="pending">Refunded</StatusPill>;
  return <StatusPill tone="pending">Needs attention</StatusPill>;
}

/** Participant dashboard: pass, per-event status, payment and starred matches. Reads only the signed-in user's rows. */
export function Dashboard() {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const reg = useResource(useCallback(() => fetchMyRegistration(userId), [userId]));
  const regId = reg.data?.$id ?? "";
  const payment = useResource(
    useCallback(() => (regId ? fetchMyPayment(regId) : Promise.resolve(null)), [regId]),
  );
  const settings = useResource(fetchPaymentSettings);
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
  const starredEvents = (events.data ?? [])
    .filter((e) => starred.has(e.$id))
    .sort((a, b) => a.start.localeCompare(b.start));
  const venueName = (id?: string | null) =>
    (venues.data ?? []).find((v) => v.slug === id || v.$id === id)?.name;
  const paid = payment.data?.status === "verified" || payment.data?.status === "submitted";

  // Show check-in status if checked in
  const checkedInStatus = r.checkedIn ? (
    <p className="text-ink-2 text-caption mt-1">
      ✓ Checked in {r.checkedInAt ? `on ${new Date(r.checkedInAt).toLocaleDateString()}` : ""}
    </p>
  ) : null;

  return (
    <div>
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
            {checkedInStatus}
          </div>
          <SlashMark />
        </div>
        <div className="grid place-items-center pt-1.5 pb-3.5">
          {r.status === "approved" ? (
            <>
              {qrToken ? (
                <>
                  <QrCode value={qrToken} size={150} />
                  <p className="text-ink-2 text-caption mt-1.5">Show at the gate</p>
                </>
              ) : qrError ? (
                <div className="border-ink-2 text-ink-2 text-caption rounded-1 grid h-[150px] w-[150px] place-items-center border border-dashed p-3 text-center">
                  Failed to load QR code
                </div>
              ) : (
                <div className="grid h-[150px] w-[150px] place-items-center">
                  <SlashLoader />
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

      {!paid && settings.data?.upiId ? (
        <section aria-label="How to pay" className="bg-bg-2 border-line rounded-2 mt-3 border p-3.5">
          <p className="text-body font-bold">Pay {formatInr(settings.data.amount)} by UPI</p>
          <p className="text-fg-2 text-body mt-1">
            UPI ID <strong className="text-fg">{settings.data.upiId}</strong>
            {settings.data.payeeName ? <> · {settings.data.payeeName}</> : null}
          </p>
          {/* TODO: UTR submission (needs a Function; payments are not client-writable). */}
          <p className="text-fg-3 text-caption mt-1">UTR submission opens soon. Keep your payment receipt.</p>
        </section>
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
