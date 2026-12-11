"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { collegeBySlug } from "@/data/colleges";
import { sportShortLabel } from "@/data/sports";
import { markCheckIn, verifyQrToken, type VerifyQrResult } from "@/lib/appwrite/check-in";
import { canMarkCheckIn, isPaymentVerifiedForCheckIn } from "@/lib/check-in-gate";
import { formatInr } from "@/lib/format";
import { SlashLoader } from "@/components/SlashLoader";
import { StatusPill } from "@/components/ui";

type ScanState = "idle" | "scanning" | "processing" | "result";

/** Staff check-in scanner: scan QR, show participant details, mark checked in. */
export function CheckInScanner() {
  const [state, setState] = useState<ScanState>("idle");
  const [result, setResult] = useState<VerifyQrResult | null>(null);
  const [error, setError] = useState<string>("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInSuccess, setCheckInSuccess] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerElementRef = useRef<HTMLDivElement>(null);

  const startScanning = async () => {
    if (!scannerElementRef.current) return;

    setState("scanning");
    setError("");
    setResult(null);
    setCheckInSuccess(false);

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          setState("processing");
          await scanner.stop();
          scannerRef.current = null;

          try {
            const verifyResult = await verifyQrToken(decodedText);
            setResult(verifyResult);
            setState("result");

            if (!verifyResult.valid) {
              setError(verifyResult.error || "Invalid QR code");
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to verify QR code");
            setState("result");
          }
        },
        () => {
          // Scan error, ignore (happens on every frame that doesn't have a QR code)
        },
      );
    } catch (err) {
      console.error("Camera error:", err);
      setError(
        err instanceof Error && err.message.includes("Permission denied")
          ? "Camera permission denied. Allow camera access and try again."
          : "Failed to start camera. Make sure you're using HTTPS and have granted camera permission.",
      );
      setState("idle");
    }
  };

  const stopScanning = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Already stopped
      }
      scannerRef.current = null;
    }
    setState("idle");
    setResult(null);
    setError("");
    setCheckInSuccess(false);
  };

  const handleCheckIn = async () => {
    if (!result?.registration) return;

    setCheckingIn(true);
    setError("");

    try {
      const checkInResult = await markCheckIn(result.registration.id);

      if (checkInResult.success) {
        setCheckInSuccess(true);
        if (result.registration) {
          setResult({
            ...result,
            registration: {
              ...result.registration,
              checkedIn: true,
              checkedInAt: checkInResult.checkedInAt || new Date().toISOString(),
            },
          });
        }
      } else {
        setError(checkInResult.error || "Failed to mark check-in");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark check-in");
    } finally {
      setCheckingIn(false);
    }
  };

  const reset = () => {
    stopScanning();
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {
          // Ignore
        });
      }
    };
  }, []);

  const reg = result?.registration;
  const payment = result?.payment;
  const college = reg ? collegeBySlug(reg.collegeSlug) : null;

  // Only verified payments unlock check-in (no legacy "submitted" status exists).
  const isApproved = reg?.status === "approved";
  const isPaid = isPaymentVerifiedForCheckIn(payment?.status);
  const canCheckIn = canMarkCheckIn({
    registrationStatus: reg?.status,
    paymentStatus: payment?.status,
    checkedIn: reg?.checkedIn,
  });
  const overallGood = Boolean(result?.valid && isApproved && isPaid);

  return (
    <div className="max-w-2xl">
      {state === "idle" && (
        <div className="space-y-4">
          <p className="text-fg-2 text-body">
            Scan a participant&apos;s QR pass to view their details and check them in.
          </p>
          <button
            type="button"
            onClick={startScanning}
            className="bg-gold text-ink font-display rounded-2 px-6 py-3 text-lg uppercase transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Start scanning
          </button>
          {error && (
            <div className="bg-bg-2 border-line rounded-2 border p-4">
              <p className="text-body text-red-600">{error}</p>
            </div>
          )}
        </div>
      )}

      {state === "scanning" && (
        <div className="space-y-4">
          <div
            id="qr-reader"
            ref={scannerElementRef}
            className="rounded-2 overflow-hidden"
            style={{ width: "100%", maxWidth: "500px" }}
            aria-label="QR code scanner"
          />
          <button
            type="button"
            onClick={stopScanning}
            className="bg-bg-2 border-line text-fg rounded-2 border px-6 py-3 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Cancel
          </button>
        </div>
      )}

      {state === "processing" && (
        <div className="py-8">
          <SlashLoader label="Verifying QR code" />
        </div>
      )}

      {state === "result" && result && (
        <div className="space-y-4">
          {/* Overall status banner */}
          <div
            className={`rounded-2 p-6 text-center ${
              overallGood
                ? "bg-green-100 dark:bg-green-900/20"
                : "bg-red-100 dark:bg-red-900/20"
            }`}
          >
            <div className={`font-display text-4xl uppercase ${overallGood ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}>
              {overallGood ? (reg?.checkedIn ? "Already checked in" : "✓ Ready to check in") : "✗ Cannot check in"}
            </div>
          </div>

          {error && (
            <div className="bg-red-100 dark:bg-red-900/20 rounded-2 border border-red-300 dark:border-red-700 p-4">
              <p className="text-body text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}

          {checkInSuccess && (
            <div className="bg-green-100 dark:bg-green-900/20 rounded-2 border border-green-300 dark:border-green-700 p-4">
              <p className="text-body text-green-700 dark:text-green-400 font-bold">
                ✓ Successfully checked in!
              </p>
            </div>
          )}

          {reg && (
            <div className="bg-bg-2 border-line rounded-2 space-y-4 border p-4">
              <div>
                <p className="text-caption text-fg-2 mb-1">Name</p>
                <p className="font-display text-2xl uppercase">{reg.name}</p>
              </div>

              <div>
                <p className="text-caption text-fg-2 mb-1">College</p>
                <p className="text-body font-bold">{college?.name || reg.college}</p>
              </div>

              <div>
                <p className="text-caption text-fg-2 mb-1">Sports ({reg.sports.length})</p>
                <div className="flex flex-wrap gap-2">
                  {reg.sports.map((sport) => (
                    <span
                      key={sport}
                      className="bg-bg border-line text-body rounded-1 border px-2.5 py-1"
                    >
                      {sportShortLabel(sport)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-line grid grid-cols-2 gap-4 border-t pt-4">
                <div>
                  <p className="text-caption text-fg-2 mb-1">Registration</p>
                  {reg.status === "approved" ? (
                    <StatusPill tone="good">Approved</StatusPill>
                  ) : reg.status === "rejected" ? (
                    <StatusPill tone="pending">Not approved</StatusPill>
                  ) : (
                    <StatusPill tone="pending">Pending</StatusPill>
                  )}
                </div>

                <div>
                  <p className="text-caption text-fg-2 mb-1">Payment</p>
                  {payment ? (
                    payment.status === "verified" ? (
                      <StatusPill tone="good">Paid ({formatInr(payment.amount)})</StatusPill>
                    ) : payment.status === "pending_review" || payment.status === "duplicate_flagged" ? (
                      <StatusPill tone="pending">Under review</StatusPill>
                    ) : (
                      <StatusPill tone="pending">Not paid</StatusPill>
                    )
                  ) : (
                    <StatusPill tone="pending">No payment</StatusPill>
                  )}
                </div>
              </div>

              {reg.checkedIn && (
                <div className="bg-green-100 dark:bg-green-900/20 rounded-1 p-3">
                  <p className="text-body text-green-700 dark:text-green-400">
                    ✓ Checked in
                    {reg.checkedInAt && (
                      <> on {new Date(reg.checkedInAt).toLocaleString()}</>
                    )}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3">
            {canCheckIn && !checkInSuccess && (
              <button
                type="button"
                onClick={handleCheckIn}
                disabled={checkingIn}
                className="bg-gold text-ink font-display rounded-2 flex-1 px-6 py-3 text-lg uppercase transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                {checkingIn ? "Checking in..." : "Mark checked in"}
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              className="bg-bg-2 border-line text-fg rounded-2 border px-6 py-3 transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {canCheckIn && !checkInSuccess ? "Cancel" : "Scan next"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
